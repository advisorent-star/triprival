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
  })
    .index("by_tripId", ["tripId"])
    .index("by_userId", ["userId"])
    .index("by_status", ["status"])
    .index("by_tripId_status", ["tripId", "status"]),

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
});