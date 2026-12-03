import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!serverKey || !supabaseUrl || !serviceKey) {
      console.error("Payment webhook environment is incomplete.");

      return NextResponse.json(
        { error: "Server configuration error." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
    } = body;

    if (
      typeof order_id !== "string" ||
      typeof status_code !== "string" ||
      typeof gross_amount !== "string" ||
      typeof signature_key !== "string"
    ) {
      return NextResponse.json(
        { error: "Invalid notification." },
        { status: 400 }
      );
    }

    const expectedSignature = createHash("sha512")
      .update(order_id + status_code + gross_amount + serverKey)
      .digest("hex");

    const received = Buffer.from(signature_key.toLowerCase(), "hex");
    const expected = Buffer.from(expectedSignature, "hex");

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return NextResponse.json(
        { error: "Invalid signature." },
        { status: 403 }
      );
    }

    const base = supabaseUrl.replace(/\/$/, "");
    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    };

    const lookup = new URL(`${base}/rest/v1/orders`);
    lookup.searchParams.set("order_code", `eq.${order_id}`);
    lookup.searchParams.set("select", "id,order_code,selling_price,status,payment_provider,payment_reference");

    const orderResponse = await fetch(lookup, {
      headers,
      cache: "no-store",
    });

    if (!orderResponse.ok) {
      console.error("Order lookup failed:", await orderResponse.text());
      return NextResponse.json(
        { error: "Order lookup failed." },
        { status: 500 }
      );
    }

    const orders = await orderResponse.json();
    const order = orders[0];

    if (!order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    if (
      order.payment_provider !== "midtrans" ||
      order.payment_reference !== order_id ||
      Number(order.selling_price) !== Number(gross_amount)
    ) {
      return NextResponse.json(
        { error: "Payment does not match order." },
        { status: 422 }
      );
    }

    let newStatus: string | null = null;

    if (
      status_code === "200" &&
      (transaction_status === "settlement" ||
        (transaction_status === "capture" && fraud_status === "accept"))
    ) {
      newStatus = "paid";
    } else if (transaction_status === "expire") {
      newStatus = "cancelled";
    } else if (
      transaction_status === "cancel" ||
      transaction_status === "deny"
    ) {
      newStatus = "failed";
    }

    if (!newStatus) {
      return NextResponse.json({ received: true });
    }

    if (order.status !== "pending_payment") {
      return NextResponse.json({
        received: true,
        already_processed: true,
      });
    }

    const rpcResponse = await fetch(
      `${base}/rest/v1/rpc/apply_midtrans_notification`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          p_order_code: order_id,
          p_gross_amount: Number(gross_amount),
          p_new_status: newStatus,
        }),
        cache: "no-store",
      }
    );

    if (!rpcResponse.ok) {
      console.error(
        "Atomic payment update failed:",
        await rpcResponse.text()
      );

      return NextResponse.json(
        { error: "Could not process payment notification." },
        { status: 500 }
      );
    }

    const updated = await rpcResponse.json();

    return NextResponse.json({
      received: true,
      status: updated ? newStatus : "already_processed",
      already_processed: !updated,
    });
  } catch (error) {
    console.error("Midtrans webhook error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
