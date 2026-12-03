"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  full_name: string;
  username: string;
  university: string;
  whatsapp: string;
};

export default function ProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile>({
    full_name: "",
    username: "",
    university: "",
    whatsapp: "",
  });

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient();

      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      setEmail(user.email ?? "");

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, username, university, whatsapp")
        .eq("id", user.id)
        .single();

      if (error) {
        setError("Profil belum dapat dimuat: " + error.message);
      } else {
        setProfile({
          full_name: data.full_name ?? "",
          username: data.username ?? "",
          university: data.university ?? "",
          whatsapp: data.whatsapp ?? "",
        });
      }

      setLoading(false);
    }

    loadProfile();
  }, [router]);

  function updateField(field: keyof Profile, value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) throw new Error("Sesi login tidak ditemukan.");

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: profile.full_name.trim(),
          username: profile.username.trim().toLowerCase(),
          university: profile.university.trim(),
          whatsapp: profile.whatsapp.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) throw error;

      setMessage("Profil berhasil diperbarui.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan profil."
      );
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return <main className="auth-page">Memuat profil...</main>;
  }

  const initials = profile.full_name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase() || "O";

  return (
    <main className="auth-page">
      <section className="auth-card profile-card">
        <Link href="/" className="auth-brand">
          <span className="auth-brand-icon">O</span>
          <span>pulsagratis</span>
        </Link>

        <div className="profile-hero">
          <div className="profile-avatar-large">{initials}</div>
          <div>
            <h1>{profile.full_name || "Mahasiswa PulsaGratis"}</h1>
            <p>{email}</p>
          </div>
        </div>

        <div className="auth-heading">
          <p className="auth-eyebrow">ACCOUNT SETTINGS</p>
          <h2>Profil Saya</h2>
          <p>Kelola informasi akun dan identitas akademik kamu.</p>
        </div>

        <form className="auth-form" onSubmit={saveProfile}>
          <label>
            Nama Lengkap
            <input
              required
              value={profile.full_name}
              onChange={(e) => updateField("full_name", e.target.value)}
              placeholder="Nama lengkap"
            />
          </label>

          <label>
            Username
            <input
              required
              value={profile.username}
              onChange={(e) => updateField("username", e.target.value)}
              placeholder="Username"
            />
          </label>

          <label>
            Email
            <input value={email} disabled />
          </label>

          <label>
            Universitas
            <input
              value={profile.university}
              onChange={(e) => updateField("university", e.target.value)}
              placeholder="Nama universitas"
            />
          </label>

          <label>
            No. WhatsApp
            <input
              type="tel"
              value={profile.whatsapp}
              onChange={(e) => updateField("whatsapp", e.target.value)}
              placeholder="08xxxxxxxxxx"
            />
          </label>

          {error && <div className="auth-message auth-error">{error}</div>}
          {message && <div className="auth-message auth-success">{message}</div>}

          <button className="auth-submit" disabled={saving}>
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </form>

        <button className="profile-logout" onClick={logout}>
          Keluar dari akun
        </button>

        <div className="auth-footer">
          <Link href="/">← Kembali ke Dashboard</Link>
        </div>
      </section>
    </main>
  );
}
