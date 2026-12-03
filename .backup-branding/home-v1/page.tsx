"use client";

import { useMemo, useState } from "react";

const products = [
  { id: 1, name: "Pulsa Telkomsel", category: "Pulsa", price: 10700, nominal: "10.000", icon: "📱", color: "red" },
  { id: 2, name: "Pulsa Telkomsel", category: "Pulsa", price: 25700, nominal: "25.000", icon: "📱", color: "red" },
  { id: 3, name: "Pulsa XL", category: "Pulsa", price: 10800, nominal: "10.000", icon: "📱", color: "blue" },
  { id: 4, name: "Pulsa Indosat", category: "Pulsa", price: 10700, nominal: "10.000", icon: "📱", color: "yellow" },
  { id: 5, name: "Paket Data Telkomsel", category: "Data", price: 28500, nominal: "5 GB / 30 Hari", icon: "🌐", color: "red" },
  { id: 6, name: "Paket Data XL", category: "Data", price: 22000, nominal: "5 GB / 30 Hari", icon: "🌐", color: "blue" },
  { id: 7, name: "Token PLN", category: "PLN", price: 20500, nominal: "20.000", icon: "⚡", color: "yellow" },
  { id: 8, name: "Token PLN", category: "PLN", price: 50500, nominal: "50.000", icon: "⚡", color: "yellow" },
  { id: 9, name: "Voucher Google Play", category: "Voucher", price: 55000, nominal: "50.000", icon: "🎮", color: "green" },
  { id: 10, name: "Voucher Game", category: "Voucher", price: 16500, nominal: "86 Diamonds", icon: "🎮", color: "purple" },
];

