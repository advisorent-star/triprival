import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getMyNotifications = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_userId_createdAt", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(50);

    const unreadCount = await ctx.db
      .query("notifications")
      .withIndex("by_userId_read", (q) => q.eq("userId", args.userId).eq("read", false))
      .collect()
      .then((n) => n.length);

    return { notifications, unreadCount };
  },
});

export const markAsRead = mutation({
  args: { notificationId: v.id("notifications") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.notificationId, { read: true });
  },
});

export const markAllAsRead = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_userId_read", (q) => q.eq("userId", args.userId).eq("read", false))
      .collect();

    await Promise.all(unread.map((n) => ctx.db.patch(n._id, { read: true })));
  },
});

export const createNotification = mutation({
  args: {
    userId: v.id("users"),
    type: v.union(
      v.literal("booking_confirmed"),
      v.literal("deposit_paid"),
      v.literal("fully_paid"),
      v.literal("payment_failed"),
      v.literal("refund_processed"),
      v.literal("waitlist_open"),
      v.literal("waitlist_accepted"),
      v.literal("trip_reminder"),
      v.literal("group_invite"),
      v.literal("member_joined"),
      v.literal("match_request_received"),
      v.literal("match_request_accepted"),
      v.literal("match_rejected"),
      v.literal("new_message"),
    ),
    title: v.string(),
    message: v.string(),
    link: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("notifications", {
      userId: args.userId,
      type: args.type,
      title: args.title,
      message: args.message,
      link: args.link,
      read: false,
      createdAt: Date.now(),
    });
  },
});
