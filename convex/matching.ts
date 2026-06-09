import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import { getCurrentUser } from "./helpers";

// ─── COMPATIBILITY SCORING ─────────────────────────────────────

function computeCompatibilityScore(
  myProfile: any,
  theirProfile: any,
): number {
  let score = 0;

  const myStyles = myProfile.travelStyle ?? [];
  const theirStyles = theirProfile.travelStyle ?? [];
  if (myStyles.some((s: string) => theirStyles.includes(s))) score += 2;

  const myTypes = myProfile.tripTypes ?? [];
  const theirTypes = theirProfile.tripTypes ?? [];
  if (myTypes.some((t: string) => theirTypes.includes(t))) score += 2;

  if (myProfile.budgetRange && myProfile.budgetRange === theirProfile.budgetRange) score += 2;
  if (myProfile.pacePreference && myProfile.pacePreference === theirProfile.pacePreference) score += 1;
  if (myProfile.accommodationStyle && myProfile.accommodationStyle === theirProfile.accommodationStyle) score += 1;
  if (myProfile.ageBracket && myProfile.ageBracket === theirProfile.ageBracket) score += 1;

  const pref = myProfile.genderPreference;
  const theirGender = theirProfile.gender;
  if (pref === "any" || !pref || (theirGender && pref === theirGender)) score += 2;

  return score;
}

// ─── MUTATIONS ──────────────────────────────────────────────────

export const sendMatchRequest = mutation({
  args: {
    receiverId: v.id("users"),
    tripId: v.optional(v.id("trips")),
    message: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (args.receiverId.toString() === user._id.toString()) {
      throw new Error("You cannot send a match request to yourself.");
    }

    const receiver = await ctx.db.get(args.receiverId);
    if (!receiver) throw new Error("User not found.");

    const existing = await ctx.db
      .query("matchRequests")
      .withIndex("by_senderId_receiverId", (q) =>
        q.eq("senderId", user._id).eq("receiverId", args.receiverId)
      )
      .first();

    if (existing && existing.status === "pending") {
      throw new Error("You already have a pending request to this user.");
    }
    if (existing && existing.status === "accepted") {
      throw new Error("You are already matched with this user.");
    }

    if (existing && existing.status === "rejected") {
      await ctx.db.delete(existing._id);
    }
    if (existing && existing.status === "cancelled") {
      await ctx.db.delete(existing._id);
    }

    // Compute compatibility
    const [myProfile, theirProfile] = await Promise.all([
      ctx.db
        .query("travelerProfiles")
        .withIndex("by_userId", (q) => q.eq("userId", user._id))
        .first(),
      ctx.db
        .query("travelerProfiles")
        .withIndex("by_userId", (q) => q.eq("userId", args.receiverId))
        .first(),
    ]);

    const compatibilityScore =
      myProfile && theirProfile ? computeCompatibilityScore(myProfile, theirProfile) : undefined;

    await ctx.db.insert("matchRequests", {
      senderId: user._id,
      receiverId: args.receiverId,
      tripId: args.tripId,
      message: args.message,
      status: "pending",
      compatibilityScore,
      createdAt: Date.now(),
    });

    // Notify receiver
    await ctx.db.insert("notifications", {
      userId: args.receiverId,
      type: "match_request_received",
      title: "New Match Request",
      message: `${user.name} wants to be your travel buddy!`,
      link: "/tripmate",
      read: false,
      createdAt: Date.now(),
    });

    return { success: true, compatibilityScore };
  },
});

