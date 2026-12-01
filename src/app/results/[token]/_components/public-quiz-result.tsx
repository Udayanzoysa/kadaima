"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import { Award, CheckCircle2, XCircle } from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { AiQuizReviewPanel } from "@/components/quiz/ai-quiz-review";
import { ProfileMenu, type SiteAuthUser } from "@/components/site/profile-menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { PublicCenteredError } from "@/components/site/public-feedback";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { deleteClientCookie, getClientCookie } from "@/lib/cookie.client";
import { getGuestQuizCount } from "@/lib/guest-session";
import { courseKindFromTitle } from "@/lib/public-catalog";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { safeJson } from "@/lib/safe-json";
import { cn } from "@/lib/utils";
import { localize, type AttemptDetail } from "@/types/quiz";

export function PublicQuizResult() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const { locale, setLocale, t } = useI18n();

  const [attempt, setAttempt] = useState<AttemptDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quizCount, setQuizCount] = useState(0);
  const [authUser, setAuthUser] = useState<SiteAuthUser | null | undefined>(undefined);

  useEffect(() => {
    setQuizCount(getGuestQuizCount());

    const authToken = getClientCookie("session_token");
    if (!authToken) {
      setAuthUser(null);
    } else {
      (async () => {
        try {
          const res = await fetch(`${APP_CONFIG.apiUrl}/auth/me`, {
            headers: { Authorization: `Bearer ${authToken}` },
          });
          if (!res.ok) {
            deleteClientCookie("session_token");
            setAuthUser(null);
            return;
          }
          const data = await res.json();
          setAuthUser({ name: data.name, email: data.email, team: data.team });
        } catch {
          setAuthUser(null);
        }
      })();
    }

    (async () => {
      try {
        const res = await fetch(`${APP_CONFIG.apiUrl}/public/quizzes/results/${token}`);
        if (!res.ok) {
          const body = await safeJson<{ message?: string }>(res);
          throw new Error(body?.message || "Result not found.");
        }
        const detail = await safeJson<AttemptDetail>(res);
        if (!detail) throw new Error("Empty result response.");
        setAttempt(detail);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load result.");
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const isDriving = courseKindFromTitle(attempt?.quiz.course.title) === "driving";
  const themeClass = isDriving ? "public-legacy-theme" : "public-site-theme";
  const pageClass = cn(themeClass, isDriving ? "bg-[#f4f7fb] text-slate-900" : "bg-kd-bg text-kd-text");
  const mutedClass = isDriving ? "text-slate-500" : "text-kd-text-muted";
  const headingClass = isDriving
    ? "font-[family-name:var(--font-outfit)] text-slate-900"
    : "font-[family-name:var(--font-jakarta)] text-kd-text";
  const actionClass =
    !isDriving &&
    "h-11 rounded-lg bg-kd-primary font-semibold text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/40";
  const outlineClass =
    !isDriving &&
    "h-11 rounded-lg border-kd-primary bg-transparent text-kd-primary hover:bg-kd-surface-alt hover:text-kd-primary focus-visible:ring-kd-primary/40 dark:border-kd-primary dark:bg-transparent dark:hover:bg-kd-surface-alt";
  const successClass = isDriving ? "text-emerald-600" : "text-kd-success";
  const failureClass = isDriving ? "text-red-500" : "text-kd-live";
  const badgeClass = isDriving ? "border-slate-300 text-slate-600" : "border-kd-border text-kd-text-muted";

  const header = (
    <header
      className={cn(
        "sticky top-0 z-30 border-b backdrop-blur-md",
        isDriving ? "border-slate-200/80 bg-white/90" : "border-kd-border bg-kd-surface/95",
      )}
    >
      <div
        className={cn(
          "flex h-14 items-center justify-between gap-3 md:h-16",
          isDriving ? "mx-auto w-full max-w-3xl px-4 md:px-6" : "public-container",
        )}
      >
        <Link href="/" className="flex shrink-0 items-center">
          <BrandLogo className="h-8 w-auto md:h-9" priority />
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher
            value={locale}
            onChange={setLocale}
            menuClassName={themeClass}
            className={
              !isDriving
                ? "border-kd-border bg-kd-surface text-kd-text hover:border-kd-primary hover:text-kd-primary [&_svg]:text-kd-text-muted"
                : undefined
            }
          />

          {authUser === undefined ? (
            <div className="flex items-center gap-1.5" aria-busy="true" aria-label="Loading account">
              <span
                className={cn(
                  "hidden h-9 w-18 animate-pulse rounded-full sm:inline-block",
                  isDriving ? "bg-slate-200/90" : "bg-kd-surface-alt",
                )}
              />
              <span
                className={cn(
                  "inline-block h-9 w-[7.5rem] animate-pulse rounded-full sm:w-[9.5rem]",
                  isDriving ? "bg-slate-200/90" : "bg-kd-surface-alt",
                )}
              />
            </div>
          ) : authUser ? (
            <ProfileMenu user={authUser} themeClass={themeClass} />
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                href="/login"
                className={cn(
                  "inline-flex h-9 items-center border px-3 text-xs font-semibold transition sm:px-3.5",
                  isDriving
                    ? "rounded-full border-slate-200 bg-white text-slate-600 shadow-sm hover:border-[#1563b8]/40 hover:text-[#1563b8]"
                    : "rounded-lg border-kd-primary text-kd-primary hover:bg-kd-surface-alt",
                )}
              >
                {t("public.nav.login")}
              </Link>
              <Link
                href="/student/register"
                className={cn(
                  "inline-flex h-9 items-center px-3 text-xs font-semibold transition sm:px-3.5",
                  isDriving
                    ? "rounded-full bg-[#1563b8] text-white shadow-sm hover:bg-[#114f94]"
                    : "rounded-lg bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover",
                )}
              >
                {t("public.nav.register")}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );

  if (loading) {
    return (
      <div className={cn("min-h-screen", pageClass)}>
        {header}
        <div className="public-container">
          <PublicContentSkeleton variant="detail" className="max-w-none px-0 py-7" />
        </div>
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className={cn("min-h-screen", pageClass)}>
        {header}
        <PublicCenteredError
          className="[&_p]:text-kd-text-muted [&_svg]:text-kd-primary"
          message={error ?? "Result not found."}
        />
      </div>
    );
  }

  const isPassed = attempt.isPassed;
  const showRegisterCta = !authUser && quizCount >= 3;
  const incorrectCount = attempt.quiz.questions.filter((question) => {
    const response = attempt.responses.find((r) => r.questionId === question.id);
    return !(response?.isCorrect || response?.needsManualReview);
  }).length;

  return (
    <div className={cn("min-h-screen", pageClass)}>
      {header}

      <main
        className={cn(
          "flex flex-col gap-6 pb-16",
          isDriving ? "mx-auto max-w-3xl px-4 pt-6 md:px-6" : "public-container pt-5 sm:pt-7",
        )}
      >
        {showRegisterCta && (
          <div
            className={cn(
              "rounded-2xl border px-5 py-4 text-sm",
              isDriving ? "border-[#bcd8ff] bg-[#eef6ff]" : "border-kd-border bg-kd-surface-alt",
            )}
          >
            <p className="font-bold">Wow! You&apos;ve completed {quizCount} quizzes!</p>
            <p className={cn("mt-1", isDriving ? "text-slate-600" : "text-kd-text-muted")}>
              Create a free permanent account to save your badges and compete on the school leaderboard.
            </p>
            <Button asChild variant="brand" className={cn("mt-3 font-semibold", actionClass)} size="sm">
              <Link href="/student/register">Register now</Link>
            </Button>
          </div>
        )}

        <section
          className={cn(
            "rounded-2xl border-2 px-6 py-10 text-center",
            isDriving
              ? isPassed
                ? "border-emerald-500/40 bg-emerald-50"
                : "border-red-400/40 bg-red-50"
              : cn("bg-kd-surface", isPassed ? "border-kd-success/35" : "border-kd-live/35"),
          )}
        >
          {isPassed ? (
            <Award className={cn("mx-auto size-14", successClass)} />
          ) : (
            <XCircle className={cn("mx-auto size-14", failureClass)} />
          )}
          <h1 className={cn("mt-3 text-2xl font-extrabold", headingClass)}>{localize(attempt.quiz.title, locale)}</h1>
          <p className={cn("text-sm", mutedClass)}>{localize(attempt.quiz.course.title, locale)}</p>
          <p className={cn("mt-4 text-sm", mutedClass)}>Your score</p>
          <p className={cn("text-5xl font-extrabold", isPassed ? successClass : failureClass)}>{attempt.finalScore}%</p>
          <Progress value={attempt.finalScore} className="mx-auto mt-3 h-2 w-48" />
          <p className={cn("mt-3 font-medium", isDriving && "text-slate-800")}>
            {isPassed ? "Congratulations, you passed!" : "Keep practising — you can try another quiz!"}
          </p>
          <Badge variant="outline" className={cn("mt-3", badgeClass)}>
            Pass mark {attempt.quiz.passingScorePercentage}%
          </Badge>
        </section>

        <AiQuizReviewPanel
          resultToken={token}
          incorrectCount={incorrectCount}
          quizLanguage={attempt.quiz.language}
          quizLanguages={attempt.quiz.languages}
          quizTitle={attempt.quiz.title}
          sampleQuestionText={attempt.quiz.questions[0]?.questionText}
        />

        <section className="space-y-3">
          <h2 className={cn("text-lg font-extrabold", headingClass)}>Review answers</h2>
          {attempt.quiz.questions.map((question, index) => {
            const response = attempt.responses.find((r) => r.questionId === question.id);
            const selected = question.choices.find((c) => c.id === response?.selectedChoiceId);
            const correct = question.choices.find((c) => c.isCorrect);
            const isCorrect = response?.isCorrect ?? false;

            return (
              <article
                key={question.id}
                className={cn(
                  "rounded-2xl border p-4",
                  isDriving
                    ? cn("bg-white shadow-sm", isCorrect ? "border-emerald-500/30" : "border-red-400/30")
                    : cn("bg-kd-surface", isCorrect ? "border-kd-success/30" : "border-kd-live/30"),
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <Badge variant="outline" className={badgeClass}>
                      Q{index + 1}
                    </Badge>
                    <p className={cn("text-sm font-medium", isDriving && "text-slate-800")}>
                      {localize(question.questionText, locale)}
                    </p>
                  </div>
                  {isCorrect ? (
                    <CheckCircle2 className={cn("size-5 shrink-0", isDriving ? "text-emerald-500" : successClass)} />
                  ) : (
                    <XCircle className={cn("size-5 shrink-0", failureClass)} />
                  )}
                </div>
                <p className="mt-2 text-sm">
                  <span className={mutedClass}>Your answer: </span>
                  {selected ? localize(selected.choiceText, locale) : "No answer"}
                </p>
                {!isCorrect && correct && (
                  <p className="text-sm">
                    <span className={mutedClass}>Correct: </span>
                    <span className={cn("font-medium", isDriving ? "text-emerald-700" : successClass)}>
                      {localize(correct.choiceText, locale)}
                    </span>
                  </p>
                )}
              </article>
            );
          })}
        </section>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild variant="brand" className={cn("flex-1 font-semibold", actionClass)}>
            <Link href="/">Try another quiz</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className={cn(
              "flex-1 font-semibold",
              isDriving ? "border-[#1563b8] text-[#1563b8] hover:bg-[#eef6ff]" : outlineClass,
            )}
          >
            <Link href={`/leaderboard?module=${attempt.quiz.moduleId || ""}`}>
              View Your Position on the Leaderboard
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
