"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Subscription = {
  id: string;
  plan: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
};

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

export default function PremiumPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trialLoading, setTrialLoading] = useState(false);
  const [trialError, setTrialError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSubscription() {
      const { data: auth } = await supabase.auth.getUser();

      if (!auth.user) {
        router.replace("/login?next=/premium");
        return;
      }

      const { data, error: queryError } = await supabase
        .from("subscriptions")
        .select("id,plan,status,starts_at,ends_at,created_at")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!active) return;

      if (queryError) {
        setError(queryError.message);
      } else {
        setSubscription(data as Subscription | null);
      }

      setLoading(false);
    }

    loadSubscription();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  const now = Date.now();
  const isWithinPeriod =
    subscription?.starts_at &&
    new Date(subscription.starts_at).getTime() <= now &&
    (!subscription.ends_at || new Date(subscription.ends_at).getTime() > now);

  const isPremium =
    subscription?.plan?.toLowerCase() === "premium" &&
    subscription.status === "active" &&
    isWithinPeriod;

  const isTrial =
    subscription?.status === "trialing" &&
    isWithinPeriod;

  const isExpired =
    !!subscription?.ends_at &&
    new Date(subscription.ends_at).getTime() <= now;

  const planName = isPremium ? "Premium" : isTrial ? "Premium Trial" : "Free";

  async function startTrial() {
    setTrialLoading(true);
    setTrialError("");

    const { data, error: trialRpcError } = await supabase.rpc(
      "start_premium_trial"
    );

    if (trialRpcError) {
      setTrialError(trialRpcError.message);
    } else if (data) {
      setSubscription(data as Subscription);
    }

    setTrialLoading(false);
  }

  return (
    <main className="premium-page">
      <header className="premium-header">
        <a href="/" className="premium-brand">
          <span className="premium-brand-mark">O</span>
          pulsagratis<span>.</span>
        </a>
        <button className="premium-back" onClick={() => router.push("/")}>
          ← Back to Learning Space
        </button>
      </header>

      <div className="premium-content">
        <section className="premium-intro">
          <div className="eyebrow">YOUR LEARNING MEMBERSHIP</div>
          <h1>Make every study session count.</h1>
          <p>
            Explore digital products and grow your distributor business
            moving forward.
          </p>
        </section>

        <section className="premium-current">
          <div>
            <div className="premium-overline">CURRENT MEMBERSHIP</div>
            <h2>{loading ? "Checking membership..." : planName}</h2>
            <p>
              {loading
                ? "Loading your subscription details."
                : isPremium
                  ? "Your Premium membership is active."
                  : isTrial
                    ? "Your Premium trial is active."
                    : isExpired
                      ? "Your previous membership has expired. You are currently on Free."
                      : "You are currently using the Free membership."}
            </p>
          </div>
          <span className={`premium-status ${isPremium || isTrial ? "is-active" : ""}`}>
            {loading ? "Loading" : isPremium || isTrial ? "Active" : "Free"}
          </span>
          {!loading && (isPremium || isTrial) && (
            <div className="premium-dates">
              <div>
                <span>Started</span>
                <strong>{formatDate(subscription?.starts_at ?? null)}</strong>
              </div>
              <div>
                <span>Expires</span>
                <strong>{formatDate(subscription?.ends_at ?? null)}</strong>
              </div>
            </div>
          )}
          {error && <p className="premium-error">Could not load membership: {error}</p>}
        </section>

        <div className="premium-section-title">
          <div className="eyebrow">MEMBERSHIP OPTIONS</div>
          <h2>Choose how you learn</h2>
          <p>Compare the available membership levels.</p>
        </div>

        <section className="premium-plans">
          <article className="premium-plan">
            <div className="premium-plan-label">START LEARNING</div>
            <h3>Free</h3>
            <div className="premium-price">Free</div>
            <p className="premium-plan-description">
              The essential learning experience.
            </p>
            <ul>
              <li>Access to available public flashcards</li>
              <li>Spaced repetition learning</li>
              <li>Practice Mode</li>
              <li>Bookmarks and learning progress</li>
            </ul>
            <button
              className="premium-plan-button secondary"
              disabled={!loading && !isPremium && !isTrial}
              onClick={() => router.push("/")}
            >
              {!loading && !isPremium && !isTrial ? "Current Plan" : "Learning Space"}
            </button>
          </article>

          <article className="premium-plan premium-featured">
            <div className="premium-plan-label">EXPANDED LEARNING</div>
            <h3>Premium</h3>
            <div className="premium-price">Coming soon</div>
            <p className="premium-plan-description">
              An expanded experience for your learning journey.
            </p>
            <ul>
              <li>Everything in Free</li>
              <li>Premium learning access</li>
              <li>Additional learning benefits</li>
              <li>Membership period tracking</li>
            </ul>
            {!loading && !isPremium && !isTrial && (
              <>
                <button
                  className="premium-plan-button"
                  onClick={startTrial}
                  disabled={trialLoading}
                >
                  {trialLoading ? "Activating trial..." : "Start 7-Day Free Trial"}
                </button>
                {trialError && (
                  <div className="premium-error">{trialError}</div>
                )}
              </>
            )}

            {(isPremium || isTrial) && (
              <button className="premium-plan-button" disabled>
                {isTrial ? "Trial Active" : "Premium Active"}
              </button>
            )}

            <div className="premium-plan-note">
              {isTrial
                ? "Your Premium trial is active for 7 days."
                : "After your trial ends, your account returns to Free. No payment is required."}
            </div>
          </article>
        </section>

        <footer className="premium-footer">
          PulsaGratis · Learning Space
        </footer>
      </div>
    </main>
  );
}
