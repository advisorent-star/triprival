import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./helpers";

export const getMyGroups = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const memberships = await ctx.db
      .query("groupMembers")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .collect();

    const groups = await Promise.all(
      memberships.map(async (m) => {
        const group = await ctx.db.get(m.groupId);
        return group ? { ...group, memberRole: m.role, memberPaymentStatus: m.paymentStatus } : null;
      })
    );

    return groups.filter(Boolean);
  },
});

export const getGroup = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const group = await ctx.db.get(args.groupId);
    if (!group) return null;

    const members = await ctx.db
      .query("groupMembers")
      .withIndex("by_groupId", (q) => q.eq("groupId", args.groupId))
      .collect();

    const membersWithDetails = await Promise.all(
      members.map(async (m) => {
        const user = await ctx.db.get(m.userId);
        return {
          ...m,
          name: user?.name ?? "Unknown",
          email: user?.email ?? "",
          phone: user?.phone,
          dietaryPreferences: user?.dietaryPreferences,
        };
      })
    );

    return { ...group, members: membersWithDetails };
  },
});

export const getDateVotes = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const votes = await ctx.db
      .query("dateVotes")
      .withIndex("by_groupId", (q) => q.eq("groupId", args.groupId))
      .collect();

    const votesWithUserNames = await Promise.all(
      votes.map(async (v) => {
        const user = await ctx.db.get(v.userId);
        return { ...v, userName: user?.name ?? "Unknown" };
      })
    );

    return votesWithUserNames;
  },
});

export const getDateVoteSummary = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const votes = await ctx.db
      .query("dateVotes")
      .withIndex("by_groupId", (q) => q.eq("groupId", args.groupId))
      .collect();

    const summary = new Map<number, { available: number; maybe: number; unavailable: number; total: number }>();

    for (const vote of votes) {
      const existing = summary.get(vote.dateOption) ?? { available: 0, maybe: 0, unavailable: 0, total: 0 };
      existing[vote.vote] += 1;
      existing.total += 1;
      summary.set(vote.dateOption, existing);
    }

    return Array.from(summary.entries())
      .map(([dateOption, counts]) => ({
        dateOption,
        ...counts,
        score: counts.available * 2 + counts.maybe,
      }))
      .sort((a, b) => b.score - a.score);
  },
});

export const getPublicGroups = query({
  args: {
    region: v.optional(v.union(v.literal("uttarakhand"), v.literal("himachal"))),
    category: v.optional(v.union(v.literal("bachelor"), v.literal("corporate"), v.literal("mixed"))),
  },
  handler: async (ctx, args) => {
    let groups = await ctx.db
      .query("groups")
      .withIndex("by_isPublic_status", (q) => q.eq("isPublic", true).eq("status", "planning"))
      .collect();

    if (args.region) groups = groups.filter((g) => g.region === args.region);
    if (args.category) groups = groups.filter((g) => g.category === args.category);

    const enriched = await Promise.all(
      groups.map(async (g) => {
        const members = await ctx.db
          .query("groupMembers")
          .withIndex("by_groupId", (q) => q.eq("groupId", g._id))
          .collect();
        return { ...g, memberCount: members.length, spotsLeft: g.maxMembers - members.length };
      })
    );

    return enriched.filter((g) => g.spotsLeft > 0);
  },
});

export const getGroupByInviteCode = query({
  args: { inviteCode: v.string() },
  handler: async (ctx, args) => {
    const group = await ctx.db
      .query("groups")
      .withIndex("by_inviteCode", (q) => q.eq("inviteCode", args.inviteCode))
      .first();

    if (!group) return null;

    const members = await ctx.db
      .query("groupMembers")
      .withIndex("by_groupId", (q) => q.eq("groupId", group._id))
      .collect();

    return { ...group, memberCount: members.length, spotsLeft: group.maxMembers - members.length };
  },
});

function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export const createGroup = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    region: v.optional(v.union(v.literal("uttarakhand"), v.literal("himachal"))),
    category: v.optional(v.union(v.literal("bachelor"), v.literal("corporate"), v.literal("mixed"))),
    budgetMin: v.optional(v.number()),
    budgetMax: v.optional(v.number()),
    dateRangeStart: v.optional(v.number()),
    dateRangeEnd: v.optional(v.number()),
    maxMembers: v.number(),
    isPublic: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const now = Date.now();
    const inviteCode = generateInviteCode();

    const groupId = await ctx.db.insert("groups", {
      ...args,
      organizerId: user._id,
      tripId: undefined,
      status: "planning",
      inviteCode,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("groupMembers", {
      groupId,
      userId: user._id,
      role: "organizer",
      dietaryPreferences: user.dietaryPreferences,
      emergencyContact: user.emergencyContact,
      paymentStatus: "pending",
      joinedAt: now,
    });

    return { groupId, inviteCode };
  },
});

