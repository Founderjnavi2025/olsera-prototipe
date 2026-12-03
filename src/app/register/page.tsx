"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    fullName: "",
    username: "",
    email: "",
    university: "",
    whatsapp: "",
    password: "",
    confirmPassword: "",
  });

  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function updateField(field: string, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }

    if (!agreed) {
      setError("Kamu harus menyetujui syarat dan kebijakan privasi.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: authError } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            full_name: form.fullName.trim(),
            username: form.username.trim().toLowerCase(),
            university: form.university.trim(),
            whatsapp: form.whatsapp.trim(),
          },
        },
      });

      if (authError) throw authError;

      if (data.session) {
        router.push("/");
        router.refresh();
        return;
      }

      setSuccess(
        "Registrasi berhasil. Silakan periksa email untuk melakukan verifikasi sebelum masuk."
      );
      setForm((current) => ({
        ...current,
        password: "",
        confirmPassword: "",
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Registrasi gagal. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link href="/" className="auth-brand">
          <span className="auth-brand-icon">O</span>
          <span>pulsagratis</span>
        </Link>

        <div className="auth-heading">
          <p className="auth-eyebrow">AGEN PULSA & PRODUK DIGITAL</p>
          <h1>Buat akun PulsaGratis</h1>
          <p>Buat akun untuk mulai belajar dan persiapkan ujian kompetensi.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Nama Lengkap
            <input
              required
              autoComplete="name"
              placeholder="Nama lengkap kamu"
              value={form.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
            />
          </label>

          <label>
            Username
            <input
              required
              autoComplete="username"
              placeholder="contoh: bambang123"
              value={form.username}
              onChange={(e) => updateField("username", e.target.value)}
            />
          </label>

          <label>
            Email
            <input
              required
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
            />
          </label>

          <label>
            Universitas
            <input
              required
              placeholder="Nama universitas"
              value={form.university}
              onChange={(e) => updateField("university", e.target.value)}
            />
          </label>

          <label>
            No. WhatsApp
            <input
              required
              type="tel"
              autoComplete="tel"
              placeholder="08xxxxxxxxxx"
              value={form.whatsapp}
              onChange={(e) => updateField("whatsapp", e.target.value)}
            />
          </label>

          <label>
            Password
            <input
              required
              type="password"
              autoComplete="new-password"
              minLength={8}
              placeholder="Minimal 8 karakter"
              value={form.password}
              onChange={(e) => updateField("password", e.target.value)}
            />
          </label>

          <label>
            Ulangi Password
            <input
              required
              type="password"
              autoComplete="new-password"
              placeholder="Masukkan ulang password"
              value={form.confirmPassword}
              onChange={(e) => updateField("confirmPassword", e.target.value)}
            />
          </label>

          <label className="auth-consent">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
            />
            <span>
              Dengan mendaftar, kamu menyetujui{" "}
              <Link href="/terms">Syarat & Ketentuan</Link> dan{" "}
              <Link href="/privacy">Kebijakan Privasi</Link> PulsaGratis.
            </span>
          </label>

          {error && <div className="auth-message auth-error">{error}</div>}
          {success && (
            <div className="auth-message auth-success">{success}</div>
          )}

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? "Membuat akun..." : "Daftar"}
          </button>
        </form>

        <div className="auth-footer">
          Sudah punya akun? <Link href="/login">Masuk</Link>
        </div>

        <p className="auth-copyright">
          © 2026 PulsaGratis. All rights reserved.
        </p>
      </section>
    </main>
  );
}
