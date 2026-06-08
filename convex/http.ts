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

    if (event === "payment.captured") {
      const paymentEntity = payload.payload.payment.entity;

      await ctx.runAction(internal.payments.verifyWebhookAndConfirm, {
        orderId: paymentEntity.order_id,
        paymentId: paymentEntity.id,
        method: paymentEntity.method,
        bodyText,
        signature: request.headers.get("x-razorpay-signature") ?? "",
      });
    }

    return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
  }),
});

export default http;