export const joinGroup = mutation({
  args: {
    inviteCode: v.string(),
    dietaryPreferences: v.optional(v.string()),
    emergencyContact: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const group = await ctx.db
      .query("groups")
      .withIndex("by_inviteCode", (q) => q.eq("inviteCode", args.inviteCode))
      .first();

    if (!group) throw new Error("Group not found. Check the invite code and try again.");
    if (group.status !== "planning") throw new Error("This group is no longer accepting new members.");

    const existing = await ctx.db
      .query("groupMembers")
      .withIndex("by_groupId_userId", (q) => q.eq("groupId", group._id).eq("userId", user._id))
      .first();

    if (existing) throw new Error("You are already a member of this group.");

    const members = await ctx.db
      .query("groupMembers")
      .withIndex("by_groupId", (q) => q.eq("groupId", group._id))
      .collect();

    if (members.length >= group.maxMembers) {
      throw new Error("This group is full. No more spots available.");
    }

    await ctx.db.insert("groupMembers", {
      groupId: group._id,
      userId: user._id,
      role: "member",
      dietaryPreferences: args.dietaryPreferences ?? user.dietaryPreferences,
      emergencyContact: args.emergencyContact ?? user.emergencyContact,
      paymentStatus: "pending",
      joinedAt: Date.now(),
    });

    // Notify organizer
    if (group.organizerId && group.organizerId.toString() !== user._id.toString()) {
      await ctx.db.insert("notifications", {
        userId: group.organizerId,
        type: "member_joined",
        title: `${user.name ?? "Someone"} joined "${group.name}"`,
        body: `${user.name ?? "A new traveler"} joined your group.`,
        link: `/groups/${group._id}`,
        read: false,
        createdAt: Date.now(),
      });
    }

    return { groupId: group._id };
  },
});

export const leaveGroup = mutation({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_groupId_userId", (q) => q.eq("groupId", args.groupId).eq("userId", user._id))
      .first();

    if (!membership) throw new Error("You are not a member of this group.");
    if (membership.role === "organizer") throw new Error("Organizer cannot leave. Transfer ownership first.");

    await ctx.db.delete(membership._id);
    return { success: true };
  },
});

export const updateGroup = mutation({
  args: {
    groupId: v.id("groups"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    region: v.optional(v.union(v.literal("uttarakhand"), v.literal("himachal"))),
    category: v.optional(v.union(v.literal("bachelor"), v.literal("corporate"), v.literal("mixed"))),
    budgetMin: v.optional(v.number()),
    budgetMax: v.optional(v.number()),
    dateRangeStart: v.optional(v.number()),
    dateRangeEnd: v.optional(v.number()),
    maxMembers: v.optional(v.number()),
    isPublic: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { groupId, ...updates } = args;
    const user = await getCurrentUser(ctx);

    const group = await ctx.db.get(groupId);
    if (!group) throw new Error("Group not found");
    if (group.organizerId !== user._id) throw new Error("Only the organizer can update the group.");

    const filteredUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, v]) => v !== undefined)
    );

    await ctx.db.patch(groupId, { ...filteredUpdates, updatedAt: Date.now() });

    return { success: true };
  },
});

