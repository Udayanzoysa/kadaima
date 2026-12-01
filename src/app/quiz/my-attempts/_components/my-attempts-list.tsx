"use client";

import { useCallback, useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { Award, CheckCircle2, ClipboardList, XCircle } from "lucide-react";

import { PublicEmptyState, PublicErrorBanner } from "@/components/site/public-feedback";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { getClientCookie } from "@/lib/cookie.client";
import { ensureGuestSessionId, getOrCreateGuestLead } from "@/lib/guest-session";
import { localize, type LocalizedText } from "@/types/quiz";

import { PublicQuizShell } from "../../_components/public-quiz-shell";
import { QuizListSkeleton } from "../../_components/quiz-list-skeleton";

interface CompletedAttempt {
  id: string;
  quizId: string;
  status: "Submitted" | "Timed_Out";
  resultToken: string | null;
  startedAt: string;
  submittedAt: string | null;
  finalScore: number;
  isPassed: boolean;
  correctCount: number;
  totalQuestions: number;
  quiz: {
    id: string;
    title: LocalizedText;
    description: LocalizedText | null;
    durationMinutes: number;
    passingScorePercentage: number;
    course: { id: string; title: string };
  };
}

async function fetchCompletedAttempts(): Promise<CompletedAttempt[]> {
  const token = getClientCookie("session_token");
  if (token) {
    const res = await fetch(`${APP_CONFIG.apiUrl}/quizzes/me/attempts`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) return res.json();
  }

  const lead = getOrCreateGuestLead();
  const guestSessionId = lead?.guestSessionId || ensureGuestSessionId();
  if (!guestSessionId) return [];

  const res = await fetch(
    `${APP_CONFIG.apiUrl}/public/quizzes/my-attempts?guestSessionId=${encodeURIComponent(guestSessionId)}`,
  );
  if (!res.ok) throw new Error("Could not load your attempts.");
  return res.json();
}

export function MyAttemptsList() {
  const router = useRouter();
  const { locale } = useI18n();
  const [items, setItems] = useState<CompletedAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await fetchCompletedAttempts());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your attempts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <PublicQuizShell activeNav="my-attempts">
      <main className="public-container flex-1 py-5 sm:py-7">
        <div className="mb-6">
          <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-kd-text md:text-3xl">
            My Attempts
          </h1>
          <p className="mt-1 text-sm text-kd-text-muted">Finished quizzes — review your score and answers anytime.</p>
        </div>

        {loading && <QuizListSkeleton />}

        {error && (
          <PublicErrorBanner
            className="border-kd-live/35 bg-kd-surface text-kd-live [&_button]:border-kd-live/35 [&_button]:bg-kd-bg [&_button]:text-kd-live [&_button:hover]:bg-kd-surface-alt"
            message={error}
            onRetry={() => void load()}
          />
        )}

        {!loading && !error && items.length === 0 && (
          <PublicEmptyState
            className="border-kd-border bg-kd-surface [&_p]:text-kd-text-muted [&_svg]:text-kd-text-muted [&_a]:bg-kd-primary [&_a]:text-kd-primary-fg [&_a:hover]:bg-kd-primary-hover"
            message="No completed attempts yet."
            ctaLabel="Take a quiz"
            icon={ClipboardList}
          />
        )}

        {!loading && !error && items.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {items.map((item) => {
              const submittedLabel = item.submittedAt ? new Date(item.submittedAt).toLocaleString() : "—";
              return (
                <article key={item.id} className="flex flex-col rounded-2xl border border-kd-border bg-kd-surface p-5 ">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-kd-primary">
                      {localize(item.quiz.course.title, locale)}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.isPassed ? "bg-kd-success/10 text-kd-success" : "bg-kd-live/10 text-kd-live"
                      }`}
                    >
                      {item.isPassed ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
                      {item.status === "Timed_Out" ? "Timed out" : item.isPassed ? "Passed" : "Failed"}
                    </span>
                  </div>

                  <h2 className="mt-2 font-[family-name:var(--font-jakarta)] text-lg font-semibold text-kd-text">
                    {localize(item.quiz.title, locale)}
                  </h2>

                  <div className="mt-4 flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-kd-text-muted">Score</p>
                      <p
                        className={`font-[family-name:var(--font-jakarta)] text-3xl font-bold ${
                          item.isPassed ? "text-kd-success" : "text-kd-primary"
                        }`}
                      >
                        {item.finalScore}%
                      </p>
                      <p className="mt-1 text-xs text-kd-text-muted">
                        {item.correctCount}/{item.totalQuestions} correct · Pass {item.quiz.passingScorePercentage}%
                      </p>
                    </div>
                    <Award className={`size-10 shrink-0 ${item.isPassed ? "text-kd-success" : "text-kd-text-muted"}`} />
                  </div>

                  <p className="mt-3 text-xs text-kd-text-muted">Submitted {submittedLabel}</p>

                  <Button
                    variant="brand"
                    className="mt-5 h-11 w-full rounded-lg bg-kd-primary font-semibold text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/40"
                    disabled={!item.resultToken}
                    onClick={() => {
                      if (item.resultToken) router.push(`/results/${item.resultToken}`);
                    }}
                  >
                    Review result ?
                  </Button>
                </article>
              );
            })}
          </div>
        ) : null}
      </main>
    </PublicQuizShell>
  );
}
