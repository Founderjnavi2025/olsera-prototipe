"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !data.user) {
        router.replace("/login?next=/dashboard");
        return;
      }

      setEmail(data.user.email ?? "");
      setLoading(false);
    }

    loadAccount();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  async function logout() {
    setLoggingOut(true);
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="agent-dashboard">
        <div className="dashboard-loading">Memuat akun agen...</div>
      </main>
    );
  }

  return (
    <main className="agent-dashboard">
      <header className="agent-header">
        <a href="/" className="brand">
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
        <h1>Dashboard Agen</h1>
        <p>Kelola pesanan dan kebutuhan produk digitalmu di sini.</p>
      </section>

      <section className="agent-stats">
        <article>
          <span>Saldo akun</span>
          <strong>Rp0</strong>
          <small>Belum menggunakan sistem deposit</small>
        </article>
        <article>
          <span>Total pesanan</span>
          <strong>0</strong>
          <small>Pesanan akan tampil di sini</small>
        </article>
        <article>
          <span>Pesanan berhasil</span>
          <strong>0</strong>
          <small>Riwayat transaksi agen</small>
        </article>
      </section>

      <section className="agent-actions">
        <div>
          <span className="eyebrow">MULAI BERJUALAN</span>
          <h2>Pilih produk digital</h2>
          <p>Pilih produk untuk melihat katalog dan harga contoh.</p>
          <a href="/#produk">Buka katalog produk →</a>
        </div>
        <div className="agent-action-icon">🛍️</div>
      </section>

      <section className="agent-orders">
        <div className="orders-heading">
          <div>
            <h2>Riwayat pesanan</h2>
            <p>Daftar transaksi akun agen.</p>
          </div>
          <span>0 pesanan</span>
        </div>

        <div className="empty-orders">
          <span>📦</span>
          <strong>Belum ada pesanan</strong>
          <p>Pesananmu akan muncul di bagian ini setelah sistem transaksi aktif.</p>
          <a href="/#produk">Lihat katalog</a>
        </div>
      </section>

      <footer className="agent-footer">
        PulsaGratis Agent Center · Sistem transaksi sedang dipersiapkan.
      </footer>
    </main>
  );
}
