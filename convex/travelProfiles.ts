import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./helpers";

const TravelStyle = v.union(
  v.literal("spontaneous"),
  v.literal("planned"),
  v.literal("party"),
  v.literal("chill"),
  v.literal("adventure"),
  v.literal("relaxed"),
);

const TripType = v.union(
  v.literal("trekking"),
  v.literal("city_exploration"),
  v.literal("road_trips"),
  v.literal("beach"),
  v.literal("wildlife"),
  v.literal("cultural"),
  v.literal("food"),
);

const BudgetRange = v.union(
  v.literal("backpacker"),
  v.literal("mid_range"),
  v.literal("luxury"),
);

const PacePref = v.union(
  v.literal("packed"),
  v.literal("moderate"),
  v.literal("slow"),
);

const AccoStyle = v.union(
  v.literal("hostels"),
  v.literal("budget_hotels"),
  v.literal("premium"),
  v.literal("mixed"),
);

const GenderPref = v.union(
  v.literal("male"),
  v.literal("female"),
  v.literal("any"),
);

const AgeBracket = v.union(
  v.literal("18_25"),
  v.literal("26_35"),
  v.literal("36_45"),
  v.literal("46_plus"),
);

// ─── MUTATIONS ──────────────────────────────────────────────────

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await getCurrentUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const createOrUpdateProfile = mutation({
  args: {
    bio: v.optional(v.string()),
    age: v.optional(v.number()),
    gender: v.optional(v.union(
      v.literal("male"),
      v.literal("female"),
      v.literal("other"),
      v.literal("prefer_not_to_say"),
    )),
    homeCity: v.optional(v.string()),
    languages: v.optional(v.array(v.string())),
    travelStyle: v.optional(v.array(TravelStyle)),
    tripTypes: v.optional(v.array(TripType)),
    budgetRange: v.optional(BudgetRange),
    pacePreference: v.optional(PacePref),
    accommodationStyle: v.optional(AccoStyle),
    genderPreference: v.optional(GenderPref),
    ageBracket: v.optional(AgeBracket),
    socialLinks: v.optional(v.array(v.object({
      platform: v.union(v.literal("instagram"), v.literal("linkedin")),
      url: v.string(),
    }))),
    profilePhotoId: v.optional(v.id("_storage")),
    surveyCompleted: v.optional(v.boolean()),
    isVisibleForMatching: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const existing = await ctx.db
      .query("travelerProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();

    const now = Date.now();
    const payload = { ...args, updatedAt: now };

    if (existing) {
      await ctx.db.patch(existing._id, payload);
      return existing._id;
    }

    return await ctx.db.insert("travelerProfiles", {
      userId: user._id,
      ...args,
      surveyCompleted: args.surveyCompleted ?? false,
      isVisibleForMatching: args.isVisibleForMatching ?? false,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const addTripPhoto = mutation({
  args: {
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const profile = await ctx.db
      .query("travelerProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();

    if (!profile) throw new Error("Complete your profile first.");
    const existing = profile.tripPhotoIds ?? [];
    await ctx.db.patch(profile._id, {
      tripPhotoIds: [...existing, args.storageId],
      updatedAt: Date.now(),
    });
  },
});

export const removeTripPhoto = mutation({
  args: {
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const profile = await ctx.db
      .query("travelerProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();

    if (!profile) throw new Error("Profile not found.");
    const existing = profile.tripPhotoIds ?? [];
    await ctx.db.patch(profile._id, {
      tripPhotoIds: existing.filter((id) => id.toString() !== args.storageId.toString()),
      updatedAt: Date.now(),
    });
  },
});

export const setVisibility = mutation({
  args: {
    isVisibleForMatching: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const profile = await ctx.db
      .query("travelerProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();

    if (!profile) throw new Error("Complete your profile first.");
    await ctx.db.patch(profile._id, {
      isVisibleForMatching: args.isVisibleForMatching,
      updatedAt: Date.now(),
    });
  },
});

// ─── QUERIES ────────────────────────────────────────────────────

export const getMyProfile = query({
  args: { clerkId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    const clerkId = identity?.subject ?? args.clerkId;
    if (!clerkId) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .first();
    if (!user) return null;

    const profile = await ctx.db
      .query("travelerProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();

    if (!profile) return { user, profile: null };
    return { user, profile };
  },
});

export const getProfileByUserId = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return null;

    const profile = await ctx.db
      .query("travelerProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .first();

    if (!profile || !profile.isVisibleForMatching) return null;

    return { user, profile };
  },
});

export const hasCompletedSurvey = query({
  args: { clerkId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    const clerkId = identity?.subject ?? args.clerkId;
    if (!clerkId) return false;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .first();
    if (!user) return false;

    const profile = await ctx.db
      .query("travelerProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();

    return profile?.surveyCompleted ?? false;
  },
});
