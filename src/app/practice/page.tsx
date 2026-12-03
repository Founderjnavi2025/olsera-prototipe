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
  description: string | null;
  flashcards: Flashcard[];
};

type PracticeCard = Flashcard & {
  deckId: string;
  deckTitle: string;
  category: string | null;
};

export default function PracticePage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeck, setSelectedDeck] = useState("all");
  const [queue, setQueue] = useState<PracticeCard[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [known, setKnown] = useState(0);
  const [missed, setMissed] = useState(0);
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDecks() {
      const { data: auth } = await supabase.auth.getUser();

      if (!auth.user) {
        router.replace("/login?next=/practice");
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("decks")
        .select(
          "id,title,category,description,flashcards(id,question,answer,explanation,position)"
        )
        .eq("status", "published")
        .eq("visibility", "public");

      if (!active) return;

      if (fetchError) {
        setError(fetchError.message);
        setLoading(false);
        return;
      }

      const normalized = ((data || []) as unknown as Deck[])
        .map((deck) => ({
          ...deck,
          flashcards: [...(deck.flashcards || [])].sort(
            (a, b) => a.position - b.position
          ),
        }))
        .filter((deck) => deck.flashcards.length > 0);

      setDecks(normalized);
      setLoading(false);
    }

    loadDecks();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  const allCards = useMemo<PracticeCard[]>(
    () =>
      decks.flatMap((deck) =>
        deck.flashcards.map((card) => ({
          ...card,
          deckId: deck.id,
          deckTitle: deck.title,
          category: deck.category,
        }))
      ),
    [decks]
  );

  const selectedCards = useMemo(
    () =>
      selectedDeck === "all"
        ? allCards
        : allCards.filter((card) => card.deckId === selectedDeck),
    [allCards, selectedDeck]
  );

  const currentCard = queue[index];
  const completed = started && index >= queue.length;
  const totalAnswered = known + missed;
  const accuracy =
    totalAnswered > 0 ? Math.round((known / totalAnswered) * 100) : 0;

  function shuffleCards(cards: PracticeCard[]) {
    const shuffled = [...cards];

    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled;
  }

  function startPractice() {
    if (selectedCards.length === 0) return;

    setQueue(shuffleCards(selectedCards));
    setIndex(0);
    setKnown(0);
    setMissed(0);
    setRevealed(false);
    setStarted(true);
    setError("");
  }

  function answerCard(knewIt: boolean) {
    if (!currentCard || saving) return;

    setSaving(true);

    if (knewIt) {
      setKnown((value) => value + 1);
    } else {
      setMissed((value) => value + 1);
    }

    setIndex((value) => value + 1);
    setRevealed(false);
    setSaving(false);
  }

  function backToSetup() {
    setStarted(false);
    setQueue([]);
    setIndex(0);
    setRevealed(false);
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
          <button className="nav-item active">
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
        <button className="nav-item" onClick={() => router.push("/profile")}>
          <span className="nav-icon">⚙</span>Account
        </button>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon">✦</div>
            <strong>Unlock your potential</strong>
            <p>Get more from your learning journey.</p>
            <button onClick={() => router.push("/premium")}>
              Explore Premium →
            </button>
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
            Learning Space <span>/</span> Practice
          </div>
          <div className="topbar-right">
            <div className="streak">◎ Active recall practice</div>
            <div className="avatar small">O</div>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome">
            <div>
              <div className="eyebrow">TEST YOUR KNOWLEDGE</div>
              <h1>Practice Mode</h1>
              <p>
                Challenge your memory with active recall. Think first, then
                reveal the answer.
              </p>
            </div>
          </section>

          {error && (
            <p className="prototype-note" role="alert">{error}</p>
          )}

          {loading ? (
            <section className="section-card">
              <p>Loading your learning materials…</p>
            </section>
          ) : !started ? (
            <section className="section-card practice-setup">
              <div className="eyebrow">PRACTICE SESSION</div>
              <h2>Ready to test yourself?</h2>
              <p>
                Choose a subject or practice across all your published decks.
              </p>

              <div className="practice-deck-list">
                <button
                  className={
                    selectedDeck === "all"
                      ? "practice-deck-option selected"
                      : "practice-deck-option"
                  }
                  onClick={() => setSelectedDeck("all")}
                >
                  <span>
                    <strong>All subjects</strong>
                    <small>Practice from every available deck</small>
                  </span>
                  <span>{allCards.length} cards</span>
                </button>

                {decks.map((deck) => (
                  <button
                    key={deck.id}
                    className={
                      selectedDeck === deck.id
                        ? "practice-deck-option selected"
                        : "practice-deck-option"
                    }
                    onClick={() => setSelectedDeck(deck.id)}
                  >
                    <span>
                      <strong>{deck.title}</strong>
                      <small>{deck.category || "General"}</small>
                    </span>
                    <span>{deck.flashcards.length} cards</span>
                  </button>
                ))}
              </div>

              {selectedCards.length > 0 ? (
                <div className="practice-start-row">
                  <span>{selectedCards.length} questions available</span>
                  <button className="reveal-button" onClick={startPractice}>
                    Start practice →
                  </button>
                </div>
              ) : (
                <p className="prototype-note">
                  No published flashcards are available for practice yet.
                </p>
              )}
            </section>
          ) : completed ? (
            <section className="section-card practice-result">
              <div className="eyebrow">SESSION COMPLETED</div>
              <h2>Well done. Keep it up!</h2>
              <div className="practice-result-score">{accuracy}%</div>
              <p>Your self-assessed recall accuracy</p>

              <div className="practice-result-stats">
                <div>
                  <span>Total answered</span>
                  <strong>{totalAnswered}</strong>
                </div>
                <div>
                  <span>Knew it</span>
                  <strong>{known}</strong>
                </div>
                <div>
                  <span>Didn't know</span>
                  <strong>{missed}</strong>
                </div>
              </div>

              <p className="prototype-note">
                This is a session-only result. Practice answers do not change
                your FSRS review schedule.
              </p>

              <div className="practice-result-actions">
                <button className="back-link" onClick={backToSetup}>
                  Back to practice setup
                </button>
                <button className="reveal-button" onClick={startPractice}>
                  Practice again →
                </button>
              </div>
            </section>
          ) : currentCard ? (
            <section className="section-card practice-session">
              <div className="practice-session-heading">
                <div>
                  <div className="eyebrow">ACTIVE RECALL</div>
                  <h2>{currentCard.deckTitle}</h2>
                  <p>{currentCard.category || "General"}</p>
                </div>
                <span className="queue-count">
                  {index + 1} / {queue.length}
                </span>
              </div>

              <div className="session-progress">
                <div
                  style={{
                    width: `${(index / queue.length) * 100}%`,
                  }}
                />
              </div>

              <div className="practice-question-card">
                <div className="practice-question-label">
                  {revealed ? "ANSWER & EXPLANATION" : "QUESTION"}
                </div>
                <h3>{currentCard.question}</h3>

                {revealed && (
                  <div className="practice-answer">
                    <div className="eyebrow">CORRECT ANSWER</div>
                    <p>{currentCard.answer}</p>

                    {currentCard.explanation && (
                      <div className="practice-explanation">
                        <strong>Explanation</strong>
                        <p>{currentCard.explanation}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {!revealed ? (
                <div className="practice-controls">
                  <span>Take a moment to recall the answer.</span>
                  <button
                    className="reveal-button"
                    onClick={() => setRevealed(true)}
                  >
                    Reveal answer →
                  </button>
                </div>
              ) : (
                <div className="practice-grade">
                  <p>How well did you recall the answer?</p>
                  <div>
                    <button
                      className="practice-grade-missed"
                      disabled={saving}
                      onClick={() => answerCard(false)}
                    >
                      × Didn't know
                    </button>
                    <button
                      className="practice-grade-known"
                      disabled={saving}
                      onClick={() => answerCard(true)}
                    >
                      ✓ I knew it
                    </button>
                  </div>
                </div>
              )}

              <div className="practice-session-footer">
                <span>{index} completed</span>
                <span>{queue.length - index} remaining</span>
              </div>
            </section>
          ) : null}
        </div>
      </section>
    </main>
  );
}
