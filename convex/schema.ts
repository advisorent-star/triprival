import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// ─── BOOKING STATUS ───────────────────────────────────────────
// State machine: PENDING → DEPOSIT_PAID → FULLY_PAID → COMPLETED
//                 PENDING → WAITLISTED → PENDING (spot opens)
//                 Any → CANCELLED (with refund flow)
const BookingStatus = v.union(
  v.literal("pending"),        // Initial: seat reserved, awaiting payment
  v.literal("deposit_paid"),   // Deposit confirmed, seat locked
  v.literal("fully_paid"),     // Full payment received
  v.literal("waitlisted"),     // On waitlist, no seat yet
  v.literal("refund_init"),    // Refund initiated
  v.literal("cancelled"),      // Cancelled (terminal)
  v.literal("completed"),      // Trip completed (terminal)
);

// ─── TRIP STATUS ──────────────────────────────────────────────
const TripStatus = v.union(
  v.literal("draft"),      // Being created, not visible
  v.literal("open"),       // Accepting bookings
  v.literal("closed"),     // No more bookings
  v.literal("completed"),  // Trip done
  v.literal("cancelled"),  // Trip cancelled
);

// ─── PAYMENT STATUS ───────────────────────────────────────────
const PaymentStatus = v.union(
  v.literal("created"),    // Razorpay order created
  v.literal("captured"),   // Payment confirmed via webhook
  v.literal("failed"),     // Payment failed
  v.literal("refunded"),   // Refund processed
);

// ─── GROUP STATUS ──────────────────────────────────────────────
const GroupStatus = v.union(
  v.literal("planning"),    // Group forming, voting on dates
  v.literal("booking"),    // Trip selected, booking in progress
  v.literal("confirmed"),  // All members booked, trip confirmed
  v.literal("completed"),  // Trip completed
  v.literal("cancelled"),  // Group disbanded
);

// ─── MEMBER ROLE ───────────────────────────────────────────────
const MemberRole = v.union(
  v.literal("organizer"),  // Group creator, can manage members/votes
  v.literal("member"),     // Regular group member
);

