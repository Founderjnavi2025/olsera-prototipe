"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: string;
  name: string;
  category: string;
  operator: string | null;
  nominal: string;
  selling_price: number;
};

const categories = ["Semua", "pulsa", "data", "pln", "game"];

const categoryLabel: Record<string, string> = {
  Semua: "Semua",
  pulsa: "Pulsa",
  data: "Paket Data",
  pln: "Token PLN",
  game: "Voucher Game",
};

const money = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export default function Home() {
  const supabase = createClient();
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState("Semua");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,category,operator,nominal,selling_price")
        .eq("is_active", true)
        .order("category")
        .order("selling_price");

      if (!active) return;

      if (error) {
        setError("Katalog belum dapat dimuat. Silakan coba lagi.");
      } else {
        setProducts((data ?? []) as Product[]);
      }

      setLoading(false);
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, [supabase]);

  const filtered = useMemo(() => {
    return products.filter((product) => {
      const categoryMatch =
        category === "Semua" || product.category === category;

      const searchMatch =
        `${product.name} ${product.operator ?? ""} ${product.nominal}`
          .toLowerCase()
          .includes(search.toLowerCase());

      return categoryMatch && searchMatch;
    });
  }, [products, category, search]);

  return (
    <main className="pulsagratis">
      <header className="public-header">
        <Link href="/" className="brand">
          <span className="brand-icon">P</span>
          <span>PULSAGRATIS<small>DIGITAL DISTRIBUTOR</small></span>
        </Link>

        <nav>
          <a href="#produk">Produk</a>
          <a href="#cara-kerja">Cara Kerja</a>
          <Link href="/login">Masuk</Link>
          <Link href="/register" className="header-register">Daftar Agen</Link>
        </nav>
      </header>

      <section className="public-hero">
        <div className="hero-copy">
          <span className="eyebrow">DISTRIBUTOR PRODUK DIGITAL</span>
          <h1>Satu tempat untuk semua kebutuhan digital.</h1>
          <p>
            Pulsa, paket data, token listrik, dan voucher game.
            Bangun bisnis digital bersama PulsaGratis.
          </p>
          <div className="hero-actions">
            <Link href="/register" className="primary-link">Daftar jadi agen →</Link>
            <a href="#produk" className="secondary-link">Lihat produk</a>
          </div>
          <div className="hero-points">
            <span>✓ Daftar online</span>
            <span>✓ Pembayaran per pesanan</span>
            <span>✓ Tanpa deposit awal*</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-circle">
            <span>⚡</span>
            <strong>PULSAGRATIS</strong>
            <small>YOUR DIGITAL PARTNER</small>
          </div>
          <div className="floating-box floating-one">📱 Pulsa & Data</div>
          <div className="floating-box floating-two">⚡ Token PLN</div>
          <div className="floating-box floating-three">🎮 Voucher Game</div>
        </div>
      </section>

      <section className="benefit-strip" id="cara-kerja">
        <div><strong>01</strong><span>Daftar akun agen</span></div>
        <div><strong>02</strong><span>Pilih produk digital</span></div>
        <div><strong>03</strong><span>Bayar per pesanan</span></div>
        <div><strong>04</strong><span>Produk diproses supplier</span></div>
      </section>

      <section className="catalog-section" id="produk">
        <div className="section-heading">
          <div>
            <span className="eyebrow">KATALOG PRODUK</span>
            <h2>Produk digital pilihan</h2>
            <p>Temukan produk yang dibutuhkan pelangganmu.</p>
          </div>
          <span className="catalog-count">{products.length} produk</span>
        </div>

        <div className="catalog-tools">
          <input
            className="search-box"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari pulsa, operator, voucher..."
          />
          <div className="category-list">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={category === item ? "category active-category" : "category"}
              >
                {categoryLabel[item]}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p>Memuat katalog produk...</p>
        ) : error ? (
          <p>{error}</p>
        ) : (
          <div className="product-grid">
            {filtered.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-icon">
                  {product.category === "pulsa" ? "📱" :
                   product.category === "data" ? "🌐" :
                   product.category === "pln" ? "⚡" : "🎮"}
                </div>
                <span className="product-category">
                  {categoryLabel[product.category] ?? product.category}
                </span>
                <h3>{product.name}</h3>
                <p className="product-nominal">
                  {product.operator ? `${product.operator} · ` : ""}
                  {product.nominal}
                </p>
                <div className="product-footer">
                  <div>
                    <small>Harga</small>
                    <strong>{money(product.selling_price)}</strong>
                  </div>
                  <Link href="/login?next=/dashboard">Pilih →</Link>
                </div>
              </article>
            ))}
            {filtered.length === 0 && (
              <p>Produk tidak ditemukan.</p>
            )}
          </div>
        )}

        <p className="demo-note">
          Harga katalog saat ini masih harga contoh. Transaksi QRIS dan
          pengiriman produk otomatis belum diaktifkan.
        </p>
      </section>

      <section className="join-banner">
        <div>
          <span className="eyebrow">MITRA PULSAGRATIS</span>
          <h2>Mulai bangun bisnis produk digitalmu.</h2>
          <p>Daftar sebagai agen dan bersiap berjualan secara online.</p>
        </div>
        <Link href="/register">Gabung jadi agen →</Link>
      </section>

      <footer className="public-footer">
        <Link href="/" className="brand">
          <span className="brand-icon">P</span>
          <span>PULSAGRATIS<small>DIGITAL DISTRIBUTOR</small></span>
        </Link>
        <span>© 2026 PulsaGratis. Semua hak dilindungi.</span>
      </footer>
    </main>
  );
}