const categories = ["Semua", "Pulsa", "Data", "PLN", "Voucher"];
const money = (value: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export default function Home() {
  const [category, setCategory] = useState("Semua");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<(typeof products)[number] | null>(null);
  const [phone, setPhone] = useState("");
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => products.filter((p) => {
    const matchCategory = category === "Semua" || p.category === category;
    const matchSearch = `${p.name} ${p.nominal}`.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  }), [category, search]);

  function orderProduct() {
    if (!selected) return;
    if (phone.trim().length < 8) {
      setNotice("Masukkan nomor tujuan yang valid.");
      return;
    }
    setNotice(`Pesanan simulasi ${selected.name} ${selected.nominal} untuk ${phone} berhasil dibuat. QRIS asli belum terhubung.`);
  }

  return (
    <main className="pulsagratis">
      <aside className="sidebar">
        <a href="/" className="brand">
          <span className="brand-icon">O</span>
          <span>PULSAGRATIS<small>DIGITAL DISTRIBUTOR</small></span>
        </a>
        <div className="side-label">MENU UTAMA</div>
        <a className="side-link active" href="/">▦ <span>Dashboard</span></a>
        <a className="side-link" href="#produk">▤ <span>Katalog Produk</span></a>
        <a className="side-link" href="#transaksi">↗ <span>Transaksi</span></a>
        <a className="side-link" href="#agen">♙ <span>Manajemen Agen</span></a>
        <div className="side-label side-label-bottom">AKUN</div>
        <a className="side-link" href="/profile">⚙ <span>Profil Saya</span></a>
        <a className="side-link" href="/login">⇥ <span>Login / Keluar</span></a>
        <div className="sidebar-bottom">
          <div className="support-icon">✦</div>
          <strong>Butuh bantuan?</strong>
          <p>Tim PulsaGratis siap membantu operasional agen.</p>
          <a href="mailto:support@pulsagratis.id">Hubungi kami ↗</a>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Workspace / <b>Dashboard</b></div>
            <h1>Dashboard Distributor</h1>
          </div>
          <div className="top-actions">
            <span className="status-pill"><i /> Sistem Demo</span>
            <div className="avatar">A</div>
            <div className="account"><b>Admin PulsaGratis</b><small>Distributor Utama</small></div>
          </div>
        </header>

        <div className="welcome">
          <div>
            <span className="eyebrow">PULSAGRATIS DISTRIBUTOR NETWORK</span>
            <h2>Semua kebutuhan digital,<br />dalam satu platform.</h2>
            <p>Jual pulsa, paket data, token listrik, dan voucher digital dengan mudah.</p>
            <a href="#produk" className="primary-link">Jelajahi produk <span>→</span></a>
          </div>
          <div className="hero-art">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="phone-art"><span>PULSAGRATIS</span><strong>⚡</strong><small>Digital Payment</small></div>
            <div className="float-card float-top">✓ Pembelian mudah</div>
            <div className="float-card float-bottom">QRIS • Praktis • Cepat</div>
          </div>
        </div>

        <div className="section-heading">
          <div><span className="eyebrow">RINGKASAN</span><h2>Aktivitas bisnis</h2></div>
          <span className="date-label">Panel distributor</span>
        </div>

        <div className="stats-grid">
          <div className="stat-card"><div className="stat-icon purple">♙</div><span>Total Agen</span><strong>0</strong><small>Belum ada agen terdaftar</small></div>
          <div className="stat-card"><div className="stat-icon blue">▤</div><span>Transaksi Hari Ini</span><strong>0</strong><small>Menunggu transaksi pertama</small></div>
          <div className="stat-card"><div className="stat-icon green">↗</div><span>Omzet Hari Ini</span><strong>Rp0</strong><small>Belum ada penjualan</small></div>
          <div className="stat-card"><div className="stat-icon orange">◈</div><span>Estimasi Keuntungan</span><strong>Rp0</strong><small>Margin distributor</small></div>
        </div>

        <section id="produk" className="catalog-section">
          <div className="section-heading catalog-heading">
            <div><span className="eyebrow">PRODUK DIGITAL</span><h2>Katalog produk</h2><p>Pilih produk untuk melihat detail harga agen.</p></div>
            <span className="catalog-count">{products.length} produk demo</span>
          </div>

          <div className="catalog-tools">
            <div className="search-box"><span>⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari pulsa, paket data, voucher..." /></div>
            <div className="category-list">
              {categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={category === item ? "category active-category" : "category"}>{item}</button>)}
            </div>
          </div>

          <div className="product-grid">
            {filtered.map((product) => (
              <article className="product-card" key={product.id}>
                <div className={`product-icon ${product.color}`}>{product.icon}</div>
                <span className="product-category">{product.category}</span>
                <h3>{product.name}</h3>
                <p className="product-nominal">{product.nominal}</p>
                <div className="product-footer"><div><small>Harga agen</small><strong>{money(product.price)}</strong></div><button onClick={() => { setSelected(product); setPhone(""); setNotice(""); }}>Beli <span>→</span></button></div>
              </article>
            ))}
            {filtered.length === 0 && <div className="empty-state">Produk tidak ditemukan. Coba kata kunci lain.</div>}
          </div>
          <p className="demo-note">Harga di atas hanya contoh untuk prototipe. Harga dan stok aktual akan berasal dari supplier setelah integrasi API.</p>
        </section>

        <section id="transaksi" className="bottom-panel">
          <div><span className="eyebrow">LANGKAH BERIKUTNYA</span><h2>Siap membangun jaringan agen?</h2><p>Daftarkan agen, atur harga jual, dan kelola transaksi dari satu dashboard.</p></div>
          <a href="/register">Buka pendaftaran agen →</a>
        </section>
        <footer>© 2026 PulsaGratis Digital Distributor. Semua hak dilindungi.</footer>
      </section>

      {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}>
        <div className="order-modal" onClick={(e) => e.stopPropagation()}>
          <button className="close-modal" onClick={() => setSelected(null)}>×</button>
          <span className="eyebrow">KONFIRMASI PRODUK</span>
          <div className="modal-product"><span>{selected.icon}</span><div><b>{selected.name}</b><small>{selected.nominal}</small></div></div>
          <label>Nomor tujuan</label>
          <input className="phone-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Masukkan nomor HP / ID pelanggan" />
          <div className="total-line"><span>Total pembayaran</span><strong>{money(selected.price)}</strong></div>
          <div className="payment-info"><b>▦ Pembayaran QRIS</b><span>QRIS dinamis akan dibuat setelah payment gateway terhubung.</span></div>
          <button className="pay-button" onClick={orderProduct}>Lanjutkan pesanan →</button>
          {notice && <p className="notice">{notice}</p>}
          <small className="modal-disclaimer">Mode prototipe: belum memproses pembayaran atau mengirim produk sungguhan.</small>
        </div>
      </div>}
    </main>
  );
}
