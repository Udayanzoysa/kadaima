"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useParams, useRouter } from "next/navigation";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronUp,
  Circle,
  Clock,
  Cloud,
  CloudOff,
  LayoutGrid,
  Lightbulb,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { BrandLogo } from "@/components/brand/brand-logo";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { QuestionAnswerInput, QuestionPrompt, type AnswerValue } from "@/components/quiz/question-answer";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { PublicCenteredError } from "@/components/site/public-feedback";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { usePublicQuizTranslation } from "@/hooks/use-public-quiz-translation";
import { useResilientTimer, type HeartbeatResponse } from "@/hooks/use-resilient-timer";
import { deleteClientCookie, getClientCookie } from "@/lib/cookie.client";
import {
  clearGuestProgress,
  clearPendingSync,
  getGuestProgress,
  getOrCreateGuestLead,
  getPendingSync,
  incrementGuestQuizCount,
  mergeAnswersFromServer,
  saveGuestProgress,
  setPendingSync,
} from "@/lib/guest-session";
import { type Locale } from "@/lib/i18n";
import { PUBLIC_BRAND } from "@/lib/public-brand";
import { courseKindFromTitle } from "@/lib/public-catalog";
import { CHAUFFEUR_QUIZ_ID, publicQuizLanguageHref } from "@/lib/public-quiz-locales";
import { safeJson } from "@/lib/safe-json";
import { cn } from "@/lib/utils";
import { type AttemptDetail, localize, normalizeQuizLanguages, type SupportedLocale } from "@/types/quiz";

