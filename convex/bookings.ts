import { internalMutation, mutation, query } from "./_generated/server";
import { v } from "convex/values";

const VALID_BOOKING_TRANSITIONS: Record<string, string[]> = {
  pending: ["deposit_paid", "waitlisted", "cancelled"],
  deposit_paid: ["fully_paid", "cancelled", "refund_init"],
  fully_paid: ["completed", "cancelled", "refund_init"],
  waitlisted: ["pending", "cancelled"],
  refund_init: ["cancelled"],
  cancelled: [],
  completed: [],
};

function validateTransition(current: string, next: string) {
  const allowed = VALID_BOOKING_TRANSITIONS[current];
  if (!allowed || !allowed.includes(next)) {
    throw new Error(`Invalid transition: ${current} → ${next}`);
  }
}

export const listOpenTrips = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("trips")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .order("desc")
      .collect();
  },
});

export const listTripsByRegion = query({
  args: { region: v.union(v.literal("uttarakhand"), v.literal("himachal")) },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("trips")
      .withIndex("by_region_status", (q) => q.eq("region", args.region).eq("status", "open"))
      .order("desc")
      .collect();
  },
});

export const listTripsByCategory = query({
  args: { category: v.union(v.literal("bachelor"), v.literal("corporate"), v.literal("mixed")) },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("trips")
      .withIndex("by_category_status", (q) => q.eq("category", args.category).eq("status", "open"))
      .order("desc")
      .collect();
  },
});

export const listTripsByRegionAndCategory = query({
  args: {
    region: v.optional(v.string()),
    category: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.region === "uttarakhand" || args.region === "himachal") {
      const trips = await ctx.db
        .query("trips")
        .withIndex("by_region_status", (q) => q.eq("region", args.region as "uttarakhand" | "himachal").eq("status", "open"))
        .order("desc")
        .collect();

      if (args.category === "bachelor" || args.category === "corporate" || args.category === "mixed") {
        return trips.filter((t) => t.category === args.category);
      }
      return trips;
    }

    if (args.category === "bachelor" || args.category === "corporate" || args.category === "mixed") {
      return await ctx.db
        .query("trips")
        .withIndex("by_category_status", (q) => q.eq("category", args.category as "bachelor" | "corporate" | "mixed").eq("status", "open"))
        .order("desc")
        .collect();
    }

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
    return trip ?? null;
  },
});

export const getMyBookings = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("bookings")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .order("desc")
      .collect();
  },
});

export const getBooking = query({
  args: { bookingId: v.id("bookings") },
  handler: async (ctx, args) => {
    const booking = await ctx.db.get(args.bookingId);
    return booking ?? null;
  },
});

export const getBookingsForTrip = query({
  args: { tripId: v.id("trips") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("bookings")
      .withIndex("by_tripId", (q) => q.eq("tripId", args.tripId))
      .collect();
  },
});

export const getPaymentsForBooking = query({
  args: { bookingId: v.id("bookings") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("payments")
      .withIndex("by_bookingId", (q) => q.eq("bookingId", args.bookingId))
      .order("desc")
      .collect();
  },
});

export const getWaitlistForTrip = query({
  args: { tripId: v.id("trips") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("waitlist")
      .withIndex("by_tripId_position", (q) => q.eq("tripId", args.tripId))
      .collect();
  },
});

export const getUserByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .first();
  },
});

export const createOrUpdateUser = mutation({
  args: {
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        email: args.email,
        phone: args.phone ?? existing.phone,
      });
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: args.clerkId,
      name: args.name,
      email: args.email,
      phone: args.phone,
      role: "traveler",
    });
  },
});

