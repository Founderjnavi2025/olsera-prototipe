"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Stats = {
  cardsStudied: number;
  totalReviews: number;
  reviewedToday: number;
  streak: number;
  personalBest: number;
  mastery: number;
  trackedCards: number;
  newCards: number;
  learningCards: number;
  reviewCards: number;
  relearningCards: number;
  weekly: { date: string; count: number }[];
};

const emptyStats: Stats = {
  cardsStudied: 0,
  totalReviews: 0,
  reviewedToday: 0,
  streak: 0,
  personalBest: 0,
  mastery: 0,
  trackedCards: 0,
  newCards: 0,
  learningCards: 0,
  reviewCards: 0,
  relearningCards: 0,
  weekly: [],
};

function dayLabel(date: string) {
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${date}T12:00:00+07:00`));
}

export default function ProgressPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [stats, setStats] = useState<Stats>(emptyStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProgress() {
      const { data: auth } = await supabase.auth.getUser();

      if (!auth.user) {
        router.replace("/login?next=/progress");
        return;
      }

      try {
        const response = await fetch("/api/dashboard/stats", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load learning progress.");
        }

        const data = await response.json();

        if (active) setStats({ ...emptyStats, ...data });
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Something went wrong.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProgress();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  const maxDaily = Math.max(1, ...stats.weekly.map((day) => day.count));

  const statusItems = [
    { label: "New", count: stats.newCards, color: "new" },
    { label: "Learning", count: stats.learningCards, color: "learning" },
    { label: "Review", count: stats.reviewCards, color: "review" },
    { label: "Relearning", count: stats.relearningCards, color: "relearning" },
  ];

  return (
    <main className="pulsagratis-shell">
      <aside className="sidebar">
        <a href="/" className="brand">
          <span className="brand-mark">O</span>
          <span>pulsagratis<span className="brand-dot">.</span></span>
        </a>

        <div className="side-label">LEARNING SPACE</div>
        <nav className="side-nav">
          <button className="nav-item" onClick={() => router.push("/")}>
            <span className="nav-icon">◫</span>Overview
          </button>
          <button className="nav-item" onClick={() => router.push("/flashcards")}>
            <span className="nav-icon">▤</span>My Flashcards
          </button>
          <button className="nav-item" onClick={() => router.push("/practice")}>
            <span className="nav-icon">◎</span>Practice
          </button>
          <button className="nav-item active">
            <span className="nav-icon">↗</span>Progress
          </button>
          <button className="nav-item" onClick={() => router.push("/bookmarks")}>
            <span className="nav-icon">☆</span>Bookmarks
          </button>
        </nav>

        <div className="side-label tools-label">YOUR ACCOUNT</div>
        <button className="nav-item" onClick={() => router.push("/profile")}>
          <span className="nav-icon">⚙</span>Account
        </button>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon">✦</div>
            <strong>Unlock your potential</strong>
            <p>Get more from your learning journey.</p>
            <button onClick={() => router.push("/premium")}>Explore Premium →</button>
          </div>
          <div className="profile">
            <div className="avatar">O</div>
            <div className="profile-info">
              <strong>PulsaGratis Student</strong>
              <span>Learning Space</span>
            </div>
            <span className="profile-menu">•••</span>
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Learning Space <span>/</span> Progress</div>
          <div className="topbar-right">
            <div className="streak"><span>♨</span> {stats.streak} day streak</div>
          </div>
        </header>

        <div className="progress-page-content">
          <section className="progress-page-heading">
            <div>
              <div className="eyebrow">YOUR LEARNING JOURNEY</div>
              <h1>Learning Progress</h1>
              <p>Track your consistency and flashcard learning activity.</p>
            </div>
          </section>

          {error && <div className="progress-error">{error}</div>}

          <section className="stats-grid progress-stats-grid">
            <article className="stat-card">
              <div className="stat-top"><span>Cards studied</span><span className="stat-icon blue">▤</span></div>
              <strong>{loading ? "—" : stats.cardsStudied.toLocaleString()}</strong>
              <small>Unique cards reviewed</small>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Total reviews</span><span className="stat-icon purple">↻</span></div>
              <strong>{loading ? "—" : stats.totalReviews.toLocaleString()}</strong>
              <small>{stats.reviewedToday} reviews today</small>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Current streak</span><span className="stat-icon orange">♨</span></div>
              <strong>{loading ? "—" : `${stats.streak} days`}</strong>
              <small>Personal best: {stats.personalBest} days</small>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Mastery level</span><span className="stat-icon green">✧</span></div>
              <strong>{loading ? "—" : `${stats.mastery}%`}</strong>
              <small>{stats.trackedCards} tracked cards</small>
            </article>
          </section>

          <section className="progress-detail-grid">
            <article className="section-card progress-activity">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">CONSISTENCY</div>
                  <h2>Last 7 days</h2>
                </div>
                <span className="queue-count">{stats.weekly.reduce((sum, day) => sum + day.count, 0)} reviews</span>
              </div>

              <div className="progress-week-chart">
                {stats.weekly.map((day) => (
                  <div className="progress-week-column" key={day.date}>
                    <strong>{day.count}</strong>
                    <div className="progress-week-track">
                      <div
                        className="progress-week-bar"
                        style={{ height: `${Math.max(day.count > 0 ? 7 : 0, (day.count / maxDaily) * 100)}%` }}
                      />
                    </div>
                    <span>{dayLabel(day.date)}</span>
                  </div>
                ))}
              </div>
            </article>

            <article className="section-card progress-status">
              <div className="eyebrow">FLASHCARD LIBRARY</div>
              <h2>Card status</h2>
              <p className="progress-status-total">{stats.trackedCards} <span>tracked cards</span></p>
              <div className="progress-status-list">
                {statusItems.map((item) => (
                  <div className="progress-status-item" key={item.label}>
                    <span className={`progress-status-dot ${item.color}`} />
                    <span>{item.label}</span>
                    <strong>{loading ? "—" : item.count}</strong>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="section-card progress-note">
            <div>
              <div className="eyebrow">KEEP GOING</div>
              <h2>Consistency builds long-term memory.</h2>
              <p>Your scheduled reviews are managed by the spaced-repetition system.</p>
            </div>
            <button onClick={() => router.push("/flashcards")}>Continue learning →</button>
          </section>

          <p className="progress-disclaimer">
            Study duration is not tracked yet. Practice accuracy is not included because Practice sessions are currently session-only.
          </p>
        </div>
      </section>
    </main>
  );
}
