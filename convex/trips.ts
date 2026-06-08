import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const listTrips = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("trips")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .order("desc")
      .collect();
  },
});

export const getTrip = query({
  args: { tripId: v.id("trips") },
  handler: async (ctx, args) => {
    const trip = await ctx.db.get(args.tripId);
    if (!trip) throw new Error("Trip not found");
    return trip;
  },
});

export const createTrip = mutation({
  args: {
    title: v.string(),
    destination: v.string(),
    description: v.string(),
    startDate: v.number(),
    endDate: v.number(),
    totalSeats: v.number(),
    pricePerSeat: v.number(),
    depositAmount: v.number(),
    imageUrl: v.optional(v.string()),
    inclusions: v.optional(v.array(v.string())),
    exclusions: v.optional(v.array(v.string())),
    itinerary: v.optional(v.array(v.object({
      day: v.number(),
      title: v.string(),
      description: v.string(),
    }))),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("User not found");

    return await ctx.db.insert("trips", {
      ...args,
      availableSeats: args.totalSeats,
      status: "open",
      createdBy: user._id,
    });
  },
});