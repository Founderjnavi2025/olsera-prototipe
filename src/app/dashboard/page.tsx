"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: string;
  name: string;
  category: string;
  operator: string | null;
  nominal: string;
  selling_price: number;
};

type AgentProfile = {
  full_name: string | null;
  phone: string | null;
  agent_code: string;
  status: string;
};

type AgentOrder = {
  id: string;
  order_code: string;
  product_name: string;
  product_sku: string;
  target_number: string;
  selling_price: number;
  status: string;
  created_at: string;
  expires_at: string;
  payment_url: string | null;
};

const money = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value));

const dateFormat = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

const statusLabels: Record<string, string> = {
  pending_payment: "Menunggu pembayaran",
  paid: "Sudah dibayar",
  processing: "Sedang diproses",
  success: "Berhasil",
  failed: "Gagal",
  cancelled: "Dibatalkan",
  refunded: "Dikembalikan",
};

export default function DashboardPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<AgentProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<AgentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [target, setTarget] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState<"success" | "error">("success");
  const [filter, setFilter] = useState("all");

  const loadDashboard = useCallback(async (initial = false) => {
    if (initial) setLoading(true);
    else setRefreshing(true);

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      router.replace("/login?next=/dashboard");
      return;
    }

    setEmail(authData.user.email ?? "");

    const [profileResult, productResult, orderResult] = await Promise.all([
      supabase
        .from("agent_profiles")
        .select("full_name,phone,agent_code,status")
        .eq("user_id", authData.user.id)
        .maybeSingle(),

      supabase
        .from("products")
        .select("id,name,category,operator,nominal,selling_price")
        .eq("is_active", true)
        .order("category")
        .order("selling_price"),

      supabase
        .from("orders")
        .select("id,order_code,product_name,product_sku,target_number,selling_price,status,created_at,expires_at,payment_url")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (profileResult.error) {
      setNotice("Profil agen gagal dimuat: " + profileResult.error.message);
      setNoticeType("error");
    } else {
      setProfile(profileResult.data as AgentProfile | null);
    }

    if (productResult.error) {
      setNotice("Katalog gagal dimuat: " + productResult.error.message);
      setNoticeType("error");
    } else {
      setProducts((productResult.data ?? []) as Product[]);
    }

    if (orderResult.error) {
      setNotice("Riwayat pesanan gagal dimuat: " + orderResult.error.message);
      setNoticeType("error");
    } else {
      setOrders((orderResult.data ?? []) as AgentOrder[]);
    }

    setLoading(false);
    setRefreshing(false);
  }, [router, supabase]);

  useEffect(() => {
    loadDashboard(true);
  }, [loadDashboard]);

  const hasPendingOrders = orders.some(
    (order) => order.status === "pending_payment"
  );

  useEffect(() => {
    if (!hasPendingOrders) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadDashboard(false);
      }
    }, 10000);

    return () => window.clearInterval(timer);
  }, [hasPendingOrders, loadDashboard]);

  const selected = products.find((item) => item.id === selectedProduct);

  const stats = useMemo(() => ({
    total: orders.length,
    pending: orders.filter((item) => item.status === "pending_payment").length,
    success: orders.filter((item) => item.status === "success").length,
  }), [orders]);

  const visibleOrders = orders.filter((order) => {
    if (filter === "all") return true;
    return order.status === filter;
  });

  async function createOrder() {
    if (!selected) {
      setNotice("Pilih produk terlebih dahulu.");
      setNoticeType("error");
      return;
    }

    const cleanTarget = target.trim();

    if (cleanTarget.length < 5) {
      setNotice("Nomor tujuan atau ID pelanggan belum valid.");
      setNoticeType("error");
      return;
    }

    if (profile?.status !== "active") {
      setNotice("Akun agen belum aktif. Hubungi administrator.");
      setNoticeType("error");
      return;
    }

    setSubmitting(true);
    setNotice("");

    const { data, error } = await supabase.rpc("create_agent_order", {
      p_product_id: selected.id,
      p_target_number: cleanTarget,
    });

    setSubmitting(false);

    if (error) {
      setNotice("Pesanan gagal dibuat: " + error.message);
      setNoticeType("error");
      return;
    }

    setNotice("Pesanan berhasil dicatat. Pembayaran QRIS belum tersedia.");
    setNoticeType("success");
    setSelectedProduct("");
    setTarget("");

    await loadDashboard(false);
    document.getElementById("riwayat")?.scrollIntoView({
      behavior: "smooth",
    });

    if (!data) {
      setNotice("Respons pembuatan pesanan tidak ditemukan. Periksa riwayat.");
      setNoticeType("error");
    }
  }

  async function payOrder(orderId: string) {
    setNotice("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/payments/midtrans/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      const result = await response.json();

      if (!response.ok || !result.redirect_url) {
        setNotice(result.error || "Gagal membuat pembayaran.");
        setNoticeType("error");
        setSubmitting(false);
        return;
      }

      window.location.assign(result.redirect_url);
    } catch {
      setNotice("Tidak dapat menghubungi server pembayaran.");
      setNoticeType("error");
      setSubmitting(false);
    }
  }

  async function logout() {
    setLoggingOut(true);
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="agent-dashboard">
        <div className="dashboard-loading">Memuat dashboard agen...</div>
      </main>
    );
  }

  return (
    <main className="agent-dashboard">
      <header className="agent-header">
        <a href="/dashboard" className="brand">
          <span className="brand-icon">P</span>
          <span>PULSAGRATIS<small>AGENT CENTER</small></span>
        </a>

        <div className="agent-account">
          <span>{email}</span>
          <button onClick={logout} disabled={loggingOut}>
            {loggingOut ? "Keluar..." : "Keluar"}
          </button>
        </div>
      </header>

      <section className="dashboard-welcome">
        <span className="eyebrow">AGENT CENTER</span>
        <h1>Halo, {profile?.full_name || "Agen"} 👋</h1>
        <p>Selamat datang di pusat transaksi PulsaGratis.</p>

        <div className="agent-identity">
          <span>Kode agen</span>
          <strong>{profile?.agent_code || "Belum tersedia"}</strong>
          <span className={profile?.status === "active" ? "agent-active" : "agent-inactive"}>
            {profile?.status === "active" ? "● Aktif" : "● Belum aktif"}
          </span>
        </div>
      </section>

      {notice && (
        <div className={`dashboard-notice ${noticeType}`}>
          {notice}
          <button onClick={() => setNotice("")}>×</button>
        </div>
      )}

      <section className="agent-stats">
        <article>
          <span>Total pesanan</span>
          <strong>{stats.total}</strong>
          <small>50 pesanan terakhir</small>
        </article>
        <article>
          <span>Menunggu pembayaran</span>
          <strong>{stats.pending}</strong>
          <small>Menunggu integrasi QRIS</small>
        </article>
        <article>
          <span>Pesanan berhasil</span>
          <strong>{stats.success}</strong>
          <small>Transaksi selesai</small>
        </article>
      </section>

      <section className="agent-actions" id="buat-pesanan">
        <div>
          <span className="eyebrow">BUAT TRANSAKSI</span>
          <h2>Pesan produk digital</h2>
          <p>Pilih produk, masukkan nomor tujuan, lalu buat pesanan.</p>
        </div>
        <div className="agent-action-icon">🛍️</div>
      </section>

      <section className="agent-order-form">
        <div className="form-field">
          <label htmlFor="product">Pilih produk</label>
          <select
            id="product"
            value={selectedProduct}
            onChange={(event) => setSelectedProduct(event.target.value)}
          >
            <option value="">Pilih produk dari katalog</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} — {product.nominal} — {money(product.selling_price)}
              </option>
            ))}
          </select>
        </div>

        {selected && (
          <div className="selected-product-info">
            <span>Harga pesanan</span>
            <strong>{money(selected.selling_price)}</strong>
          </div>
        )}

        <div className="form-field">
          <label htmlFor="target">Nomor tujuan / ID pelanggan</label>
          <input
            id="target"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            placeholder="Contoh: 081234567890"
            maxLength={40}
          />
        </div>

        <button
          className="create-order-button"
          onClick={createOrder}
          disabled={submitting || !selected || profile?.status !== "active"}
        >
          {submitting ? "Membuat pesanan..." : "Buat pesanan →"}
        </button>

        <p className="order-warning">
          Pembayaran QRIS menggunakan Midtrans Sandbox. Status pembayaran
          diperbarui otomatis melalui webhook. Pengiriman produk menunggu
          integrasi supplier.
        </p>
      </section>

      <section className="agent-orders" id="riwayat">
        <div className="orders-heading">
          <div>
            <h2>Riwayat pesanan</h2>
            <p>Transaksi terbaru akun agen.</p>
          </div>
          <button
            className="refresh-orders"
            onClick={() => loadDashboard(false)}
            disabled={refreshing}
          >
            {refreshing ? "Memuat..." : "↻ Refresh"}
          </button>
        </div>

        <div className="order-filters">
          {[
            ["all", "Semua"],
            ["pending_payment", "Menunggu"],
            ["success", "Berhasil"],
            ["failed", "Gagal"],
          ].map(([value, label]) => (
            <button
              key={value}
              className={filter === value ? "order-filter active-filter" : "order-filter"}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        {visibleOrders.length === 0 ? (
          <div className="empty-orders">
            <span>📦</span>
            <strong>Belum ada pesanan</strong>
            <p>Pesanan yang dibuat akan muncul di bagian ini.</p>
          </div>
        ) : (
          <div className="orders-list">
            {visibleOrders.map((order) => (
              <article className="order-row" key={order.id}>
                <div className="order-main">
                  <strong>{order.product_name}</strong>
                  <span>{order.order_code}</span>
                  <small>Tujuan: {order.target_number}</small>
                  <small>{dateFormat(order.created_at)}</small>
                </div>
                <div className="order-side">
                  <strong>{money(order.selling_price)}</strong>
                  <span className={`order-status status-${order.status}`}>
                    {statusLabels[order.status] ?? order.status}
                  </span>
                  {order.status === "pending_payment" && (
                    <button
                      className="pay-order-button"
                      onClick={() => payOrder(order.id)}
                      disabled={submitting}
                    >
                      {submitting ? "Memproses..." : "Bayar QRIS"}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="agent-footer">
        PulsaGratis Agent Center · Midtrans Sandbox · Supplier dalam pengembangan.
      </footer>
    </main>
  );
}
