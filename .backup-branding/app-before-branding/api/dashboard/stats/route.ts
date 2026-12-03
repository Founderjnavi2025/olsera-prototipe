import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function getJakartaDate(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getPreviousDate(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day - 1));

  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function getNextDate(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + 1));

  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function calculateStreak(reviewDays: Set<string>, today: string) {
  let current = 0;
  let best = 0;
  let cursor = today;

  // Streak saat ini tetap berlaku jika aktivitas terakhir kemarin.
  if (!reviewDays.has(cursor)) {
    cursor = getPreviousDate(cursor);
  }

  while (reviewDays.has(cursor)) {
    current++;
    cursor = getPreviousDate(cursor);
  }

  // Hitung personal best dari seluruh riwayat yang tersedia.
  const sortedDays = [...reviewDays].sort();

  let run = 0;
  let previous = "";

  for (const day of sortedDays) {
    if (previous && getPreviousDate(day) === previous) {
      run++;
    } else {
      run = 1;
    }

    best = Math.max(best, run);
    previous = day;
  }

  return { current, best };
}

export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const now = new Date();
    const today = getJakartaDate(now);
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [
      todayResult,
      reviewsResult,
      statesResult,
    ] = await Promise.all([
      supabase
        .from("reviews")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("reviewed_at", `${today}T00:00:00+07:00`)
        .lt("reviewed_at", `${getNextDate(today)}T00:00:00+07:00`),

      supabase
        .from("reviews")
        .select("flashcard_id, reviewed_at")
        .eq("user_id", user.id)
        .order("reviewed_at", { ascending: true }),

      supabase
        .from("user_card_states")
        .select("state")
        .eq("user_id", user.id),
    ]);

    if (todayResult.error) throw todayResult.error;
    if (reviewsResult.error) throw reviewsResult.error;
    if (statesResult.error) throw statesResult.error;

    const reviews = reviewsResult.data ?? [];
    const states = statesResult.data ?? [];

    const reviewDays = new Set(
      reviews
        .filter((review) => review.reviewed_at)
        .map((review) => getJakartaDate(new Date(review.reviewed_at)))
    );

    const { current, best } = calculateStreak(reviewDays, today);

    const weekly = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(now);
      date.setDate(date.getDate() - (6 - index));
      const key = getJakartaDate(date);

      return {
        date: key,
        count: reviews.filter(
          (review) =>
            review.reviewed_at &&
            getJakartaDate(new Date(review.reviewed_at)) === key
        ).length,
      };
    });

    const countState = (state: string) =>
      states.filter((item) => item.state === state).length;

    const reviewStateCount = countState("review");

    const mastery =
      states.length > 0
        ? Math.round((reviewStateCount / states.length) * 100)
        : 0;

    return NextResponse.json({
      cardsStudied: new Set(reviews.map((review) => review.flashcard_id)).size,
      totalReviews: reviews.length,
      newCards: countState("new"),
      learningCards: countState("learning"),
      reviewCards: reviewStateCount,
      relearningCards: countState("relearning"),
      reviewedToday: todayResult.count ?? 0,
      streak: current,
      personalBest: best,
      mastery,
      trackedCards: states.length,
      dailyGoal: 30,
      weekly,
      studyTime: null,
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);

    return NextResponse.json(
      { error: "Failed to load dashboard statistics" },
      { status: 500 }
    );
  }
}