export function PublicTakeQuiz() {
  const params = useParams<{ id: string }>();
  const quizId = params.id;
  const router = useRouter();
  const { t: translateSite, locale, setLocale } = useI18n();
  const isChauffeurQuiz = quizId === CHAUFFEUR_QUIZ_ID;
  const [contentLocale, setContentLocale] = useState<SupportedLocale>("en");
  const [requestedLocale, setRequestedLocale] = useState<SupportedLocale>();
  const t = usePublicQuizTranslation(requestedLocale, translateSite);
  const siteLocaleRef = useRef(locale);
  siteLocaleRef.current = locale;

  const [attempt, setAttempt] = useState<AttemptDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [submitting, setSubmitting] = useState(false);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);

  const pageLoadTimeRef = useRef(Date.now());
  const answerTimestampsRef = useRef<Record<string, number>>({});
  const submittedRef = useRef(false);
  const startRequestedRef = useRef(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAuthedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const authHeaders = useCallback(() => {
    const token = getClientCookie("session_token");
    return token ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } : null;
  }, []);

  const syncProgressToServer = useCallback(async (attemptId: string, nextAnswers: Record<string, AnswerValue>) => {
    if (isAuthedRef.current) return true;

    const lead = getOrCreateGuestLead();
    if (!lead) return false;

    const responses = Object.entries(nextAnswers).map(([questionId, ans]) => {
      const answeredAt = answerTimestampsRef.current[questionId] ?? Date.now();
      const timeSpent = Math.max(0, Math.round((answeredAt - pageLoadTimeRef.current) / 1000));
      return {
        questionId,
        choiceId: ans.choiceId,
        textResponse: ans.textResponse,
        timeSpent,
      };
    });

    const payload = {
      guestSessionId: lead.guestSessionId,
      responses,
    };

    if (!navigator.onLine) {
      setPendingSync({ attemptId, guestSessionId: lead.guestSessionId, responses });
      return false;
    }

    setSyncing(true);
    try {
      const res = await fetch(`${APP_CONFIG.apiUrl}/public/quizzes/attempts/${attemptId}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setPendingSync({ attemptId, guestSessionId: lead.guestSessionId, responses });
        return false;
      }
      clearPendingSync();
      return true;
    } catch {
      setPendingSync({ attemptId, guestSessionId: lead.guestSessionId, responses });
      return false;
    } finally {
      setSyncing(false);
    }
  }, []);

  const flushPendingSync = useCallback(async () => {
    if (isAuthedRef.current) return;
    const pending = getPendingSync();
    if (!pending || !navigator.onLine) return;
    setSyncing(true);
    try {
      const res = await fetch(`${APP_CONFIG.apiUrl}/public/quizzes/attempts/${pending.attemptId}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestSessionId: pending.guestSessionId,
          responses: pending.responses,
        }),
      });
      if (res.ok) clearPendingSync();
    } catch {
      // keep pending for next online event
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    const update = () => {
      const isOnline = navigator.onLine;
      setOnline(isOnline);
      if (isOnline) void flushPendingSync();
    };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [flushPendingSync]);

  const submitAttempt = useCallback(
    async (attemptId: string, questions: AttemptDetail["quiz"]["questions"], silent = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);

      if (!isAuthedRef.current) {
        await syncProgressToServer(attemptId, answersRef.current);
      }

      const responses = questions.map((q) => {
        const ans = answersRef.current[q.id];
        const answeredAt = answerTimestampsRef.current[q.id] ?? Date.now();
        const timeSpent = Math.max(0, Math.round((answeredAt - pageLoadTimeRef.current) / 1000));
        return {
          questionId: q.id,
          choiceId: ans?.choiceId,
          textResponse: ans?.textResponse,
          timeSpent,
        };
      });

      try {
        const headers = authHeaders();
        const res =
          isAuthedRef.current && headers
            ? await fetch(`${APP_CONFIG.apiUrl}/grading/attempts/${attemptId}/submit`, {
                method: "POST",
                headers,
                body: JSON.stringify({ responses }),
              })
            : await fetch(`${APP_CONFIG.apiUrl}/public/quizzes/attempts/${attemptId}/submit`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ responses }),
              });

        if (!res.ok) {
          const err = await safeJson<{ message?: string }>(res);
          throw new Error(err?.message || "Failed to submit quiz.");
        }

        const result = await safeJson<{ resultToken?: string }>(res);
        clearGuestProgress();
        if (!isAuthedRef.current) incrementGuestQuizCount();
        sessionStorage.removeItem(`guest_attempt_${quizId}`);
        sessionStorage.removeItem(`auth_attempt_${quizId}`);

        if (!silent) toast.success(t("student.quizSubmitted"));
        if (result?.resultToken) {
          router.push(`/results/${result.resultToken}`);
        } else {
          router.push("/");
        }
      } catch (err) {
        submittedRef.current = false;
        setSubmitting(false);
        toast.error(err instanceof Error ? err.message : "Failed to submit quiz.");
      }
    },
    [authHeaders, quizId, router, syncProgressToServer, t],
  );

  useEffect(() => {
    if (startRequestedRef.current) return;
    startRequestedRef.current = true;

    void (async () => {
      try {
        const token = getClientCookie("session_token");
        if (token) {
          const meRes = await fetch(`${APP_CONFIG.apiUrl}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (meRes.ok) {
            isAuthedRef.current = true;
            setIsAuthed(true);

            const startRes = await fetch(`${APP_CONFIG.apiUrl}/quizzes/${quizId}/attempts`, {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            });
            if (!startRes.ok) {
              const err = await safeJson<{ message?: string }>(startRes);
              if (startRes.status === 401) {
                deleteClientCookie("session_token");
                throw new Error("Session expired. Please log in again.");
              }
              throw new Error(err?.message || `Unable to start this quiz (${startRes.status}).`);
            }

            const attemptDetail = await safeJson<AttemptDetail>(startRes);
            if (!attemptDetail) throw new Error("Empty response from server.");

            if (attemptDetail.status !== "In_Progress") {
              if (attemptDetail.resultToken) {
                router.replace(`/results/${attemptDetail.resultToken}`);
                return;
              }
              throw new Error("You have already completed this quiz.");
            }

            sessionStorage.setItem(`auth_attempt_${quizId}`, attemptDetail.id);
            const fromServer = mergeAnswersFromServer(attemptDetail.responses ?? [], {});
            setAnswers(fromServer);
            pageLoadTimeRef.current = Date.now();
            setAttempt(attemptDetail);
            return;
          }

          deleteClientCookie("session_token");
        }

        isAuthedRef.current = false;
        setIsAuthed(false);
        const lead = getOrCreateGuestLead();
        if (!lead?.studentName || !lead.school || !lead.mobileNumber) {
          router.replace(`/quiz/${quizId}`);
          return;
        }

        const startRes = await fetch(`${APP_CONFIG.apiUrl}/public/quizzes/${quizId}/guest-attempts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            guestSessionId: lead.guestSessionId,
            studentName: lead.studentName,
            school: lead.school,
            mobileNumber: lead.mobileNumber,
            email: lead.email,
          }),
        });

        if (!startRes.ok) {
          const err = await safeJson<{ message?: string }>(startRes);
          throw new Error(err?.message || `Unable to start this quiz (${startRes.status}).`);
        }

        const attemptDetail = await safeJson<AttemptDetail>(startRes);
        if (!attemptDetail) throw new Error("Empty response from server.");

        if (attemptDetail.status !== "In_Progress") {
          if (attemptDetail.resultToken) {
            router.replace(`/results/${attemptDetail.resultToken}`);
            return;
          }
          throw new Error("You have already completed this quiz.");
        }

        sessionStorage.setItem(`guest_attempt_${quizId}`, attemptDetail.id);

        const local = getGuestProgress(quizId)?.answers ?? {};
        const fromServer = mergeAnswersFromServer(attemptDetail.responses ?? [], local);
        setAnswers(fromServer);

        pageLoadTimeRef.current = Date.now();
        setAttempt(attemptDetail);
      } catch (err) {
        startRequestedRef.current = false;
        setErrorMessage(err instanceof Error ? err.message : "Unable to start this quiz.");
      } finally {
        setLoading(false);
      }
    })();
  }, [quizId, router]);

  const handleForcedSubmit = useCallback(
    (reason: "timeout" | "violations") => {
      if (!attempt || submittedRef.current) return;
      if (reason === "violations") {
        toast.warning(t("student.tabSwitchLocked"), {
          description: t("student.autoSubmitting"),
        });
      } else {
        toast.warning(t("student.timeUp"), {
          description: t("student.autoSubmitting"),
        });
      }
      void submitAttempt(attempt.id, attempt.quiz.questions, true);
    },
    [attempt, submitAttempt, t],
  );

  const sendHeartbeat = useCallback(
    async (
      status: "active" | "paused",
      secondsRemaining: number,
      violationCount: number,
    ): Promise<HeartbeatResponse | null> => {
      if (!attempt) return null;

      if (isAuthedRef.current) {
        const headers = authHeaders();
        if (!headers) return null;
        const res = await fetch(`${APP_CONFIG.apiUrl}/quizzes/attempts/${attempt.id}/heartbeat`, {
          method: "POST",
          headers,
          body: JSON.stringify({ status, secondsRemaining, violationCount }),
        });
        if (!res.ok) return null;
        return safeJson<HeartbeatResponse>(res);
      }

      const lead = getOrCreateGuestLead();
      if (!lead) return null;

      const res = await fetch(`${APP_CONFIG.apiUrl}/public/quizzes/attempts/${attempt.id}/heartbeat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          secondsRemaining,
          violationCount,
          guestSessionId: lead.guestSessionId,
        }),
      });
      if (!res.ok) return null;
      return safeJson<HeartbeatResponse>(res);
    },
    [attempt, authHeaders],
  );

  const onViolation = useCallback(
    (count: number) => {
      if (count >= 3) return;
      toast.warning(t("student.tabSwitchWarning").replace("{count}", String(count)), {
        description: t("student.timerPaused"),
      });
    },
    [t],
  );

  const initialSeconds =
    attempt?.secondsRemaining ??
    (attempt?.expiresAt ? Math.max(0, Math.floor((+new Date(attempt.expiresAt) - Date.now()) / 1000)) : 0);

  const { timeLeft, formatTime, isActive, violationCount } = useResilientTimer({
    attemptId: attempt?.id ?? null,
    initialSeconds,
    initialViolations: attempt?.violationCount ?? 0,
    enabled: Boolean(attempt) && !submitting,
    sendHeartbeat,
    onAutoSubmit: handleForcedSubmit,
    onViolation,
  });

  useEffect(() => {
    if (!attempt) return;
    const handler = (e: BeforeUnloadEvent) => {
      if (submittedRef.current) return;
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [attempt]);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  const handleAnswer = (questionId: string, next: AnswerValue) => {
    answerTimestampsRef.current[questionId] = Date.now();
    setAnswers((prev) => {
      const updated = { ...prev, [questionId]: next };
      if (!isAuthedRef.current) {
        const lead = getOrCreateGuestLead();
        if (lead && attempt) {
          saveGuestProgress({
            guestSessionId: lead.guestSessionId,
            currentQuizId: quizId,
            attemptId: attempt.id,
            answers: updated,
            lastUpdated: new Date().toISOString(),
          });

          if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
          syncTimerRef.current = setTimeout(() => {
            void syncProgressToServer(attempt.id, updated);
          }, 500);
        }
      }
      return updated;
    });
  };

  const questions = attempt?.quiz.questions ?? [];
  const quizSections = attempt?.quiz.sections ?? [];
  const hasInstructionSections = quizSections.some((s) => (s.questions?.length ?? 0) > 0);
  const answeredCount = useMemo(
    () =>
      questions.filter((q) => {
        const a = answers[q.id];
        if (!a) return false;
        if (q.type === "MCQ") return Boolean(a.choiceId);
        return Boolean(a.textResponse?.trim());
      }).length,
    [questions, answers],
  );
  const unansweredCount = questions.length - answeredCount;
  const progressPercent = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;
  const isUrgent = timeLeft > 0 && timeLeft <= 60;
  const [focusedQuestionId, setFocusedQuestionId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const focusClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const useExpandableMobileNav = questions.length >= 10;

  const scrollToQuestion = useCallback((questionId: string, options?: { closeMobileNav?: boolean }) => {
    const el = document.getElementById(`question-${questionId}`);
    if (!el) return;
    if (options?.closeMobileNav) setMobileNavOpen(false);
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setFocusedQuestionId(questionId);
    if (focusClearTimerRef.current) clearTimeout(focusClearTimerRef.current);
    focusClearTimerRef.current = setTimeout(() => setFocusedQuestionId(null), 1800);
    const focusable = el.querySelector<HTMLElement>(
      "input, textarea, button, [role='radio'], [tabindex]:not([tabindex='-1'])",
    );
    focusable?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    return () => {
      if (focusClearTimerRef.current) clearTimeout(focusClearTimerRef.current);
    };
  }, []);

  const quizLanguagesKey = attempt
    ? normalizeQuizLanguages(attempt.quiz.languages, attempt.quiz.language).join(",")
    : "en";
  const quizLanguages = useMemo(() => quizLanguagesKey.split(",") as SupportedLocale[], [quizLanguagesKey]);
  const activeAttemptId = attempt?.id;

  // A language-specific quiz page can override the initial content language for this attempt.
  useEffect(() => {
    if (!activeAttemptId) return;
    const requested = isChauffeurQuiz ? new URLSearchParams(window.location.search).get("lang") : null;
    const validRequestedLocale = quizLanguages.find((language) => language === requested);
    const siteLocale = siteLocaleRef.current;
    const preferred = validRequestedLocale ?? (quizLanguages.includes(siteLocale) ? siteLocale : quizLanguages[0]);
    setRequestedLocale(validRequestedLocale);
    setContentLocale(preferred);
  }, [activeAttemptId, isChauffeurQuiz, quizLanguages]);

  const handleContentLocaleChange = (next: Locale) => {
    if (!quizLanguages.includes(next)) return;
    if (isChauffeurQuiz) {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", next);
      window.history.replaceState(null, "", url);
      setRequestedLocale(next);
    } else {
      setLocale(next);
    }
    setContentLocale(next);
  };

  const contentLang = isChauffeurQuiz ? contentLocale : undefined;
  const isDriving = courseKindFromTitle(attempt?.quiz.course.title) === "driving";
  const pageClass = isDriving ? "public-legacy-theme text-slate-900" : "public-site-theme bg-kd-bg text-kd-text";
  const pageStyle = isDriving ? { background: PUBLIC_BRAND.pageBg } : undefined;

  if (loading) {
    return (
      <div className={cn("min-h-dvh", pageClass)} style={pageStyle}>
        <div className="public-container">
          <PublicContentSkeleton variant="detail" className="max-w-none px-0 py-7" />
        </div>
      </div>
    );
  }

  if (errorMessage || !attempt) {
    return (
      <div className={cn("flex min-h-dvh flex-col", pageClass)} style={pageStyle}>
        <PublicCenteredError
          message={errorMessage ?? t("student.unableToLoadQuiz")}
          backLabel={t("public.backToQuizzes")}
          retryLabel={t("student.tryAgain")}
          onRetry={() => window.location.reload()}
          className={cn("min-h-dvh", !isDriving && "[&_p]:text-kd-text-muted [&_svg]:text-kd-primary")}
        />
      </div>
    );
  }

  const isQuestionAnswered = (q: (typeof questions)[number]) => {
    const a = answers[q.id];
    if (!a) return false;
    return q.type === "MCQ" ? Boolean(a.choiceId) : Boolean(a.textResponse?.trim());
  };
  const primaryColor = isDriving ? PUBLIC_BRAND.brand : "var(--kd-primary)";
  const softColor = isDriving ? PUBLIC_BRAND.soft : "var(--kd-surface-alt)";
  const actionClass =
    !isDriving &&
    "h-11 rounded-lg bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/40";
  const currentNumberClass = isDriving ? "bg-[#1563b8] text-white" : "bg-kd-primary text-kd-primary-fg";
  const otherNumberClass = isDriving
    ? "bg-[#eef6ff] text-slate-600 hover:bg-[#dcebff]"
    : "bg-kd-surface-alt text-kd-text-muted hover:text-kd-primary";
  const timerClass = isUrgent
    ? isDriving
      ? "bg-red-100 text-red-700"
      : "bg-kd-live/15 text-kd-live"
    : isDriving
      ? "bg-[#eef6ff] text-[#1563b8]"
      : "bg-kd-surface-alt text-kd-primary";

  const submitDialog = (trigger: ReactNode) => (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent className={isDriving ? "public-legacy-theme" : "public-site-theme"}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("student.submitConfirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("student.submitConfirmDescription")}
            {unansweredCount > 0 && (
              <span className={cn("mt-2 flex items-center gap-1.5", isDriving ? "text-amber-600" : "text-kd-live")}>
                <Circle className="size-3.5 fill-current" />
                {t("student.submitConfirmUnanswered").replace("{count}", String(unansweredCount))}
              </span>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("student.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => submitAttempt(attempt.id, questions)}>
            {t("student.confirmSubmit")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  const questionNavButtons = (opts: { cols: string; size?: string; onPick?: (id: string) => void }) => (
    <div className={cn("grid gap-2", opts.cols)}>
      {questions.map((q, index) => {
        const answered = isQuestionAnswered(q);
        const isFocused = focusedQuestionId === q.id;
        return (
          <button
            key={q.id}
            type="button"
            title={answered ? `Q${index + 1} answered` : `Go to Q${index + 1}`}
            onClick={() => (opts.onPick ? opts.onPick(q.id) : scrollToQuestion(q.id))}
            className={cn(
              "flex items-center justify-center rounded-xl text-sm font-semibold transition",
              opts.size ?? "aspect-square",
              answered || isFocused ? cn(currentNumberClass, isDriving && "shadow-sm") : otherNumberClass,
              isFocused &&
                !answered &&
                (isDriving
                  ? "ring-2 ring-[#1563b8]/40 ring-offset-1"
                  : "ring-2 ring-kd-primary/40 ring-offset-1 ring-offset-kd-surface"),
            )}
          >
            {answered && !isFocused ? <CheckCircle2 className="size-4" /> : index + 1}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className={cn("min-h-dvh", pageClass)} style={pageStyle}>
      {/* Desktop header */}
      <header
        className={cn(
          "sticky top-0 z-10 hidden border-b backdrop-blur-sm lg:block",
          isDriving ? "border-slate-200/80 bg-white/95" : "border-kd-border bg-kd-surface/95",
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between gap-4 py-3.5",
            isDriving ? "mx-auto max-w-7xl px-6" : "public-container",
          )}
        >
          <div className="flex min-w-0 items-center gap-4">
            <BrandLogo className="h-7 w-auto shrink-0" priority />
            <div className={cn("min-w-0 border-l pl-4", isDriving ? "border-slate-200" : "border-kd-border")}>
              <h1
                lang={contentLang}
                className={cn("truncate text-base font-bold", !isDriving && "font-[family-name:var(--font-jakarta)]")}
                style={{ color: primaryColor }}
              >
                {localize(attempt.quiz.title, contentLocale)}
              </h1>
              <p lang={contentLang} className={cn("truncate text-xs", isDriving ? "text-slate-500" : "text-kd-text-muted")}>
                {localize(attempt.quiz.course.title, contentLocale)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium",
                isDriving
                  ? "border-slate-200 bg-white text-slate-600"
                  : "border-kd-border bg-kd-surface text-kd-text-muted",
              )}
            >
              {online ? (
                <Cloud className="size-3.5" style={{ color: primaryColor }} />
              ) : (
                <CloudOff className="size-3.5" />
              )}
              {isAuthed
                ? t("student.signedIn")
                : !online
                  ? t("student.savedLocally")
                  : syncing
                    ? t("student.syncing")
                    : t("student.synced")}
            </span>
            {quizLanguages.length > 1 ? (
              <LanguageSwitcher value={contentLocale} onChange={handleContentLocaleChange} languages={quizLanguages} />
            ) : (
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase",
                  isDriving
                    ? "border-slate-200 bg-slate-50 text-slate-600"
                    : "border-kd-border bg-kd-surface-alt text-kd-text-muted",
                )}
              >
                {contentLocale}
              </span>
            )}
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-sm font-semibold tabular-nums",
                timerClass,
                isUrgent && "motion-safe:animate-pulse",
              )}
            >
              <Clock className="size-3.5" />
              {isActive ? formatTime() : `${formatTime()} ⏸`}
            </span>
            {violationCount > 0 && (
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold",
                  isDriving ? "border-red-200 bg-red-50 text-red-700" : "border-kd-live/25 bg-kd-live/10 text-kd-live",
                )}
              >
                {t("student.violations").replace("{count}", String(violationCount))}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Mobile header */}
      <header
        className={cn(
          "sticky top-0 z-10 border-b lg:hidden",
          isDriving ? "border-slate-200/80 bg-white" : "border-kd-border bg-kd-surface",
        )}
      >
        <div className={cn("flex items-center gap-2 py-2.5", isDriving ? "px-3" : "public-container")}>
          <button
            type="button"
            onClick={() => router.push(publicQuizLanguageHref(quizId, contentLang ?? "en"))}
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full",
              isDriving ? "text-slate-600 hover:bg-slate-100" : "text-kd-text-muted hover:bg-kd-surface-alt",
            )}
            aria-label="Back"
          >
            <ArrowLeft className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <BrandLogo className="h-6 w-auto" priority />
            <p className={cn("truncate text-[11px]", isDriving ? "text-slate-500" : "text-kd-text-muted")}>
              {t("student.answeredOf")
                .replace("{answered}", String(answeredCount))
                .replace("{total}", String(questions.length))}
            </p>
          </div>
          {quizLanguages.length > 1 ? (
            <LanguageSwitcher
              value={contentLocale}
              onChange={handleContentLocaleChange}
              languages={quizLanguages}
              showIcon={false}
            />
          ) : (
            <span
              className={cn(
                "inline-flex h-8 shrink-0 items-center rounded-full border px-2.5 text-[11px] font-semibold uppercase",
                isDriving
                  ? "border-slate-200 bg-slate-50 text-slate-600"
                  : "border-kd-border bg-kd-surface-alt text-kd-text-muted",
              )}
            >
              {contentLocale}
            </span>
          )}
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums",
              timerClass,
            )}
          >
            <Clock className="size-3.5" />
            {isActive ? formatTime() : `${formatTime()} ⏸`}
          </span>
        </div>
        <div className={cn("pb-2", isDriving ? "px-3" : "public-container")}>
          <Progress
            value={progressPercent}
            className={cn("h-1.5", isDriving ? "[&>div]:bg-[#1563b8]" : "[&>div]:bg-kd-primary")}
          />
        </div>
        {(!online || violationCount > 0) && (
          <div className={cn("flex flex-wrap items-center gap-1.5 pb-2", isDriving ? "px-3" : "public-container")}>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-medium",
                isDriving
                  ? "border-slate-200 bg-white text-slate-600"
                  : "border-kd-border bg-kd-surface text-kd-text-muted",
              )}
            >
              {online ? <Cloud className="size-3" style={{ color: primaryColor }} /> : <CloudOff className="size-3" />}
              {isAuthed
                ? t("student.signedIn")
                : !online
                  ? t("student.savedLocally")
                  : syncing
                    ? t("student.syncing")
                    : t("student.synced")}
            </span>
            {violationCount > 0 && (
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2 py-1 text-[10px] font-semibold",
                  isDriving ? "border-red-200 bg-red-50 text-red-700" : "border-kd-live/25 bg-kd-live/10 text-kd-live",
                )}
              >
                {t("student.violations").replace("{count}", String(violationCount))}
              </span>
            )}
          </div>
        )}
      </header>

      <div
        className={cn(
          "grid gap-6 py-5 lg:grid-cols-[minmax(0,1fr)_280px] lg:py-8",
          isDriving ? "mx-auto max-w-7xl px-4 md:px-6" : "public-container",
        )}
      >
        <main className={cn("flex min-w-0 flex-col gap-4 lg:pb-6", useExpandableMobileNav ? "pb-24" : "pb-28")}>
          {/* Desktop progress card */}
          <div
            className={cn(
              "hidden rounded-2xl border p-4 shadow-sm lg:block",
              isDriving ? "border-slate-200/80 bg-white" : "border-kd-border bg-kd-surface",
            )}
          >
            <div className="mb-3 flex items-center gap-3">
              <span
                className="flex size-9 items-center justify-center rounded-xl"
                style={{ background: softColor, color: primaryColor }}
              >
                <LayoutGrid className="size-4" />
              </span>
              <div>
                <p className={cn("text-sm font-bold", isDriving ? "text-slate-800" : "text-kd-text")}>
                  {t("student.currentProgress")}
                </p>
                <p className={cn("text-xs", isDriving ? "text-slate-500" : "text-kd-text-muted")}>
                  {t("student.answeredOfQuestions")
                    .replace("{answered}", String(answeredCount))
                    .replace("{total}", String(questions.length))}
                </p>
              </div>
            </div>
            <Progress
              value={progressPercent}
              className={cn("h-2", isDriving ? "[&>div]:bg-[#1563b8]" : "[&>div]:bg-kd-primary")}
            />
          </div>

          {(() => {
            const renderQuestionCard = (question: (typeof questions)[number], index: number) => {
              const selected = answers[question.id];
              const isAnswered = isQuestionAnswered(question);
              const isFocused = focusedQuestionId === question.id;
              return (
                <section
                  key={question.id}
                  id={`question-${question.id}`}
                  lang={contentLang}
                  className={cn(
                    "scroll-mt-24 rounded-2xl border border-l-[3px] p-5 transition lg:scroll-mt-28",
                    isDriving
                      ? "border-slate-200/80 border-l-[#1563b8] bg-white shadow-sm"
                      : "border-kd-border border-l-kd-primary bg-kd-surface",
                    isFocused &&
                      (isDriving
                        ? "ring-2 ring-[#1563b8]/25 ring-offset-2"
                        : "ring-2 ring-kd-primary/25 ring-offset-2 ring-offset-kd-bg"),
                    isAnswered && (isDriving ? "bg-[#f7faff]" : "bg-kd-surface-alt"),
                  )}
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-xs font-bold",
                          isDriving ? "bg-[#eef6ff] text-[#1563b8]" : "bg-kd-surface-alt text-kd-primary",
                        )}
                      >
                        Q{index + 1}
                      </span>
                      <span
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide",
                          isDriving ? "bg-slate-100 text-slate-500" : "bg-kd-surface-alt text-kd-text-muted",
                        )}
                      >
                        {question.type.replace("_", " ")}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 text-xs font-medium",
                        isDriving ? "text-slate-500" : "text-kd-text-muted",
                      )}
                    >
                      {Number(question.points).toFixed(1)} {t("student.pointsFull")}
                    </span>
                  </div>
                  <QuestionPrompt
                    question={question}
                    locale={contentLocale}
                    className={cn(
                      "mb-4 [&_p]:text-base [&_p]:font-semibold md:[&_p]:text-lg",
                      isDriving ? "[&_p]:text-slate-900" : "[&_p]:text-kd-text",
                    )}
                  />
                  <QuestionAnswerInput
                    question={question}
                    locale={contentLocale}
                    value={selected ?? {}}
                    onChange={(next) => handleAnswer(question.id, next)}
                    disabled={submitting}
                    appearance={isDriving ? "exam" : "default"}
                  />
                </section>
              );
            };

            if (!hasInstructionSections) {
              return questions.map((question, index) => renderQuestionCard(question, index));
            }

            const indexById = new Map(questions.map((q, i) => [q.id, i]));
            const sectionedIds = new Set(quizSections.flatMap((s) => (s.questions ?? []).map((q) => q.id)));
            const ungrouped = questions.filter((q) => !sectionedIds.has(q.id));

            return (
              <>
                {ungrouped.map((question) => renderQuestionCard(question, indexById.get(question.id) ?? 0))}
                {quizSections.map((section, sectionIndex) => {
                  const sectionQuestions = section.questions ?? [];
                  if (sectionQuestions.length === 0) return null;
                  const instruction = localize(section.instruction, contentLocale);
                  return (
                    <div
                      key={section.id}
                      className={cn(
                        "space-y-3 rounded-3xl border p-3 sm:p-4",
                        isDriving ? "border-slate-200/90 bg-[#eef6ff]/40" : "border-kd-border bg-kd-surface-alt",
                      )}
                    >
                      <div
                        className={cn(
                          "rounded-2xl border px-4 py-3.5 shadow-sm",
                          isDriving ? "border-[#1563b8]/20 bg-white" : "border-kd-border bg-kd-surface",
                        )}
                      >
                        <p
                          className={cn(
                            "text-[11px] font-bold uppercase tracking-wide",
                            isDriving ? "text-[#1563b8]" : "text-kd-primary",
                          )}
                        >
                          Section {sectionIndex + 1}
                        </p>
                        <p
                          lang={contentLang}
                          className={cn(
                            "mt-1.5 whitespace-pre-wrap text-sm font-semibold leading-relaxed md:text-[15px]",
                            isDriving ? "text-slate-800" : "text-kd-text",
                          )}
                        >
                          {instruction}
                        </p>
                      </div>
                      <div className="flex flex-col gap-3">
                        {sectionQuestions.map((question) =>
                          renderQuestionCard(question, indexById.get(question.id) ?? 0),
                        )}
                      </div>
                    </div>
                  );
                })}
              </>
            );
          })()}
        </main>

        {/* Desktop sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 flex max-h-[calc(100dvh-7rem)] flex-col gap-4">
            <div
              className={cn(
                "flex min-h-0 flex-1 flex-col rounded-2xl border p-5 shadow-sm",
                isDriving ? "border-slate-200/80 bg-white" : "border-kd-border bg-kd-surface",
              )}
            >
              <div className="mb-1 shrink-0 flex items-center gap-2">
                <LayoutGrid className="size-4" style={{ color: primaryColor }} />
                <p className={cn("text-sm font-bold", isDriving ? "text-slate-900" : "text-kd-text")}>
                  {t("student.questionNavigator")}
                </p>
              </div>
              <p className={cn("mb-4 shrink-0 text-xs", isDriving ? "text-slate-500" : "text-kd-text-muted")}>
                {unansweredCount > 0
                  ? t("student.questionsRemaining").replace("{count}", String(unansweredCount))
                  : t("student.allQuestionsAnswered")}
              </p>
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">{questionNavButtons({ cols: "grid-cols-5" })}</div>

              <div className={cn("mt-4 shrink-0 border-t pt-4", isDriving ? "border-slate-100" : "border-kd-border")}>
                {submitDialog(
                  <Button
                    variant="brand"
                    size="lg"
                    disabled={submitting}
                    className={cn("w-full gap-2 font-bold", actionClass)}
                  >
                    {submitting ? (
                      <>
                        <Spinner className="size-4" />
                        {t("student.submitting")}
                      </>
                    ) : (
                      <>
                        {t("student.submitQuiz")}
                        <ArrowRight className="size-4" />
                      </>
                    )}
                  </Button>,
                )}
              </div>
            </div>

            <div
              className={cn(
                "flex shrink-0 gap-3 rounded-2xl border p-4",
                isDriving ? "border-[#cfe3f0] bg-[#eef6fb]" : "border-kd-border bg-kd-surface-alt",
              )}
            >
              <Lightbulb className={cn("mt-0.5 size-5 shrink-0", isDriving ? "text-[#1563b8]" : "text-kd-primary")} />
              <p className={cn("text-xs leading-relaxed", isDriving ? "text-slate-600" : "text-kd-text-muted")}>
                <span className={cn("font-bold", isDriving ? "text-slate-800" : "text-kd-text")}>
                  {t("student.quickTipTitle")}{" "}
                </span>
                {t("student.quickTipBody")}
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile / tablet navigator */}
      <div className="fixed inset-x-0 bottom-0 z-20 lg:hidden">
        {useExpandableMobileNav && mobileNavOpen && (
          <button
            type="button"
            aria-label="Close question navigator"
            className="absolute inset-x-0 bottom-full h-[100dvh] bg-black/30"
            onClick={() => setMobileNavOpen(false)}
          />
        )}

        <div className={cn("shadow-[0_-10px_40px_rgba(15,23,42,0.12)]", isDriving ? "bg-white" : "bg-kd-surface")}>
          {useExpandableMobileNav ? (
            <>
              <div
                className={cn(
                  "overflow-hidden transition-[max-height] duration-300 ease-out",
                  mobileNavOpen ? "max-h-[70dvh]" : "max-h-0",
                )}
              >
                <div className="max-h-[70dvh] overflow-y-auto rounded-t-2xl px-4 pb-3 pt-2">
                  <div
                    className={cn("mx-auto mb-3 h-1 w-10 rounded-full", isDriving ? "bg-slate-300" : "bg-kd-border")}
                  />
                  <div className="mb-4 flex items-center justify-between">
                    <p className={cn("text-base font-bold", isDriving ? "text-slate-900" : "text-kd-text")}>
                      {t("student.questionNavigator")}
                    </p>
                    <button
                      type="button"
                      onClick={() => setMobileNavOpen(false)}
                      className={cn(
                        "flex size-8 items-center justify-center rounded-full",
                        isDriving ? "text-slate-500 hover:bg-slate-100" : "text-kd-text-muted hover:bg-kd-surface-alt",
                      )}
                      aria-label="Close"
                    >
                      <X className="size-5" />
                    </button>
                  </div>
                  {questionNavButtons({
                    cols: "grid-cols-5",
                    onPick: (id) => scrollToQuestion(id, { closeMobileNav: true }),
                  })}
                  <div className="mt-5 pb-1">
                    {submitDialog(
                      <Button
                        variant="brand"
                        size="lg"
                        disabled={submitting}
                        className={cn("w-full font-bold", actionClass)}
                      >
                        {submitting ? <Spinner className="size-4" /> : t("student.submitQuiz")}
                      </Button>,
                    )}
                  </div>
                </div>
              </div>

              {!mobileNavOpen && (
                <div className="flex items-center gap-2 px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(true)}
                    className={cn(
                      "flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 py-2.5 text-left",
                      isDriving ? "bg-[#eef6ff]" : "bg-kd-surface-alt",
                    )}
                    aria-expanded={false}
                  >
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full",
                        isDriving ? "text-white" : "text-kd-primary-fg",
                      )}
                      style={{ background: primaryColor }}
                    >
                      <ChevronUp className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "block truncate text-sm font-bold",
                          isDriving ? "text-slate-900" : "text-kd-text",
                        )}
                      >
                        {t("student.questionNavigator")}
                      </span>
                      <span
                        className={cn(
                          "block truncate text-[11px]",
                          isDriving ? "text-slate-500" : "text-kd-text-muted",
                        )}
                      >
                        {answeredCount}/{questions.length} {t("student.answered").toLowerCase()}
                        {unansweredCount > 0
                          ? ` · ${t("student.leftCount").replace("{count}", String(unansweredCount))}`
                          : ""}
                      </span>
                    </span>
                  </button>
                  {submitDialog(
                    <Button
                      variant="brand"
                      size="lg"
                      disabled={submitting}
                      className={cn("shrink-0 font-bold", actionClass)}
                    >
                      {submitting ? <Spinner className="size-4" /> : t("student.submit")}
                    </Button>,
                  )}
                </div>
              )}
            </>
          ) : (
            <div
              className={cn(
                "flex items-center gap-3 border-t p-3",
                isDriving ? "border-slate-200" : "border-kd-border",
              )}
            >
              <div className="min-w-0 flex-1">
                <p
                  className={cn("mb-1.5 text-[11px] font-medium", isDriving ? "text-slate-500" : "text-kd-text-muted")}
                >
                  {t("student.tapANumber")
                    .replace("{answered}", String(answeredCount))
                    .replace("{total}", String(questions.length))}
                </p>
                <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                  {questions.map((q, index) => {
                    const answered = isQuestionAnswered(q);
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => scrollToQuestion(q.id)}
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-semibold",
                          answered ? currentNumberClass : otherNumberClass,
                        )}
                      >
                        {answered ? <CheckCircle2 className="size-3.5" /> : index + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
              {submitDialog(
                <Button
                  variant="brand"
                  size="lg"
                  disabled={submitting}
                  className={cn("shrink-0 font-bold", actionClass)}
                >
                  {submitting ? <Spinner className="size-4" /> : t("student.submit")}
                </Button>,
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