export const reserveSeat = mutation({
  args: {
    tripId: v.id("trips"),
    userId: v.id("users"),
    seatsReserved: v.number(),
  },
  handler: async (ctx, args) => {
    const trip = await ctx.db.get(args.tripId);
    if (!trip) throw new Error("Trip not found");
    if (trip.status !== "open") throw new Error("Trip is not open for booking");
    if (trip.availableSeats < args.seatsReserved) {
      throw new Error("Not enough seats available");
    }

    const TEN_MINUTES = 10 * 60 * 1000;
    const totalAmount = trip.pricePerSeat * args.seatsReserved;
    const depositAmount = Math.min(trip.depositAmount * args.seatsReserved, totalAmount);

    const existingBooking = await ctx.db
      .query("bookings")
      .withIndex("by_tripId", (q) => q.eq("tripId", args.tripId))
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .filter((q) => q.neq(q.field("status"), "cancelled"))
      .first();

    if (existingBooking) throw new Error("You already have an active booking for this trip");

    const bookingId = await ctx.db.insert("bookings", {
      tripId: args.tripId,
      userId: args.userId,
      seatsReserved: args.seatsReserved,
      status: "pending",
      totalAmount,
      amountPaid: 0,
      balanceDue: totalAmount,
      nextPaymentDue: undefined,
      reservedUntil: Date.now() + TEN_MINUTES,
      cancelledAt: undefined,
      cancellationReason: undefined,
      refundAmount: undefined,
      confirmedAt: undefined,
    });

    await ctx.db.patch(args.tripId, {
      availableSeats: trip.availableSeats - args.seatsReserved,
    });

    return { bookingId, depositAmount };
  },
});

