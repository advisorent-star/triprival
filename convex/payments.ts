import { action } from "./_generated/server";
import { v } from "convex/values";
import { api, internal } from "./_generated/api";

async function hmacSha256(key: string, data: string): Promise<string> {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(data));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const createRazorpayOrder = action({
  args: {
    bookingId: v.id("bookings"),
  },
  handler: async (ctx, args): Promise<{ orderId: string; amount: number; currency: string; keyId: string }> => {
    const booking: any = await ctx.runQuery(api.bookings.getBooking, { bookingId: args.bookingId });
    if (!booking) throw new Error("Booking not found");
    if (booking.status !== "pending") throw new Error("Booking is not in pending state");

    const trip: any = await ctx.runQuery(api.bookings.getTrip, { tripId: booking.tripId });
    if (!trip) throw new Error("Trip not found");

    const depositAmount = Math.min(trip.depositAmount * booking.seatsReserved, booking.totalAmount);

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!;
    const keySecret = process.env.RAZORPAY_KEY_SECRET!;

    const authHeader = "Basic " + btoa(keyId + ":" + keySecret);

    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": authHeader,
      },
      body: JSON.stringify({
        amount: depositAmount,
        currency: "INR",
        receipt: `booking_${args.bookingId}`,
        notes: {
          bookingId: args.bookingId,
          tripTitle: trip.title,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Razorpay order creation failed: ${errorText}`);
    }

    const order = await response.json();

    await ctx.runMutation(api.bookings.createPaymentRecord, {
      bookingId: args.bookingId,
      razorpayOrderId: order.id,
      amount: depositAmount,
      installmentNumber: 1,
    });

    return {
      orderId: order.id,
      amount: depositAmount,
      currency: order.currency,
      keyId: keyId,
    };
  },
});

export const verifyRazorpaySignature = action({
  args: {
    orderId: v.string(),
    paymentId: v.string(),
    signature: v.string(),
  },
  handler: async (ctx, args): Promise<{ verified: boolean }> => {
    const keySecret = process.env.RAZORPAY_KEY_SECRET!;
    const expectedSignature = await hmacSha256(keySecret, `${args.orderId}|${args.paymentId}`);

    if (expectedSignature !== args.signature) {
      throw new Error("Invalid payment signature");
    }

    await ctx.runMutation(internal.bookings.confirmPayment, {
      razorpayOrderId: args.orderId,
      razorpayPaymentId: args.paymentId,
      razorpaySignature: args.signature,
    });

    return { verified: true };
  },
});

export const verifyWebhookAndConfirm = action({
  args: {
    orderId: v.string(),
    paymentId: v.string(),
    method: v.optional(v.string()),
    bodyText: v.string(),
    signature: v.string(),
  },
  handler: async (ctx, args): Promise<{ status: string }> => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET!;
    const expectedSignature = await hmacSha256(webhookSecret, args.bodyText);

    if (expectedSignature !== args.signature) {
      console.error("Invalid webhook signature");
      return { status: "invalid_signature" };
    }

    await ctx.runMutation(internal.bookings.handleRazorpayWebhook, {
      razorpayOrderId: args.orderId,
      razorpayPaymentId: args.paymentId,
      razorpaySignature: "",
      method: args.method,
    });

    return { status: "ok" };
  },
});