export default defineSchema({
  // ─── TRIPS ────────────────────────────────────────────────────
  trips: defineTable({
    title: v.string(),
    destination: v.string(),
    region: v.union(
      v.literal("uttarakhand"),
      v.literal("himachal"),
    ),
    category: v.union(
      v.literal("bachelor"),
      v.literal("corporate"),
      v.literal("mixed"),
    ),
    description: v.string(),
    startDate: v.number(),
    endDate: v.number(),
    totalSeats: v.number(),
    availableSeats: v.number(),
    pricePerSeat: v.number(),
    depositAmount: v.number(),
    imageUrl: v.optional(v.string()),
    coverImageId: v.optional(v.id("_storage")),
    itinerary: v.optional(v.array(v.object({
      day: v.number(),
      title: v.string(),
      description: v.string(),
    }))),
    inclusions: v.optional(v.array(v.string())),
    exclusions: v.optional(v.array(v.string())),
    status: TripStatus,
    createdBy: v.id("users"),
  })
    .index("by_status", ["status"])
    .index("by_startDate", ["startDate"])
    .index("by_region_status", ["region", "status"])
    .index("by_category_status", ["category", "status"])
    .index("by_createdBy", ["createdBy"]),

  // ─── BOOKINGS ────────────────────────────────────────────────
  bookings: defineTable({
    tripId: v.id("trips"),
    userId: v.id("users"),
    seatsReserved: v.number(),
    status: BookingStatus,
    totalAmount: v.number(),        // Paise
    amountPaid: v.number(),          // Paise
    balanceDue: v.number(),         // Paise
    nextPaymentDue: v.optional(v.number()), // Unix ms
    reservedUntil: v.optional(v.number()),  // TTL for pending (10 min)
    cancelledAt: v.optional(v.number()),
    cancellationReason: v.optional(v.string()),
    refundAmount: v.optional(v.number()),
    confirmedAt: v.optional(v.number()),
    groupId: v.optional(v.id("groups")), // Link to group booking
    dietaryPreferences: v.optional(v.string()), // "vegetarian, nut-allergy"
  })
    .index("by_tripId", ["tripId"])
    .index("by_userId", ["userId"])
    .index("by_status", ["status"])
    .index("by_tripId_status", ["tripId", "status"])
    .index("by_groupId", ["groupId"]),

  // ─── PAYMENTS ────────────────────────────────────────────────
  payments: defineTable({
    bookingId: v.id("bookings"),
    razorpayOrderId: v.string(),
    razorpayPaymentId: v.optional(v.string()),
    razorpaySignature: v.optional(v.string()),
    amount: v.number(),             // Paise
    currency: v.optional(v.string()),
    method: v.optional(v.string()),  // upi/card/wallet/netbanking
    status: PaymentStatus,
    installmentNumber: v.number(),   // 1 for deposit, 2+ for installments
    notes: v.optional(v.string()),
  })
    .index("by_bookingId", ["bookingId"])
    .index("by_razorpayOrderId", ["razorpayOrderId"])
    .index("by_status", ["status"]),

  // ─── WAITLIST ────────────────────────────────────────────────
  waitlist: defineTable({
    tripId: v.id("trips"),
    userId: v.id("users"),
    position: v.number(),
    seatsRequested: v.number(),
    notifiedAt: v.optional(v.number()),
    acceptedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_tripId", ["tripId"])
    .index("by_tripId_position", ["tripId", "position"]),

  // ─── USERS ────────────────────────────────────────────────────
  users: defineTable({
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    role: v.union(
      v.literal("traveler"),
      v.literal("organizer"),
      v.literal("admin"),
    ),
    clerkId: v.optional(v.string()),
    emergencyContact: v.optional(v.string()),
    dietaryPreferences: v.optional(v.string()),
  })
    .index("by_clerkId", ["clerkId"])
    .index("by_email", ["email"]),

  // ─── GROUPS ──────────────────────────────────────────────────
  // The coordination layer: replaces WhatsApp chaos
  groups: defineTable({
    name: v.string(),                          // "Manali Bachelor Trip 🏔️"
    description: v.optional(v.string()),       // "Weekend getaway for the squad"
    organizerId: v.id("users"),                // Group creator
    tripId: v.optional(v.id("trips")),         // Selected trip (null during planning)
    region: v.optional(v.union(                 // Preferred region
      v.literal("uttarakhand"),
      v.literal("himachal"),
    )),
    category: v.optional(v.union(               // Trip type preference
      v.literal("bachelor"),
      v.literal("corporate"),
      v.literal("mixed"),
    )),
    budgetMin: v.optional(v.number()),         // Per person budget range (paise)
    budgetMax: v.optional(v.number()),
    dateRangeStart: v.optional(v.number()),     // Preferred date range (unix ms)
    dateRangeEnd: v.optional(v.number()),
    maxMembers: v.number(),                    // Max group size
    isPublic: v.boolean(),                     // Open for stranger matching?
    inviteCode: v.string(),                    // Shareable invite code
    status: GroupStatus,
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organizerId", ["organizerId"])
    .index("by_status", ["status"])
    .index("by_inviteCode", ["inviteCode"])
    .index("by_tripId", ["tripId"])
    .index("by_isPublic_status", ["isPublic", "status"]),

  // ─── GROUP MEMBERS ──────────────────────────────────────────
  groupMembers: defineTable({
    groupId: v.id("groups"),
    userId: v.id("users"),
    role: MemberRole,
    dietaryPreferences: v.optional(v.string()), // "vegetarian, nut-allergy"
    emergencyContact: v.optional(v.string()),
    paymentStatus: v.union(                     // Per-member payment tracking
      v.literal("pending"),      // Invited, hasn't paid
      v.literal("deposit_paid"), // Paid deposit
      v.literal("fully_paid"),  // Paid in full
      v.literal("exempted"),    // Organizer marked as exempt
    ),
    joinedAt: v.number(),
  })
    .index("by_groupId", ["groupId"])
    .index("by_userId", ["userId"])
    .index("by_groupId_userId", ["groupId", "userId"]),

  // ─── DATE VOTES ──────────────────────────────────────────────
  // Democratic date selection: eliminates WhatsApp poll chaos
  dateVotes: defineTable({
    groupId: v.id("groups"),
    userId: v.id("users"),
    dateOption: v.number(),  // Unix timestamp of preferred date
    vote: v.union(
      v.literal("available"),    // Can make it
      v.literal("maybe"),        // Could make it
      v.literal("unavailable"),   // Can't make it
    ),
  })
    .index("by_groupId", ["groupId"])
    .index("by_groupId_dateOption", ["groupId", "dateOption"])
    .index("by_groupId_userId", ["groupId", "userId"]),

  // ─── NOTIFICATIONS ──────────────────────────────────────────────
  // In-app notification center
  notifications: defineTable({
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
    read: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_read", ["userId", "read"])
    .index("by_userId_createdAt", ["userId", "createdAt"]),

  // ─── TRAVELER PROFILES ─────────────────────────────────────────
  // 1:1 with users — travel preferences + matching visibility
  travelerProfiles: defineTable({
    userId: v.id("users"),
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
    travelStyle: v.optional(v.array(v.union(
      v.literal("spontaneous"),
      v.literal("planned"),
      v.literal("party"),
      v.literal("chill"),
      v.literal("adventure"),
      v.literal("relaxed"),
    ))),
    tripTypes: v.optional(v.array(v.union(
      v.literal("trekking"),
      v.literal("city_exploration"),
      v.literal("road_trips"),
      v.literal("beach"),
      v.literal("wildlife"),
      v.literal("cultural"),
      v.literal("food"),
    ))),
    budgetRange: v.optional(v.union(
      v.literal("backpacker"),
      v.literal("mid_range"),
      v.literal("luxury"),
    )),
    pacePreference: v.optional(v.union(
      v.literal("packed"),
      v.literal("moderate"),
      v.literal("slow"),
    )),
    accommodationStyle: v.optional(v.union(
      v.literal("hostels"),
      v.literal("budget_hotels"),
      v.literal("premium"),
      v.literal("mixed"),
    )),
    genderPreference: v.optional(v.union(
      v.literal("male"),
      v.literal("female"),
      v.literal("any"),
    )),
    ageBracket: v.optional(v.union(
      v.literal("18_25"),
      v.literal("26_35"),
      v.literal("36_45"),
      v.literal("46_plus"),
    )),
    socialLinks: v.optional(v.array(v.object({
      platform: v.union(v.literal("instagram"), v.literal("linkedin")),
      url: v.string(),
    }))),
    profilePhotoId: v.optional(v.id("_storage")),
    tripPhotoIds: v.optional(v.array(v.id("_storage"))),
    surveyCompleted: v.boolean(),
    isVisibleForMatching: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_visible", ["isVisibleForMatching"]),

  // ─── USER BLOCKS ──────────────────────────────────────────────
  // Privacy/safety — blocked users won't appear in match results
  userBlocks: defineTable({
    blockerId: v.id("users"),
    blockedId: v.id("users"),
    reason: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_blockerId", ["blockerId"])
    .index("by_blockedId", ["blockedId"])
    .index("by_blockerId_blockedId", ["blockerId", "blockedId"]),

  // ─── REPORTS ──────────────────────────────────────────────────
  // User reports for admin moderation
  reports: defineTable({
    reporterId: v.id("users"),
    reportedUserId: v.id("users"),
    reason: v.union(
      v.literal("inappropriate"),
      v.literal("fake_profile"),
      v.literal("harassment"),
      v.literal("spam"),
      v.literal("other"),
    ),
    description: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("reviewed"),
      v.literal("resolved"),
      v.literal("dismissed"),
    ),
    adminNote: v.optional(v.string()),
    createdAt: v.number(),
    resolvedAt: v.optional(v.number()),
  })
    .index("by_status", ["status"])
    .index("by_reporterId", ["reporterId"])
    .index("by_reportedUserId", ["reportedUserId"]),

  // ─── MATCH REQUESTS ──────────────────────────────────────────
  // Tripmate matching — request, accept, reject flow
  matchRequests: defineTable({
    senderId: v.id("users"),
    receiverId: v.id("users"),
    tripId: v.optional(v.id("trips")),
    message: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("rejected"),
      v.literal("cancelled"),
    ),
    compatibilityScore: v.optional(v.number()),
    createdAt: v.number(),
    respondedAt: v.optional(v.number()),
  })
    .index("by_senderId", ["senderId"])
    .index("by_receiverId", ["receiverId"])
    .index("by_receiverId_status", ["receiverId", "status"])
    .index("by_senderId_receiverId", ["senderId", "receiverId"]),

  // ─── CHATS ─────────────────────────────────────────────────────
  // 1:1 conversations between matched users
  chats: defineTable({
    user1Id: v.id("users"),
    user2Id: v.id("users"),
    lastMessageAt: v.optional(v.number()),
    lastMessagePreview: v.optional(v.string()),
    lastSenderId: v.optional(v.id("users")),
    createdAt: v.number(),
  })
    .index("by_user1Id", ["user1Id"])
    .index("by_user2Id", ["user2Id"])
    .index("by_user1Id_user2Id", ["user1Id", "user2Id"])
    .index("by_lastMessageAt", ["lastMessageAt"]),

  // ─── MESSAGES ────────────────────────────────────────────────
  // Individual messages within chats
  messages: defineTable({
    chatId: v.id("chats"),
    senderId: v.id("users"),
    content: v.string(),
    read: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_chatId", ["chatId"])
    .index("by_chatId_createdAt", ["chatId", "createdAt"]),
});