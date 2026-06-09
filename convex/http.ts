import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

const http = httpRouter();

http.route({
  path: "/api/razorpay/webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bodyText = await request.text();

    let payload: any;
    try {
      payload = JSON.parse(bodyText);
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400 });
    }

    const event = payload.event;
    const paymentEntity = payload.payload?.payment?.entity;

    if (!paymentEntity) {
      console.warn(`Webhook event ${event} missing payment entity`);
      return new Response(JSON.stringify({ status: "ignored" }), { status: 200 });
    }

    if (event === "payment.captured") {
      await ctx.runAction(internal.payments.verifyWebhookAndConfirm, {
        orderId: paymentEntity.order_id,
        paymentId: paymentEntity.id,
        method: paymentEntity.method,
        bodyText,
        signature: request.headers.get("x-razorpay-signature") ?? "",
      });
    } else if (event === "payment.failed") {
      await ctx.runMutation(internal.bookings.handlePaymentFailed, {
        razorpayOrderId: paymentEntity.order_id,
        razorpayPaymentId: paymentEntity.id,
        errorCode: paymentEntity.error_code ?? "",
        errorDescription: paymentEntity.error_description ?? "",
      });
    } else {
      console.log(`Unhandled webhook event: ${event}`);
    }

    return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
  }),
});

export default http;