"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { createEmptyCard, fsrs, Rating, State } from "ts-fsrs";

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
  description: string | null;
  flashcards: Flashcard[];
};

type CardState = {
  flashcard_id: string;
  due_at: string;
  stability: number | null;
  difficulty: number | null;
  elapsed_days: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  state: "new" | "learning" | "review" | "relearning";
  last_reviewed_at: string | null;
  learning_steps: number;
};

const ratingNames = ["Again", "Hard", "Good", "Easy"] as const;
type RatingName = (typeof ratingNames)[number];

const ratingMap: Record<RatingName, Exclude<Rating, 0>> = {
  Again: Rating.Again,
  Hard: Rating.Hard,
  Good: Rating.Good,
  Easy: Rating.Easy,
};

const stateMap: Record<number, CardState["state"]> = {
  [State.New]: "new",
  [State.Learning]: "learning",
  [State.Review]: "review",
  [State.Relearning]: "relearning",
};

function jakartaStart() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}T00:00:00+07:00`;
}

function dueNow(card: Flashcard, states: Map<string, CardState>) {
  const state = states.get(card.id);
  return !state || new Date(state.due_at).getTime() <= Date.now();
}

export default function FlashcardsPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [category, setCategory] = useState("All subjects");
  const [selectedDeck, setSelectedDeck] = useState<string | null>(null);
  const [sessionCards, setSessionCards] = useState<Flashcard[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [decks, setDecks] = useState<Deck[]>([]);
  const [cardStates, setCardStates] = useState<CardState[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [bookmarkSaving, setBookmarkSaving] = useState(false);
  const [reviewedToday, setReviewedToday] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadLibrary() {
      setLoading(true);
      setError("");

      const { data: auth } = await supabase.auth.getUser();

      if (!auth.user) {
        router.replace("/login?next=/flashcards");
        return;
      }

      const [deckResult, stateResult, reviewResult, bookmarkResult] = await Promise.all([
        supabase
          .from("decks")
          .select("id,title,category,description,flashcards(id,question,answer,explanation,position)")
          .eq("status", "published")
          .eq("visibility", "public"),

        supabase
          .from("user_card_states")
          .select("flashcard_id,due_at,stability,difficulty,elapsed_days,scheduled_days,reps,lapses,state,last_reviewed_at,learning_steps")
          .eq("user_id", auth.user.id),

        supabase
          .from("reviews")
          .select("id")
          .eq("user_id", auth.user.id)
          .gte("reviewed_at", jakartaStart()),
      supabase
        .from("bookmarks")
        .select("flashcard_id")
        .eq("user_id", auth.user.id),
      ]);

      if (!active) return;

      const failure = deckResult.error || stateResult.error || reviewResult.error || bookmarkResult.error;

      if (failure) {
        setError(failure.message);
      } else {
        const loaded = ((deckResult.data ?? []) as unknown as Deck[]).map((deck) => ({
          ...deck,
          flashcards: [...(deck.flashcards ?? [])].sort(
            (a, b) => a.position - b.position
          ),
        }));

        setDecks(loaded);
        setCardStates((stateResult.data ?? []) as CardState[]);
        setReviewedToday(reviewResult.data?.length ?? 0);
      setBookmarkedIds((bookmarkResult.data ?? []).map((item) => item.flashcard_id));
      }

      setLoading(false);
    }

    loadLibrary();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  const statesByCard = useMemo(
    () => new Map(cardStates.map((item) => [item.flashcard_id, item])),
    [cardStates]
  );

  const allCards = useMemo(
    () => decks.flatMap((deck) => deck.flashcards),
    [decks]
  );

  const categories = useMemo(
    () => [
      "All subjects",
      ...Array.from(
        new Set(decks.map((deck) => deck.category).filter(Boolean) as string[])
      ).sort(),
    ],
    [decks]
  );

  const filteredDecks = useMemo(
    () => category === "All subjects"
      ? decks
      : decks.filter((deck) => deck.category === category),
    [category, decks]
  );

  const dueTotal = allCards.filter((card) => dueNow(card, statesByCard)).length;
  const activeDeck = decks.find((deck) => deck.id === selectedDeck);
  const question = sessionCards[0] ?? null;

  async function toggleBookmark(cardId: string) {
    if (bookmarkSaving) return;
    setBookmarkSaving(true);
    setError("");

    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setError("Session expired. Please sign in again.");
      setBookmarkSaving(false);
      return;
    }

    const alreadySaved = bookmarkedIds.includes(cardId);

    if (alreadySaved) {
      const { error: deleteError } = await supabase
        .from("bookmarks")
        .delete()
        .eq("user_id", auth.user.id)
        .eq("flashcard_id", cardId);

      if (deleteError) {
        setError(deleteError.message);
      } else {
        setBookmarkedIds((current) => current.filter((id) => id !== cardId));
      }
    } else {
      const { error: insertError } = await supabase
        .from("bookmarks")
        .insert({ user_id: auth.user.id, flashcard_id: cardId });

      if (insertError) {
        setError(insertError.message);
      } else {
        setBookmarkedIds((current) => [...current, cardId]);
      }
    }

    setBookmarkSaving(false);
  }

  function startDeck(id: string) {
    const deck = decks.find((item) => item.id === id);
    if (!deck) return;

    setSelectedDeck(id);
    setSessionCards(
      deck.flashcards.filter((card) => dueNow(card, statesByCard))
    );
    setReviewed(0);
    setRatings({});
    setRevealed(false);
    setError("");
  }

  async function rate(value: RatingName) {
    if (!question || saving) return;

    setSaving(true);
    setError("");

    const { data: auth } = await supabase.auth.getUser();

    if (!auth.user) {
      setError("Session expired. Please sign in again.");
      setSaving(false);
      return;
    }

    const now = new Date();
    const previous = statesByCard.get(question.id);

    const card = previous
      ? {
          due: new Date(previous.due_at),
          stability: previous.stability ?? 0,
          difficulty: previous.difficulty ?? 0,
          scheduled_days: previous.scheduled_days ?? 0,
          learning_steps: previous.learning_steps ?? 0,
          reps: previous.reps ?? 0,
          lapses: previous.lapses ?? 0,
          state: previous.state === "new" ? State.New
            : previous.state === "learning" ? State.Learning
            : previous.state === "review" ? State.Review
            : State.Relearning,
          last_review: previous.last_reviewed_at
            ? new Date(previous.last_reviewed_at)
            : undefined,
        }
      : createEmptyCard(now);

    const elapsedDays = previous?.last_reviewed_at
      ? Math.max(
          0,
          Math.floor(
            (now.getTime() - new Date(previous.last_reviewed_at).getTime()) /
            86400000
          )
        )
      : 0;

    const result = fsrs().next(card, now, ratingMap[value]);
    const next = result.card;
    const nextState = stateMap[next.state];

    const { error: reviewError } = await supabase.from("reviews").insert({
      user_id: auth.user.id,
      flashcard_id: question.id,
      rating: ratingMap[value],
      reviewed_at: now.toISOString(),
      elapsed_days: elapsedDays,
      scheduled_days: next.scheduled_days,
      state: nextState,
    });

    if (reviewError) {
      setError(reviewError.message);
      setSaving(false);
      return;
    }

    const nextRow = {
      user_id: auth.user.id,
      flashcard_id: question.id,
      due_at: next.due.toISOString(),
      stability: next.stability,
      difficulty: next.difficulty,
      elapsed_days: elapsedDays,
      scheduled_days: next.scheduled_days,
      reps: next.reps,
      lapses: next.lapses,
      state: nextState,
      last_reviewed_at: now.toISOString(),
      learning_steps: next.learning_steps,
      updated_at: now.toISOString(),
    };

    const { error: stateError } = await supabase
      .from("user_card_states")
      .upsert(nextRow, { onConflict: "user_id,flashcard_id" });

    if (stateError) {
      setError(
        `Review tersimpan, tetapi jadwal belum berhasil diperbarui: ${stateError.message}`
      );
      setSaving(false);
      return;
    }

    setCardStates((current) => [
      ...current.filter((item) => item.flashcard_id !== question.id),
      { ...nextRow, state: nextState } as CardState,
    ]);

    setReviewed((current) => current + 1);
    setReviewedToday((current) => current + 1);
    setRatings((current) => ({
      ...current,
      [value]: (current[value] || 0) + 1,
    }));
    setSessionCards((current) => current.slice(1));
    setRevealed(false);
    setSaving(false);
  }

  function skipCard() {
    setSessionCards((current) =>
      current.length > 1 ? [...current.slice(1), current[0]] : current
    );
    setRevealed(false);
  }

  function mastery(deck: Deck) {
    if (!deck.flashcards.length) return 0;

    const mastered = deck.flashcards.filter(
      (card) => statesByCard.get(card.id)?.state === "review"
    ).length;

    return Math.round((mastered / deck.flashcards.length) * 100);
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
          <button className="nav-item active">
            <span className="nav-icon">▤</span>My Flashcards
          </button>
          <button className="nav-item" onClick={() => router.push("/practice")}>
            <span className="nav-icon">◎</span>Practice
          </button>
          <button className="nav-item" onClick={() => router.push("/progress")}>
            <span className="nav-icon">↗</span>Progress
          </button>
          <button className="nav-item" onClick={() => router.push("/bookmarks")}>
            <span className="nav-icon">☆</span>Bookmarks
          </button>
        </nav>

        <div className="side-label tools-label">YOUR ACCOUNT</div>
        <button className="nav-item" onClick={() => router.push("/account")}>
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
            Learning Space <span>/</span> My Flashcards
          </div>
          <div className="topbar-right">
            <div className="streak"><span>♨</span> {reviewedToday} reviewed today</div>
            <div className="avatar small">O</div>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome">
            <div>
              <div className="eyebrow">YOUR KNOWLEDGE LIBRARY</div>
              <h1>My Flashcards</h1>
              <p>Build knowledge through consistent, science-backed review.</p>
            </div>
          </section>

          <section className="flashcard-overview">
            <article className="flashcard-stat">
              <span>Total cards</span>
              <strong>{allCards.length}</strong>
              <small>Across {decks.length} published decks</small>
            </article>
            <article className="flashcard-stat">
              <span>Due now</span>
              <strong>{dueTotal}</strong>
              <small>New cards and scheduled reviews</small>
            </article>
            <article className="flashcard-stat">
              <span>Reviewed today</span>
              <strong>{reviewedToday}</strong>
              <small>Saved review records</small>
            </article>
          </section>

          {error && <p className="prototype-note" role="alert">{error}</p>}

          {selectedDeck === null ? (
            <>
              <div className="flashcard-library-heading">
                <div>
                  <div className="eyebrow">STUDY MATERIALS</div>
                  <h2>Explore your decks</h2>
                </div>
                <span className="deck-total">{filteredDecks.length} decks</span>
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
                <p className="prototype-note">Loading your published flashcard decks…</p>
              ) : filteredDecks.length === 0 ? (
                <section className="section-card">
                  <h3>No published decks yet</h3>
                  <p>Published learning materials will appear here when available.</p>
                </section>
              ) : (
                <div className="deck-grid">
                  {filteredDecks.map((deck) => {
                    const due = deck.flashcards.filter(
                      (card) => dueNow(card, statesByCard)
                    ).length;
                    const progress = mastery(deck);

                    return (
                      <article className="deck-card" key={deck.id}>
                        <div className="deck-card-top">
                          <span className="deck-category">{deck.category || "General"}</span>
                          <span className="deck-symbol">▤</span>
                        </div>
                        <h3>{deck.title}</h3>
                        <p>{deck.description || "Study and review this learning deck."}</p>
                        <div className="deck-meta">
                          <span>{deck.flashcards.length} cards</span>
                          <span>{due} due</span>
                        </div>
                        <div className="deck-progress">
                          <div style={{ width: `${progress}%` }} />
                        </div>
                        <div className="deck-bottom">
                          <span>{progress}% mastery</span>
                          <button onClick={() => startDeck(deck.id)}>Study deck →</button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <section className="section-card study-session">
              <div className="study-session-heading">
                <div>
                  <button className="back-link" onClick={() => setSelectedDeck(null)}>
                    ← Back to decks
                  </button>
                  <div className="eyebrow">ACTIVE STUDY SESSION</div>
                  <h2>{activeDeck?.title}</h2>
                </div>
                <span className="queue-count">
                  {reviewed} reviewed · {sessionCards.length} remaining
                </span>
              </div>

              <div className="session-progress">
                <div
                  style={{
                    width: `${Math.min(
                      (reviewed / Math.max(reviewed + sessionCards.length, 1)) * 100,
                      100
                    )}%`,
                  }}
                />
              </div>

              {question ? (
                <>
                  <div className="flashcard session-card">
                    <div className="flashcard-top">
                      <span className="card-category">
                        {activeDeck?.category || "GENERAL"}
                      </span>
                      <div className="flashcard-actions">
                      <span className="card-counter">Card {reviewed + 1}</span>
                      <button
                        type="button"
                        className={bookmarkedIds.includes(question.id) ? "bookmark-toggle saved" : "bookmark-toggle"}
                        onClick={() => toggleBookmark(question.id)}
                        disabled={bookmarkSaving}
                        aria-label={bookmarkedIds.includes(question.id) ? "Remove bookmark" : "Save bookmark"}
                        title={bookmarkedIds.includes(question.id) ? "Remove bookmark" : "Save bookmark"}
                      >
                        {bookmarkedIds.includes(question.id) ? "★ Saved" : "☆ Save"}
                      </button>
                    </div>
                    </div>
                    <div className="card-content">
                      <span className="question-label">
                        {revealed ? "ANSWER" : "QUESTION"}
                      </span>
                      <h3>{revealed ? question.answer : question.question}</h3>
                      {revealed && question.explanation && <p>{question.explanation}</p>}
                    </div>
                    <div className="flashcard-bottom">
                      {!revealed ? (
                        <button className="reveal-button" onClick={() => setRevealed(true)}>
                          Reveal answer <span>→</span>
                        </button>
                      ) : (
                        <div className="rating-actions">
                          {ratingNames.map((item) => (
                            <button
                              key={item}
                              className={`rating-${item.toLowerCase()}`}
                              disabled={saving}
                              onClick={() => rate(item)}
                            >
                              {saving ? "Saving…" : item}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="session-note">
                    <span>Rate how well you recalled the answer.</span>
                    <button onClick={skipCard} disabled={saving}>Skip card →</button>
                  </div>
                </>
              ) : (
                <section className="section-card">
                  <h3>Deck review complete</h3>
                  <p>There are no new or due cards remaining in this deck right now.</p>
                  <button className="reveal-button" onClick={() => setSelectedDeck(null)}>
                    Back to decks →
                  </button>
                </section>
              )}

              <div className="rating-summary">
                {ratingNames.map((item) => (
                  <div key={item}>
                    <span>{item}</span>
                    <strong>{ratings[item] || 0}</strong>
                  </div>
                ))}
              </div>

              <p className="prototype-note">
                Reviews are saved to your account and scheduled with FSRS.
              </p>
            </section>
          )}
        </div>
      </section>
    </main>
  );
}