export const respondToMatchRequest = mutation({
  args: {
    requestId: v.id("matchRequests"),
    accept: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const request = await ctx.db.get(args.requestId);
    if (!request) throw new Error("Match request not found.");
    if (request.receiverId.toString() !== user._id.toString()) {
      throw new Error("This request was not sent to you.");
    }
    if (request.status !== "pending") {
      throw new Error("This request has already been responded to.");
    }

    const now = Date.now();
    const newStatus = args.accept ? "accepted" : "rejected";

    await ctx.db.patch(args.requestId, {
      status: newStatus,
      respondedAt: now,
    });

    if (args.accept) {
      await ctx.db.insert("notifications", {
        userId: request.senderId,
        type: "match_request_accepted",
        title: "Match Request Accepted!",
        message: `${user.name} accepted your match request. Start planning!`,
        link: "/tripmate",
        read: false,
        createdAt: now,
      });
    } else {
      await ctx.db.insert("notifications", {
        userId: request.senderId,
        type: "match_rejected",
        title: "Match Request Declined",
        message: `${user.name} declined your match request.`,
        link: "/tripmate",
        read: false,
        createdAt: now,
      });
    }

    return { success: true, status: newStatus };
  },
});

export const cancelMatchRequest = mutation({
  args: {
    requestId: v.id("matchRequests"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const request = await ctx.db.get(args.requestId);
    if (!request) throw new Error("Match request not found.");
    if (request.senderId.toString() !== user._id.toString()) {
      throw new Error("You can only cancel your own requests.");
    }
    if (request.status !== "pending") {
      throw new Error("Can only cancel pending requests.");
    }

    await ctx.db.patch(args.requestId, { status: "cancelled" });

    return { success: true };
  },
});

// ─── QUERIES ────────────────────────────────────────────────────

export const getMyMatchRequests = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { incoming: [], outgoing: [] };
    const clerkId = identity.subject;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .first();
    if (!user) return { incoming: [], outgoing: [] };

    const [incoming, outgoing] = await Promise.all([
      ctx.db
        .query("matchRequests")
        .withIndex("by_receiverId_status", (q) =>
          q.eq("receiverId", user._id).eq("status", "pending")
        )
        .order("desc")
        .collect(),
      ctx.db
        .query("matchRequests")
        .withIndex("by_senderId", (q) => q.eq("senderId", user._id))
        .order("desc")
        .collect(),
    ]);

    const enrichRequests = async (requests: any[], userIdField: string, otherUserIdField: string) =>
      Promise.all(
        requests.map(async (r) => {
          const otherUser = await ctx.db.get(r[otherUserIdField]) as Doc<"users"> | null;
          const otherProfile = await ctx.db
            .query("travelerProfiles")
            .withIndex("by_userId", (q) => q.eq("userId", r[otherUserIdField]))
            .first();
          return {
            ...r,
            otherUser: {
              _id: otherUser?._id,
              name: otherUser?.name ?? "Unknown",
            },
            otherProfile: otherProfile
              ? {
                  age: otherProfile.age,
                  gender: otherProfile.gender,
                  homeCity: otherProfile.homeCity,
                  budgetRange: otherProfile.budgetRange,
                  travelStyle: otherProfile.travelStyle,
                  tripTypes: otherProfile.tripTypes,
                  profilePhotoId: otherProfile.profilePhotoId,
                }
              : null,
          };
        }),
      );

    const [enrichedIncoming, enrichedOutgoing] = await Promise.all([
      enrichRequests(incoming, "receiverId", "senderId"),
      enrichRequests(outgoing, "senderId", "receiverId"),
    ]);

    return { incoming: enrichedIncoming, outgoing: enrichedOutgoing };
  },
});

export const getMyMatches = query({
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

    const [sentAccepted, receivedAccepted] = await Promise.all([
      ctx.db
        .query("matchRequests")
        .withIndex("by_senderId", (q) => q.eq("senderId", user._id))
        .collect(),
      ctx.db
        .query("matchRequests")
        .withIndex("by_receiverId", (q) => q.eq("receiverId", user._id))
        .collect(),
    ]);

    const accepted = [...sentAccepted, ...receivedAccepted].filter(
      (r) => r.status === "accepted"
    );

    const matches = await Promise.all(
      accepted.map(async (r) => {
        const matchedUserId =
          r.senderId.toString() === user._id.toString() ? r.receiverId : r.senderId;
        const matchedUser = await ctx.db.get(matchedUserId);
        const matchedProfile = await ctx.db
          .query("travelerProfiles")
          .withIndex("by_userId", (q) => q.eq("userId", matchedUserId))
          .first();

        return {
          matchId: r._id,
          matchedAt: r.respondedAt ?? r.createdAt,
          compatibilityScore: r.compatibilityScore,
          user: {
            _id: matchedUser?._id,
            name: matchedUser?.name ?? "Unknown",
          },
          profile: matchedProfile
            ? {
                age: matchedProfile.age,
                gender: matchedProfile.gender,
                homeCity: matchedProfile.homeCity,
                profilePhotoId: matchedProfile.profilePhotoId,
                bio: matchedProfile.bio,
              }
            : null,
        };
      }),
    );

    return matches.sort((a, b) => (b.matchedAt ?? 0) - (a.matchedAt ?? 0));
  },
});

