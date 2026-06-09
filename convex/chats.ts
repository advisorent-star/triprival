import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./helpers";

function getChatUsers(user1Id: string, user2Id: string): { user1Id: string; user2Id: string } {
  return user1Id < user2Id
    ? { user1Id, user2Id }
    : { user1Id: user2Id, user2Id: user1Id };
}

// ─── MUTATIONS ──────────────────────────────────────────────────

export const getOrCreateChat = mutation({
  args: {
    otherUserId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (args.otherUserId.toString() === user._id.toString()) {
      throw new Error("Cannot chat with yourself.");
    }

    // Verify they are matched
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

    const isMatched = [...sentReqs, ...receivedReqs].some(
      (r) =>
        r.status === "accepted" &&
        (r.senderId.toString() === args.otherUserId.toString() ||
          r.receiverId.toString() === args.otherUserId.toString())
    );

    if (!isMatched) {
      throw new Error("You can only chat with matched users.");
    }

    const { user1Id, user2Id } = getChatUsers(
      user._id.toString(),
      args.otherUserId.toString()
    );

    const existing = await ctx.db
      .query("chats")
      .withIndex("by_user1Id_user2Id", (q) =>
        q.eq("user1Id", user1Id as any).eq("user2Id", user2Id as any)
      )
      .first();

    if (existing) return existing._id;

    return await ctx.db.insert("chats", {
      user1Id: user1Id as any,
      user2Id: user2Id as any,
      createdAt: Date.now(),
    });
  },
});

export const sendMessage = mutation({
  args: {
    chatId: v.id("chats"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!args.content.trim()) throw new Error("Message cannot be empty.");
    if (args.content.length > 2000) throw new Error("Message too long (max 2000 chars).");

    const chat = await ctx.db.get(args.chatId);
    if (!chat) throw new Error("Chat not found.");

    const isParticipant =
      chat.user1Id.toString() === user._id.toString() ||
      chat.user2Id.toString() === user._id.toString();

    if (!isParticipant) throw new Error("You are not a participant in this chat.");

    const now = Date.now();
    const preview = args.content.length > 100
      ? args.content.slice(0, 97) + "..."
      : args.content;

    const otherUserId =
      chat.user1Id.toString() === user._id.toString()
        ? chat.user2Id
        : chat.user1Id;

    const [messageId] = await Promise.all([
      ctx.db.insert("messages", {
        chatId: args.chatId,
        senderId: user._id,
        content: args.content,
        read: false,
        createdAt: now,
      }),
      ctx.db.patch(args.chatId, {
        lastMessageAt: now,
        lastMessagePreview: preview,
        lastSenderId: user._id,
      }),
      ctx.db.insert("notifications", {
        userId: otherUserId,
        type: "new_message",
        title: `New message from ${user.name}`,
        message: preview,
        link: `/tripmate/chat/${args.chatId}`,
        read: false,
        createdAt: now,
      }),
    ]);

    return { messageId };
  },
});

export const markAsRead = mutation({
  args: {
    chatId: v.id("chats"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const chat = await ctx.db.get(args.chatId);
    if (!chat) throw new Error("Chat not found.");

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_chatId", (q) => q.eq("chatId", args.chatId))
      .collect();

    const unread = messages.filter(
      (m) => !m.read && m.senderId.toString() !== user._id.toString()
    );

    await Promise.all(unread.map((m) => ctx.db.patch(m._id, { read: true })));

    return { markedRead: unread.length };
  },
});

// ─── QUERIES ────────────────────────────────────────────────────

export const getMessages = query({
  args: {
    chatId: v.id("chats"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_chatId_createdAt", (q) => q.eq("chatId", args.chatId))
      .order("asc")
      .collect();

    return messages.map((m) => ({
      _id: m._id,
      chatId: m.chatId,
      senderId: m.senderId,
      content: m.content,
      read: m.read,
      createdAt: m.createdAt,
    }));
  },
});

export const getChat = query({
  args: {
    chatId: v.id("chats"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const chat = await ctx.db.get(args.chatId);
    if (!chat) return null;

    const [user1, user2] = await Promise.all([
      ctx.db.get(chat.user1Id),
      ctx.db.get(chat.user2Id),
    ]);

    return {
      ...chat,
      user1: user1 ? { _id: user1._id, name: user1.name } : null,
      user2: user2 ? { _id: user2._id, name: user2.name, phone: user2.phone } : null,
    };
  },
});

export const getMyChats = query({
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

    const [asUser1, asUser2] = await Promise.all([
      ctx.db
        .query("chats")
        .withIndex("by_user1Id", (q) => q.eq("user1Id", user._id))
        .order("desc")
        .collect(),
      ctx.db
        .query("chats")
        .withIndex("by_user2Id", (q) => q.eq("user2Id", user._id))
        .order("desc")
        .collect(),
    ]);

    // Merge and sort by lastMessageAt
    const allChats = [...asUser1, ...asUser2].sort((a, b) => {
      const aTime = a.lastMessageAt ?? a.createdAt;
      const bTime = b.lastMessageAt ?? b.createdAt;
      return bTime - aTime;
    });

    const enriched = await Promise.all(
      allChats.map(async (chat) => {
        const otherUserId =
          chat.user1Id.toString() === user._id.toString()
            ? chat.user2Id
            : chat.user1Id;

        const [otherUser, unreadMessages] = await Promise.all([
          ctx.db.get(otherUserId),
          ctx.db
            .query("messages")
            .withIndex("by_chatId", (q) => q.eq("chatId", chat._id))
            .collect()
            .then((msgs) =>
              msgs.filter(
                (m) => !m.read && m.senderId.toString() !== user._id.toString()
              )
            ),
        ]);

        const otherProfile = await ctx.db
          .query("travelerProfiles")
          .withIndex("by_userId", (q) => q.eq("userId", otherUserId))
          .first();

        return {
          _id: chat._id,
          lastMessageAt: chat.lastMessageAt,
          lastMessagePreview: chat.lastMessagePreview,
          lastSenderId: chat.lastSenderId,
          otherUser: {
            _id: otherUser?._id,
            name: otherUser?.name ?? "Unknown",
            phone: otherUser?.phone,
          },
          otherProfile: otherProfile
            ? { profilePhotoId: otherProfile.profilePhotoId }
            : null,
          unreadCount: unreadMessages.length,
        };
      })
    );

    return enriched;
  },
});

export const getUnreadCount = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return 0;
    const clerkId = identity.subject;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .first();
    if (!user) return 0;

    const [asUser1, asUser2] = await Promise.all([
      ctx.db
        .query("chats")
        .withIndex("by_user1Id", (q) => q.eq("user1Id", user._id))
        .collect(),
      ctx.db
        .query("chats")
        .withIndex("by_user2Id", (q) => q.eq("user2Id", user._id))
        .collect(),
    ]);

    const allChats = [...asUser1, ...asUser2];
    let totalUnread = 0;

    for (const chat of allChats) {
      const messages = await ctx.db
        .query("messages")
        .withIndex("by_chatId", (q) => q.eq("chatId", chat._id))
        .collect();

      totalUnread += messages.filter(
        (m) => !m.read && m.senderId.toString() !== user._id.toString()
      ).length;
    }

    return totalUnread;
  },
});
