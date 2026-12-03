"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Flashcard = {
  id: string;
  question: string;
  answer: string;
  explanation: string | null;
  position: number;
};

type Deck = {
  id: string;
  title: string;
  category: string | null;
  flashcards: Flashcard[];
};

type SavedCard = Flashcard & {
  deckId: string;
  deckTitle: string;
  category: string;
};

export default function BookmarksPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [cards, setCards] = useState<SavedCard[]>([]);
  const [category, setCategory] = useState("All subjects");
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadBookmarks() {
      const { data: auth } = await supabase.auth.getUser();

      if (!auth.user) {
        router.replace("/login?next=/bookmarks");
        return;
      }

      const [bookmarkResult, deckResult] = await Promise.all([
        supabase
          .from("bookmarks")
          .select("flashcard_id")
          .eq("user_id", auth.user.id),
        supabase
          .from("decks")
          .select("id,title,category,flashcards(id,question,answer,explanation,position)")
          .eq("status", "published")
          .eq("visibility", "public"),
      ]);

      if (!active) return;

      if (bookmarkResult.error || deckResult.error) {
        setError(bookmarkResult.error?.message || deckResult.error?.message || "Unable to load bookmarks.");
        setLoading(false);
        return;
      }

      const savedIds = new Set(
        (bookmarkResult.data ?? []).map((item) => item.flashcard_id)
      );

      const savedCards = ((deckResult.data ?? []) as unknown as Deck[])
        .flatMap((deck) =>
          (deck.flashcards ?? [])
            .filter((card) => savedIds.has(card.id))
            .map((card) => ({
              ...card,
              deckId: deck.id,
              deckTitle: deck.title,
              category: deck.category || "General",
            }))
        );

      savedCards.sort((a, b) => a.deckTitle.localeCompare(b.deckTitle));
      setCards(savedCards);
      setLoading(false);
    }

    loadBookmarks();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  const categories = useMemo(
    () => ["All subjects", ...Array.from(new Set(cards.map((card) => card.category))).sort()],
    [cards]
  );

  const filteredCards = useMemo(
    () => category === "All subjects"
      ? cards
      : cards.filter((card) => card.category === category),
    [cards, category]
  );

  async function removeBookmark(cardId: string) {
    if (removing) return;
    setRemoving(cardId);
    setError("");

    const { data: auth } = await supabase.auth.getUser();

    if (!auth.user) {
      setError("Session expired. Please sign in again.");
      setRemoving(null);
      return;
    }

    const { error: deleteError } = await supabase
      .from("bookmarks")
      .delete()
      .eq("user_id", auth.user.id)
      .eq("flashcard_id", cardId);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setCards((current) => current.filter((card) => card.id !== cardId));
    }

    setRemoving(null);
  }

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
          <button className="nav-item" onClick={() => router.push("/progress")}>
            <span className="nav-icon">↗</span>Progress
          </button>
          <button className="nav-item active">
            <span className="nav-icon">★</span>Bookmarks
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
          <div className="breadcrumb">
            Learning Space <span>/</span> Bookmarks
          </div>
          <div className="topbar-right">
            <div className="streak">★ Your saved cards</div>
            <div className="avatar small">O</div>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome">
            <div>
              <div className="eyebrow">YOUR PERSONAL COLLECTION</div>
              <h1>Bookmarks</h1>
              <p>Keep important concepts close and revisit them anytime.</p>
            </div>
          </section>

          <section className="flashcard-overview">
            <article className="flashcard-stat">
              <span>Saved cards</span>
              <strong>{cards.length}</strong>
              <small>Your personal study collection</small>
            </article>
            <article className="flashcard-stat">
              <span>Subjects</span>
              <strong>{new Set(cards.map((card) => card.category)).size}</strong>
              <small>Across your saved materials</small>
            </article>
            <article className="flashcard-stat">
              <span>Decks</span>
              <strong>{new Set(cards.map((card) => card.deckId)).size}</strong>
              <small>Published learning decks</small>
            </article>
          </section>

          {error && <p className="prototype-note" role="alert">{error}</p>}

          <div className="flashcard-library-heading">
            <div>
              <div className="eyebrow">SAVED MATERIALS</div>
              <h2>Your collection</h2>
            </div>
            <span className="deck-total">{filteredCards.length} cards</span>
          </div>

          <div className="category-filters">
            {categories.map((item) => (
              <button
                key={item}
                className={category === item ? "category-filter selected" : "category-filter"}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="prototype-note">Loading your bookmarks…</p>
          ) : filteredCards.length === 0 ? (
            <section className="section-card bookmark-empty">
              <div className="bookmark-empty-icon">☆</div>
              <h3>{cards.length === 0 ? "No bookmarks yet" : "No cards in this subject"}</h3>
              <p>
                {cards.length === 0
                  ? "Save useful flashcards while studying and they will appear here."
                  : "Try another subject filter to find your saved cards."}
              </p>
              {cards.length === 0 && (
                <button className="reveal-button" onClick={() => router.push("/flashcards")}>
                  Explore flashcards →
                </button>
              )}
            </section>
          ) : (
            <div className="bookmark-grid">
              {filteredCards.map((card) => (
                <article className="bookmark-card" key={card.id}>
                  <div className="bookmark-card-top">
                    <span className="deck-category">{card.category}</span>
                    <button
                      className="bookmark-remove"
                      onClick={() => removeBookmark(card.id)}
                      disabled={removing === card.id}
                      aria-label="Remove bookmark"
                      title="Remove bookmark"
                    >
                      {removing === card.id ? "…" : "★"}
                    </button>
                  </div>
                  <span className="question-label">QUESTION</span>
                  <h3>{card.question}</h3>
                  <div className="bookmark-answer">
                    <span className="question-label">ANSWER</span>
                    <p>{card.answer}</p>
                    {card.explanation && <small>{card.explanation}</small>}
                  </div>
                  <div className="bookmark-card-footer">
                    <span>{card.deckTitle}</span>
                    <button onClick={() => router.push("/flashcards")}>
                      Open library →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