export const discoverTravelers = query({
  args: {
    region: v.optional(v.union(v.literal("uttarakhand"), v.literal("himachal"))),
    destination: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const clerkId = identity.subject;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .first();
    if (!user) return [];

    const myProfile = await ctx.db
      .query("travelerProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();

    // Get all visible profiles
    const visibleProfiles = await ctx.db
      .query("travelerProfiles")
      .withIndex("by_visible", (q) => q.eq("isVisibleForMatching", true))
      .collect();

    // Filter only completed surveys, not current user
    let candidates = visibleProfiles.filter(
      (p) =>
        p.surveyCompleted &&
        p.userId.toString() !== user._id.toString()
    );

    // Get blocked user IDs
    const myBlocks = await ctx.db
      .query("userBlocks")
      .withIndex("by_blockerId", (q) => q.eq("blockerId", user._id))
      .collect();

    const blockedIds = new Set(myBlocks.map((b) => b.blockedId.toString()));

    // Get users who blocked me
    const blockers = await ctx.db
      .query("userBlocks")
      .withIndex("by_blockedId", (q) => q.eq("blockedId", user._id))
      .collect();

    const blockerIds = new Set(blockers.map((b) => b.blockerId.toString()));

    // Get already matched user IDs
    const [sentReqs, receivedReqs] = await Promise.all([
      ctx.db
        .query("matchRequests")
        .withIndex("by_senderId", (q) => q.eq("senderId", user._id))
        .collect(),
      ctx.db
        .query("matchRequests")
        .withIndex("by_receiverId", (q) => q.eq("receiverId", user._id))
        .collect(),
    ]);

    const matchedIds = new Set<string>();
    for (const r of [...sentReqs, ...receivedReqs]) {
      if (r.status === "accepted" || r.status === "pending") {
        const otherId =
          r.senderId.toString() === user._id.toString()
            ? r.receiverId.toString()
            : r.senderId.toString();
        matchedIds.add(otherId);
      }
    }

    // Filter
    candidates = candidates.filter((p) => {
      const pid = p.userId.toString();
      if (blockedIds.has(pid)) return false;
      if (blockerIds.has(pid)) return false;
      if (matchedIds.has(pid)) return false;
      return true;
    });

    // Apply gender preference filter (one-directional)
    const genderPref = myProfile?.genderPreference;
    if (genderPref && genderPref !== "any") {
      candidates = candidates.filter((p) => p.gender === genderPref);
    }

    // Enrich with user data and compute scores
    const results = await Promise.all(
      candidates.map(async (p) => {
        const profileUser = await ctx.db.get(p.userId);
        const score = myProfile ? computeCompatibilityScore(myProfile, p) : 0;

        return {
          userId: p.userId,
          name: profileUser?.name ?? "Unknown",
          profile: {
            age: p.age,
            gender: p.gender,
            homeCity: p.homeCity,
            bio: p.bio,
            travelStyle: p.travelStyle,
            tripTypes: p.tripTypes,
            budgetRange: p.budgetRange,
            pacePreference: p.pacePreference,
            accommodationStyle: p.accommodationStyle,
            ageBracket: p.ageBracket,
            genderPreference: p.genderPreference,
            profilePhotoId: p.profilePhotoId,
            languages: p.languages,
          },
          compatibilityScore: score,
        };
      }),
    );

    return results.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
  },
});