export const selectTripForGroup = mutation({
  args: {
    groupId: v.id("groups"),
    tripId: v.id("trips"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const group = await ctx.db.get(args.groupId);
    if (!group) throw new Error("Group not found");
    if (group.organizerId !== user._id) throw new Error("Only the organizer can select a trip.");

    const trip = await ctx.db.get(args.tripId);
    if (!trip) throw new Error("Trip not found.");
    if (trip.status !== "open") throw new Error("This trip is not available for booking.");

    await ctx.db.patch(args.groupId, { tripId: args.tripId, status: "booking", updatedAt: Date.now() });

    return { success: true };
  },
});

export const voteOnDates = mutation({
  args: {
    groupId: v.id("groups"),
    votes: v.array(v.object({
      dateOption: v.number(),
      vote: v.union(v.literal("available"), v.literal("maybe"), v.literal("unavailable")),
    })),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_groupId_userId", (q) => q.eq("groupId", args.groupId).eq("userId", user._id))
      .first();

    if (!membership) throw new Error("You are not a member of this group.");

    const group = await ctx.db.get(args.groupId);
    if (!group) throw new Error("Group not found");

    const now = Date.now();
    const oldVotes = await ctx.db
      .query("dateVotes")
      .withIndex("by_groupId", (q) => q.eq("groupId", args.groupId))
      .collect();

    const userVotes = oldVotes.filter((v) => v.userId.toString() === user._id.toString());
    // Batch delete old votes and insert new ones
    await Promise.all([
      ...(oldVotes?.map((v) => ctx.db.delete(v._id)) ?? []),
      ...args.votes.map((vote) => ctx.db.insert("dateVotes", {
        groupId: args.groupId,
        userId: user._id,
        dateOption: vote.dateOption,
        vote: vote.vote,
        votedAt: now,
      })),
    ]);

    // Notify organizer that someone voted
    if (group.organizerId && group.organizerId.toString() !== user._id.toString()) {
      await ctx.db.insert("notifications", {
        userId: group.organizerId,
        type: "member_joined",
        title: `${user.name ?? "Someone"} voted on dates in "${group.name}"`,
        body: `${user.name ?? "A group member"} updated their date availability.`,
        link: `/groups/${args.groupId}`,
        read: false,
        createdAt: now,
      });
    }

    return { success: true };
  },
});

export const updateMemberPreferences = mutation({
  args: {
    groupId: v.id("groups"),
    dietaryPreferences: v.optional(v.string()),
    emergencyContact: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_groupId_userId", (q) => q.eq("groupId", args.groupId).eq("userId", user._id))
      .first();

    if (!membership) throw new Error("You are not a member of this group.");

    await ctx.db.patch(membership._id, {
      ...(args.dietaryPreferences !== undefined && { dietaryPreferences: args.dietaryPreferences }),
      ...(args.emergencyContact !== undefined && { emergencyContact: args.emergencyContact }),
    });

    await ctx.db.patch(user._id, {
      ...(args.dietaryPreferences !== undefined && { dietaryPreferences: args.dietaryPreferences }),
      ...(args.emergencyContact !== undefined && { emergencyContact: args.emergencyContact }),
    });

    return { success: true };
  },
});

export const removeMember = mutation({
  args: {
    groupId: v.id("groups"),
    memberId: v.id("groupMembers"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const group = await ctx.db.get(args.groupId);
    if (!group) throw new Error("Group not found");
    if (group.organizerId !== user._id) throw new Error("Only the organizer can remove members.");

    const member = await ctx.db.get(args.memberId);
    if (!member || member.groupId.toString() !== args.groupId.toString()) {
      throw new Error("Member not found in this group.");
    }
    if (member.role === "organizer") throw new Error("Cannot remove the organizer.");

    await ctx.db.delete(args.memberId);

    const votes = await ctx.db
      .query("dateVotes")
      .withIndex("by_groupId", (q) => q.eq("groupId", args.groupId))
      .collect();

    const memberVotes = votes.filter((v) => v.userId.toString() === member.userId.toString());
    for (const vote of memberVotes) {
      await ctx.db.delete(vote._id);
    }

    return { success: true };
  },
});

export const joinPublicGroup = mutation({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const group = await ctx.db.get(args.groupId);
    if (!group) throw new Error("Group not found.");
    if (!group.isPublic) throw new Error("This group is not open for public joining.");
    if (group.status !== "planning") throw new Error("This group is no longer accepting new members.");

    const existing = await ctx.db
      .query("groupMembers")
      .withIndex("by_groupId_userId", (q) => q.eq("groupId", group._id).eq("userId", user._id))
      .first();

    if (existing) throw new Error("You are already a member of this group.");

    const members = await ctx.db
      .query("groupMembers")
      .withIndex("by_groupId", (q) => q.eq("groupId", group._id))
      .collect();

    if (members.length >= group.maxMembers) {
      throw new Error("This group is full.");
    }

    await ctx.db.insert("groupMembers", {
      groupId: group._id,
      userId: user._id,
      role: "member",
      dietaryPreferences: user.dietaryPreferences,
      emergencyContact: user.emergencyContact,
      paymentStatus: "pending",
      joinedAt: Date.now(),
    });

    // Notify organizer
    if (group.organizerId && group.organizerId.toString() !== user._id.toString()) {
      await ctx.db.insert("notifications", {
        userId: group.organizerId,
        type: "member_joined",
        title: `${user.name ?? "Someone"} joined "${group.name}"`,
        body: `${user.name ?? "A new traveler"} joined your public group.`,
        link: `/groups/${group._id}`,
        read: false,
        createdAt: Date.now(),
      });
    }

    return { groupId: group._id, inviteCode: group.inviteCode };
  },
});

export const getCostSplit = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const group = await ctx.db.get(args.groupId);
    if (!group) return null;

    const members = await ctx.db
      .query("groupMembers")
      .withIndex("by_groupId", (q) => q.eq("groupId", args.groupId))
      .collect();

    const totalMembers = members.length;
    if (totalMembers === 0) return null;

    if (!group.tripId) {
      return {
        tripSelected: false,
        totalMembers,
        exemptCount: members.filter((m) => m.paymentStatus === "exempted").length,
      };
    }

    const trip = await ctx.db.get(group.tripId);
    if (!trip) return null;

    const pricePerPerson = trip.pricePerSeat;
    const depositPerPerson = trip.depositAmount;
    const exemptCount = members.filter((m) => m.paymentStatus === "exempted").length;
    const payingMembers = totalMembers - exemptCount;

    const totalCost = pricePerPerson * payingMembers;
    const totalDeposit = depositPerPerson * payingMembers;
    const balanceTotal = totalCost - totalDeposit;

    const membersWithStatus = await Promise.all(
      members.map(async (m) => {
        const user = await ctx.db.get(m.userId);
        return {
          memberId: m._id,
          name: user?.name ?? "Unknown",
          paymentStatus: m.paymentStatus,
          isExempted: m.paymentStatus === "exempted",
        };
      })
    );

    return {
      tripSelected: true,
      tripTitle: trip.title,
      tripDestination: trip.destination,
      totalMembers,
      payingMembers,
      exemptCount,
      pricePerPerson,
      depositPerPerson,
      totalCost,
      totalDeposit,
      balanceTotal,
      members: membersWithStatus,
    };
  },
});