export const joinWaitlist = mutation({
  args: {
    tripId: v.id("trips"),
    userId: v.id("users"),
    seatsRequested: v.number(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("waitlist")
      .withIndex("by_tripId", (q) => q.eq("tripId", args.tripId))
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .first();

    if (existing) throw new Error("Already on waitlist");

    const waitlistEntries = await ctx.db
      .query("waitlist")
      .withIndex("by_tripId_position", (q) => q.eq("tripId", args.tripId))
      .collect();

    const maxPosition = waitlistEntries.length > 0
      ? Math.max(...waitlistEntries.map((e) => e.position))
      : 0;

    const trip = await ctx.db.get(args.tripId);

    const waitlistId = await ctx.db.insert("waitlist", {
      tripId: args.tripId,
      userId: args.userId,
      position: maxPosition + 1,
      seatsRequested: args.seatsRequested,
      notifiedAt: undefined,
      acceptedAt: undefined,
      createdAt: Date.now(),
    });

    await ctx.db.insert("notifications", {
      userId: args.userId,
      type: "waitlist_open",
      title: "You're on the Waitlist!",
      message: trip
        ? `You're #${maxPosition + 1} on the waitlist for ${trip.title}. We'll notify you when a spot opens.`
        : `You're #${maxPosition + 1} on the waitlist. We'll notify you when a spot opens.`,
      link: `/trips/${args.tripId}`,
      read: false,
      createdAt: Date.now(),
    });

    return waitlistId;
  },
});

export const createPaymentRecord = mutation({
  args: {
    bookingId: v.id("bookings"),
    razorpayOrderId: v.string(),
    amount: v.number(),
    installmentNumber: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("payments", {
      bookingId: args.bookingId,
      razorpayOrderId: args.razorpayOrderId,
      razorpayPaymentId: undefined,
      razorpaySignature: undefined,
      amount: args.amount,
      currency: "INR",
      method: undefined,
      status: "created",
      installmentNumber: args.installmentNumber,
      notes: undefined,
    });
  },
});

export const handlePaymentFailed = internalMutation({
  args: {
    razorpayOrderId: v.string(),
    razorpayPaymentId: v.string(),
    errorCode: v.string(),
    errorDescription: v.string(),
  },
  handler: async (ctx, args) => {
    const payment = await ctx.db
      .query("payments")
      .withIndex("by_razorpayOrderId", (q) => q.eq("razorpayOrderId", args.razorpayOrderId))
      .unique();

    if (!payment) throw new Error("Payment record not found");
    if (payment.status !== "created") return { status: "already_processed" };

    await ctx.db.patch(payment._id, {
      razorpayPaymentId: args.razorpayPaymentId,
      status: "failed",
      notes: `Failed: ${args.errorCode} - ${args.errorDescription}`,
    });

    const booking = await ctx.db.get(payment.bookingId);
    if (booking) {
      await ctx.db.insert("notifications", {
        userId: booking.userId,
        type: "payment_failed",
        title: "Payment Failed",
        message: `Your payment of ${(payment.amount / 100).toLocaleString("en-IN")} INR failed. Please try again.`,
        link: `/bookings/${payment.bookingId}`,
        read: false,
        createdAt: Date.now(),
      });
    }

    return { status: "recorded" };
  },
});

export const confirmPayment = internalMutation({
  args: {
    razorpayOrderId: v.string(),
    razorpayPaymentId: v.string(),
    razorpaySignature: v.string(),
    method: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const payment = await ctx.db
      .query("payments")
      .withIndex("by_razorpayOrderId", (q) => q.eq("razorpayOrderId", args.razorpayOrderId))
      .unique();

    if (!payment) throw new Error("Payment not found");
    if (payment.status === "captured") return payment;

    await ctx.db.patch(payment._id, {
      razorpayPaymentId: args.razorpayPaymentId,
      razorpaySignature: args.razorpaySignature,
      method: args.method,
      status: "captured",
    });

    const booking = await ctx.db.get(payment.bookingId);
    if (!booking) throw new Error("Booking not found");

    const newAmountPaid = booking.amountPaid + payment.amount;
    const newBalanceDue = booking.totalAmount - newAmountPaid;

    const newStatus = newBalanceDue <= 0 ? "fully_paid" : "deposit_paid";
    validateTransition(booking.status, newStatus);

    await ctx.db.patch(payment.bookingId, {
      status: newStatus,
      amountPaid: newAmountPaid,
      balanceDue: Math.max(0, newBalanceDue),
      confirmedAt: Date.now(),
      reservedUntil: undefined,
    });

    return payment;
  },
});

export const cancelBooking = mutation({
  args: {
    bookingId: v.id("bookings"),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const booking = await ctx.db.get(args.bookingId);
    if (!booking) throw new Error("Booking not found");

    if (booking.status === "cancelled") throw new Error("Booking already cancelled");

    const newStatus = booking.amountPaid > 0 ? "refund_init" : "cancelled";
    validateTransition(booking.status, newStatus);

    await ctx.db.patch(args.bookingId, {
      status: newStatus,
      cancelledAt: Date.now(),
      cancellationReason: args.reason,
      refundAmount: booking.amountPaid > 0 ? booking.amountPaid : undefined,
    });

    const trip = await ctx.db.get(booking.tripId);
    if (trip) {
      await ctx.db.patch(booking.tripId, {
        availableSeats: trip.availableSeats + booking.seatsReserved,
      });
    }

    await ctx.db.insert("notifications", {
      userId: booking.userId,
      type: newStatus === "refund_init" ? "refund_processed" : "booking_confirmed",
      title: newStatus === "refund_init" ? "Refund Being Processed" : "Booking Cancelled",
      message: newStatus === "refund_init"
        ? `Your refund is being processed. It typically takes 5–7 business days.`
        : `Your booking has been cancelled.`,
      link: `/bookings/${args.bookingId}`,
      read: false,
      createdAt: Date.now(),
    });

    return { status: newStatus };
  },
});

export const handleRazorpayWebhook = internalMutation({
  args: {
    razorpayOrderId: v.string(),
    razorpayPaymentId: v.string(),
    razorpaySignature: v.string(),
    method: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const payment = await ctx.db
      .query("payments")
      .withIndex("by_razorpayOrderId", (q) => q.eq("razorpayOrderId", args.razorpayOrderId))
      .unique();

    if (!payment) throw new Error("Payment record not found");
    if (payment.status === "captured") return { status: "already_processed" };

    await ctx.db.patch(payment._id, {
      razorpayPaymentId: args.razorpayPaymentId,
      razorpaySignature: args.razorpaySignature,
      method: args.method,
      status: "captured",
    });

    const booking = await ctx.db.get(payment.bookingId);
    if (!booking) throw new Error("Booking not found");

    const newAmountPaid = booking.amountPaid + payment.amount;
    const newBalanceDue = booking.totalAmount - newAmountPaid;
    const newStatus = newBalanceDue <= 0 ? "fully_paid" : "deposit_paid";

    validateTransition(booking.status, newStatus);

    await ctx.db.patch(payment.bookingId, {
      status: newStatus,
      amountPaid: newAmountPaid,
      balanceDue: Math.max(0, newBalanceDue),
      confirmedAt: Date.now(),
      reservedUntil: undefined,
    });

    await ctx.db.insert("notifications", {
      userId: booking.userId,
      type: newStatus === "fully_paid" ? "fully_paid" : "deposit_paid",
      title: newStatus === "fully_paid" ? "Payment Complete!" : "Deposit Confirmed",
      message: newStatus === "fully_paid"
        ? `Your payment for the trip is complete. You're all set!`
        : `Your deposit has been confirmed. Your seat is locked in!`,
      link: `/bookings/${payment.bookingId}`,
      read: false,
      createdAt: Date.now(),
    });

    return { status: "processed", bookingStatus: newStatus };
  },
});