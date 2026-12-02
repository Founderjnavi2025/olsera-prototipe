"use client";

import { useEffect as useEffectProfile, useState as useStateProfile } from "react";
import { createClient as createProfileClient } from "@/lib/supabase/client";


import { useEffect, useState } from "react";

const cards = [
  {
    category: "CARDIOLOGY",
    question: "What is the primary pacemaker of the human heart?",
    answer: "The sinoatrial (SA) node. It generates electrical impulses that initiate each heartbeat.",
    tag: "Cardiovascular",
  },
  {
    category: "ANATOMY",
    question: "Which chamber of the heart pumps blood into the systemic circulation?",
    answer: "The left ventricle. It pumps oxygenated blood into the aorta and throughout the body.",
    tag: "Human Anatomy",
  },
  {
    category: "PHYSIOLOGY",
    question: "What is the normal resting heart rate for a healthy adult?",
    answer: "Typically 60–100 beats per minute.",
    tag: "Physiology",
  },
];

export default function Home() {
  const [profileName, setProfileName] = useStateProfile("Mahasiswa");
  const [profileInitials, setProfileInitials] = useStateProfile("M");
  const [profileUniversity, setProfileUniversity] = useStateProfile("");

  useEffectProfile(() => {
    let active = true;
    const supabase = createProfileClient();

    async function loadDashboardProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, university")
        .eq("id", user.id)
        .maybeSingle();

      const name =
        profile?.full_name ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "Mahasiswa";

      const initials = name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part: string) => part[0].toUpperCase())
        .join("") || "M";

      if (active) {
        setProfileName(name);
        setProfileInitials(initials);
        setProfileUniversity(profile?.university || "");
      }
    }

    loadDashboardProfile();

    return () => {
      active = false;
    };
  }, []);

  const [active, setActive] = useState("Overview");
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [dashboardStats, setDashboardStats] = useState({
    cardsStudied: 0,
    reviewedToday: 0,
    streak: 0,
    personalBest: 0,
    mastery: 0,
    dailyGoal: 30,
    weekly: [] as { date: string; count: number }[],
    studyTime: null as number | null,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadDashboardStats() {
      try {
        const response = await fetch("/api/dashboard/stats", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const data = await response.json();

        if (active) {
          setDashboardStats(data);
        }
      } catch (error) {
        console.error("Failed to load dashboard stats:", error);
      } finally {
        if (active) setStatsLoading(false);
      }
    }

    loadDashboardStats();

    return () => {
      active = false;
    };
  }, []);


  const card = cards[cardIndex];

  function nextCard() {
    setCardIndex((current) => (current + 1) % cards.length);
    setRevealed(false);
  }

  function rateCard() {
    setReviewed((value) => value + 1);
    nextCard();
  }

  const navigation = [
    { name: "Overview", icon: "◫" },
    { name: "My Flashcards", icon: "▤" },
    { name: "Practice", icon: "◎" },
    { name: "Progress", icon: "↗" },
    { name: "Bookmarks", icon: "☆" },
  ];

  return (
    <main className="oslera-shell">
      <aside className="sidebar">
        <a href="#" className="brand">
          <span className="brand-mark">O</span>
          <span>oslera<span className="brand-dot">.</span></span>
        </a>

        <div className="side-label">LEARNING SPACE</div>
        <nav className="side-nav">
          {navigation.map((item) => (
            <button
              key={item.name}
              onClick={() => item.name === "My Flashcards" ? window.location.assign("/flashcards") : item.name === "Progress" ? window.location.assign("/progress") : setActive(item.name)}
              className={`nav-item ${active === item.name ? "active" : ""}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="side-label tools-label">YOUR ACCOUNT</div>
        <button className="nav-item" onClick={() => setActive("Settings")}>
          <span className="nav-icon">⚙</span>
          Settings
        </button>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon">✦</div>
            <strong>Unlock your potential</strong>
            <p>Get more from your learning journey.</p>
            <button onClick={() => setActive("Premium")}>Explore Premium →</button>
          </div>
          <div className="profile">
            <a href="/profile" className="avatar" aria-label="Buka profil" title="Profil Saya">{profileInitials}</a>
            <div className="profile-info">
              <strong>{profileName}</strong>
              <span>{profileUniversity || "Medical Student"}</span>
            </div>
            <span className="profile-menu">•••</span>
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Learning Space <span>/</span> {active}</div>
          <div className="topbar-right">
            <div className="streak"><span>♨</span> {dashboardStats.streak} day streak</div>
            <button className="notification" aria-label="Notifications">♧</button>
            <a href="/profile" className="avatar small" aria-label="Buka profil" title="Profil Saya">{profileInitials}</a>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome">
            <div>
              <div className="eyebrow">WEDNESDAY, DECEMBER 2, 2026</div>
              <h1>Good morning, {profileName.split(/\s+/)[0]} <span>✦</span></h1>
              <p>Ready to make today a little smarter? Let’s keep learning.</p>
            </div>
            <div className="welcome-decoration">✳</div>
          </section>

          <section className="stats-grid">
            <article className="stat-card">
              <div className="stat-top"><span>Cards studied</span><span className="stat-icon blue">▤</span></div>
              <strong>{statsLoading ? "—" : dashboardStats.cardsStudied.toLocaleString("en-US")}</strong>
              <small>Total reviews recorded</small>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Study time</span><span className="stat-icon purple">◷</span></div>
              <strong>—</strong>
              <small>Study duration not tracked yet</small>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Current streak</span><span className="stat-icon orange">♨</span></div>
              <strong>{statsLoading ? "—" : `${dashboardStats.streak} days`}</strong>
              <small>Personal best: {dashboardStats.personalBest} days</small>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Mastery level</span><span className="stat-icon green">✧</span></div>
              <strong>{statsLoading ? "—" : `${dashboardStats.mastery}%`}</strong>
              <small>Based on tracked cards</small>
            </article>
          </section>

          <section className="learning-grid">
            <div className="section-card flashcard-section">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">DAILY PRACTICE</div>
                  <h2>Let’s review your knowledge</h2>
                </div>
                <span className="queue-count">{dashboardStats.reviewedToday} reviewed today</span>
              </div>

              <div className="flashcard">
                <div className="flashcard-top">
                  <span className="card-category">{card.category}</span>
                  <span className="card-counter">{cardIndex + 1} / {cards.length}</span>
                </div>
                <div className="card-content">
                  <span className="question-label">{revealed ? "ANSWER" : "QUESTION"}</span>
                  <h3>{revealed ? card.answer : card.question}</h3>
                  <span className="card-tag">{card.tag}</span>
                </div>
                <div className="flashcard-bottom">
                  {!revealed ? (
                    <button className="reveal-button" onClick={() => setRevealed(true)}>
                      Reveal answer <span>→</span>
                    </button>
                  ) : (
                    <div className="rating-actions">
                      <button onClick={rateCard} className="rating-again">Again</button>
                      <button onClick={rateCard} className="rating-good">Good</button>
                      <button onClick={rateCard} className="rating-easy">Easy</button>
                    </div>
                  )}
                </div>
              </div>
              <div className="practice-footer">
                <span>Take your time. Consistency is key.</span>
                <button onClick={nextCard}>Skip card →</button>
              </div>
            </div>

            <div className="right-column">
              <div className="section-card progress-card">
                <div className="section-heading">
                  <div><div className="eyebrow">YOUR JOURNEY</div><h2>Weekly progress</h2></div>
                  <button className="more-button" onClick={() => setActive("Progress")}>•••</button>
                </div>
                <div className="progress-summary">
                  <div><strong>{dashboardStats.weekly.reduce((sum, day) => sum + day.count, 0)}</strong><span>Cards reviewed this week</span></div>
                  <span>{statsLoading ? "Loading..." : "Last 7 days"}</span>
                </div>
                <div className="chart">
                  {dashboardStats.weekly.map((day, index) => {
                    const maxCount = Math.max(1, ...dashboardStats.weekly.map((item) => item.count));
                    const height = day.count === 0 ? 0 : Math.max(8, (day.count / maxCount) * 100);
                    const label = new Date(`${day.date}T12:00:00+07:00`)
                      .toLocaleDateString("en-US", { weekday: "short", timeZone: "Asia/Jakarta" })
                      .slice(0, 1);

                    return (
                      <div className="chart-column" key={day.date}>
                        <div className="chart-track">
                          <div
                            className={`chart-bar ${index === 6 ? "highlight" : ""}`}
                            style={{ height: `${height}%` }}
                            title={`${day.count} reviews`}
                          />
                        </div>
                        <span>{label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="section-card goals-card">
                <div className="section-heading">
                  <div><div className="eyebrow">STAY CONSISTENT</div><h2>Daily goal</h2></div>
                  <span className="goal-icon">✦</span>
                </div>
                <div className="goal-numbers"><strong>{dashboardStats.reviewedToday}</strong><span>/ {dashboardStats.dailyGoal} cards</span></div>
                <div className="goal-track"><div style={{ width: `${Math.min(100, (dashboardStats.reviewedToday / Math.max(1, dashboardStats.dailyGoal)) * 100)}%` }} /></div>
                <p>{dashboardStats.reviewedToday >= dashboardStats.dailyGoal ? "Daily goal completed. Great work!" : `${Math.max(0, dashboardStats.dailyGoal - dashboardStats.reviewedToday)} more cards to reach your daily goal.`}</p>
              </div>
            </div>
          </section>

          <footer className="dashboard-footer">
            <span>© 2026 Oslera. Learn smarter, every day.</span>
            <span>Made for curious minds <b>✦</b></span>
          </footer>
        </div>
      </section>
    </main>
  );
}
