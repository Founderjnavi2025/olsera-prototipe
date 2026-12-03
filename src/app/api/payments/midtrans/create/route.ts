import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const orderId = body.orderId;

    if (typeof orderId !== "string") {
      return NextResponse.json(
        { error: "Order ID tidak valid." },
        { status: 400 }
      );
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id,order_code,agent_id,product_name,target_number,selling_price,status,payment_provider,payment_reference,payment_url,expires_at")
      .eq("id", orderId)
      .eq("agent_id", user.id)
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (order.status !== "pending_payment") {
      return NextResponse.json(
        { error: "Pesanan tidak menunggu pembayaran." },
        { status: 409 }
      );
    }

    if (order.payment_provider === "midtrans" && order.payment_url) {
      return NextResponse.json({
        redirect_url: order.payment_url,
        reused: true,
      });
    }

    if (new Date(order.expires_at).getTime() <= Date.now()) {
      return NextResponse.json(
        { error: "Masa berlaku pesanan sudah habis." },
        { status: 410 }
      );
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY;

    if (!serverKey) {
      return NextResponse.json(
        { error: "Konfigurasi pembayaran belum tersedia." },
        { status: 503 }
      );
    }

    const production = process.env.MIDTRANS_IS_PRODUCTION === "true";

    const endpoint = production
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";

    const grossAmount = Math.round(Number(order.selling_price));

    if (!Number.isSafeInteger(grossAmount) || grossAmount <= 0) {
      return NextResponse.json(
        { error: "Nominal pembayaran tidak valid." },
        { status: 400 }
      );
    }

    const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    const origin = configuredSiteUrl
      ? new URL(configuredSiteUrl).origin
      : new URL(request.url).origin;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization:
          "Basic " + Buffer.from(`${serverKey}:`).toString("base64"),
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: order.order_code,
          gross_amount: grossAmount,
        },
        item_details: [
          {
            id: order.order_code,
            price: grossAmount,
            quantity: 1,
            name: order.product_name.slice(0, 50),
          },
        ],
        customer_details: {
          email: user.email || undefined,
          phone: order.target_number,
        },
        enabled_payments: ["qris"],
        expiry: {
          unit: "minutes",
          duration: 30,
        },
        callbacks: {
          finish: `${origin}/dashboard`,
        },
      }),
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok || !result.token || !result.redirect_url) {
      console.error("Midtrans create transaction failed:", result);

      return NextResponse.json(
        { error: "Midtrans gagal membuat invoice." },
        { status: 502 }
      );
    }

    const { error: attachError } = await supabase.rpc(
      "attach_midtrans_payment",
      {
        p_order_id: order.id,
        p_midtrans_order_id: order.order_code,
        p_redirect_url: result.redirect_url,
      }
    );

    if (attachError) {
      console.error("Attach Midtrans payment failed:", attachError);

      return NextResponse.json(
        { error: "Invoice dibuat tetapi gagal disimpan ke pesanan. Periksa status transaksi sebelum mencoba ulang." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      token: result.token,
      redirect_url: result.redirect_url,
    });
  } catch (error) {
    console.error("Midtrans create error:", error);

    return NextResponse.json(
      { error: "Terjadi kesalahan saat membuat pembayaran." },
      { status: 500 }
    );
  }
}
