import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./helpers";

// ─── MUTATIONS ──────────────────────────────────────────────────

export const blockUser = mutation({
  args: {
    blockedId: v.id("users"),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (args.blockedId.toString() === user._id.toString()) {
      throw new Error("You cannot block yourself.");
    }

    const existing = await ctx.db
      .query("userBlocks")
      .withIndex("by_blockerId_blockedId", (q) =>
        q.eq("blockerId", user._id).eq("blockedId", args.blockedId)
      )
      .first();

    if (existing) throw new Error("User already blocked.");

    await ctx.db.insert("userBlocks", {
      blockerId: user._id,
      blockedId: args.blockedId,
      reason: args.reason,
      createdAt: Date.now(),
    });

    return { success: true };
  },
});

export const unblockUser = mutation({
  args: {
    blockedId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const block = await ctx.db
      .query("userBlocks")
      .withIndex("by_blockerId_blockedId", (q) =>
        q.eq("blockerId", user._id).eq("blockedId", args.blockedId)
      )
      .first();

    if (!block) throw new Error("Block not found.");
    await ctx.db.delete(block._id);

    return { success: true };
  },
});

export const reportUser = mutation({
  args: {
    reportedUserId: v.id("users"),
    reason: v.union(
      v.literal("inappropriate"),
      v.literal("fake_profile"),
      v.literal("harassment"),
      v.literal("spam"),
      v.literal("other"),
    ),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (args.reportedUserId.toString() === user._id.toString()) {
      throw new Error("You cannot report yourself.");
    }

    const reported = await ctx.db.get(args.reportedUserId);
    if (!reported) throw new Error("User not found.");

    await ctx.db.insert("reports", {
      reporterId: user._id,
      reportedUserId: args.reportedUserId,
      reason: args.reason,
      description: args.description,
      status: "pending",
      createdAt: Date.now(),
    });

    return { success: true };
  },
});

export const updateReportStatus = mutation({
  args: {
    reportId: v.id("reports"),
    status: v.union(
      v.literal("pending"),
      v.literal("reviewed"),
      v.literal("resolved"),
      v.literal("dismissed"),
    ),
    adminNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (user.role !== "admin") throw new Error("Only admins can update report status.");

    const payload: Record<string, unknown> = { status: args.status };
    if (args.adminNote !== undefined) payload.adminNote = args.adminNote;
    if (args.status === "resolved" || args.status === "dismissed") {
      payload.resolvedAt = Date.now();
    }

    await ctx.db.patch(args.reportId, payload);
    return { success: true };
  },
});

// ─── QUERIES ────────────────────────────────────────────────────

export const isBlocked = query({
  args: {
    blockedId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { blocked: false };
    const clerkId = identity.subject;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .first();
    if (!user) return { blocked: false };

    const block = await ctx.db
      .query("userBlocks")
      .withIndex("by_blockerId_blockedId", (q) =>
        q.eq("blockerId", user._id).eq("blockedId", args.blockedId)
      )
      .first();

    return { blocked: !!block };
  },
});

export const getMyBlocks = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const clerkId = identity.subject;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .first();
    if (!user) return [];

    const blocks = await ctx.db
      .query("userBlocks")
      .withIndex("by_blockerId", (q) => q.eq("blockerId", user._id))
      .collect();

    const blockedUsers = await Promise.all(
      blocks.map(async (b) => {
        const blockedUser = await ctx.db.get(b.blockedId);
        return {
          blockId: b._id,
          blockedId: b.blockedId,
          name: blockedUser?.name ?? "Unknown",
          reason: b.reason,
          createdAt: b.createdAt,
        };
      })
    );

    return blockedUsers;
  },
});

export const listReports = query({
  args: {
    status: v.optional(v.union(
      v.literal("pending"),
      v.literal("reviewed"),
      v.literal("resolved"),
      v.literal("dismissed"),
    )),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated.");
    const clerkId = identity.subject;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .first();
    if (!user || user.role !== "admin") throw new Error("Only admins can view reports.");

    let reports;
    if (args.status) {
      reports = await ctx.db
        .query("reports")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .order("desc")
        .collect();
    } else {
      reports = await ctx.db
        .query("reports")
        .order("desc")
        .take(100);
    }

    return await Promise.all(
      reports.map(async (r) => {
        const [reporter, reported] = await Promise.all([
          ctx.db.get(r.reporterId),
          ctx.db.get(r.reportedUserId),
        ]);
        return {
          ...r,
          reporterName: reporter?.name ?? "Unknown",
          reportedUserName: reported?.name ?? "Unknown",
        };
      })
    );
  },
});
