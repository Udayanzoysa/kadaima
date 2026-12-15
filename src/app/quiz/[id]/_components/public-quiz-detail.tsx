"use client";

import { useCallback, useEffect, useState } from "react";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";

import { Clock3, Lock, Play, UserRound } from "lucide-react";
import { toast } from "sonner";

import { GoogleButton } from "@/app/(main)/auth/_components/social-auth/google-button";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { PublicCenteredError } from "@/components/site/public-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichHtml } from "@/components/ui/rich-text-editor";
import { Spinner } from "@/components/ui/spinner";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { usePublicQuizTranslation } from "@/hooks/use-public-quiz-translation";
import { deleteClientCookie, getClientCookie } from "@/lib/cookie.client";
import { clearGuestLead, ensureGuestSessionId, getOrCreateGuestLead, saveGuestLead } from "@/lib/guest-session";
import { LOCALES } from "@/lib/i18n";
import { PUBLIC_HERO_GLOW_CLASS, PUBLIC_HERO_GRADIENT_CLASS } from "@/lib/public-brand";
import { courseKindFromTitle } from "@/lib/public-catalog";
import { cn } from "@/lib/utils";
import { type LocalizedText, localize, type SupportedLocale } from "@/types/quiz";

import { PublicQuizShell } from "../../_components/public-quiz-shell";

const QuizUnlockModal = dynamic(() => import("../../_components/quiz-unlock-modal").then((m) => m.QuizUnlockModal), {
  ssr: false,
});

export interface PublicQuizDetailData {
  id: string;
  language?: SupportedLocale;
  languages?: SupportedLocale[];
  title: LocalizedText;
  description: LocalizedText | null;
  durationMinutes: number;
  passingScorePercentage: number;
  maxAttempts?: number;
  requiresUnlock?: boolean;
  priceLkr?: number | null;
  unlocked?: boolean;
  course: { id: string; title: LocalizedText | string };
  module?: { id: string; title: LocalizedText | string } | null;
  questions: { id: string }[];
}

interface AuthUser {
  id: string;
  email: string;
  name: string;
  phoneNumber?: string | null;
  school?: string | null;
}

const SL_MOBILE = /^07\d{8}$/;

type PublicQuizDetailProps = {
  initialQuiz?: PublicQuizDetailData | null;
  contentLanguage?: SupportedLocale;
  languageLinks?: Partial<Record<SupportedLocale, string>>;
};

export function PublicQuizDetail({ initialQuiz = null, contentLanguage, languageLinks }: PublicQuizDetailProps = {}) {
  const params = useParams<{ id: string }>();
  const quizId = params.id;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, t: translateSite } = useI18n();
  const t = usePublicQuizTranslation(contentLanguage, translateSite);
  const quizLocale = contentLanguage ?? locale;
  const takeHref = `/quiz/${quizId}/take${contentLanguage ? `?lang=${contentLanguage}` : ""}`;

  const [quiz, setQuiz] = useState<PublicQuizDetailData | null>(initialQuiz);
  const [loading, setLoading] = useState(!initialQuiz);
  const [authChecking, setAuthChecking] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

  const [studentName, setStudentName] = useState("");
  const [school, setSchool] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");

  const loadQuiz = useCallback(
    async (userId?: string | null) => {
      const guestSessionId = ensureGuestSessionId();
      const userQ = userId ? `&userId=${encodeURIComponent(userId)}` : "";
      const res = await fetch(
        `${APP_CONFIG.apiUrl}/public/quizzes/${quizId}?guestSessionId=${encodeURIComponent(guestSessionId)}${userQ}`,
      );
      if (!res.ok) throw new Error("Quiz not found or not published.");
      setQuiz(await res.json());
    },
    [quizId],
  );

  const refreshAuthUser = useCallback(async (): Promise<AuthUser | null> => {
    const token = getClientCookie("session_token");
    if (!token) {
      setAuthUser(null);
      const lead = getOrCreateGuestLead();
      if (lead?.studentName) {
        setStudentName(lead.studentName);
        setSchool(lead.school);
        setMobileNumber(lead.mobileNumber);
        setEmail(lead.email ?? "");
      }
      return null;
    }

    try {
      const res = await fetch(`${APP_CONFIG.apiUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        deleteClientCookie("session_token");
        setAuthUser(null);
        return null;
      }
      const me = (await res.json()) as AuthUser;
      setAuthUser(me);
      // Logged-in users should not reuse stale guest lead cookies/details.
      clearGuestLead();
      return me;
    } catch {
      deleteClientCookie("session_token");
      setAuthUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await refreshAuthUser();
      setAuthChecking(false);
    })();
  }, [refreshAuthUser]);

  const handleGoogleSignedIn = async () => {
    const me = await refreshAuthUser();
    try {
      await loadQuiz(me?.id);
    } catch {
      /* ignore — quiz was already loaded */
    }
    toast.success(t("public.readyToStart"));
  };

  const paymentParam = searchParams.get("payment");
  const initialQuizId = initialQuiz?.id;

  useEffect(() => {
    if (authChecking) return;
    const hasPersonalContext = Boolean(authUser?.id || getOrCreateGuestLead()?.guestSessionId || paymentParam);
    if (initialQuizId && initialQuizId === quizId && !hasPersonalContext) {
      setLoading(false);
      return;
    }

    void (async () => {
      try {
        await loadQuiz(authUser?.id);
        if (paymentParam === "return") {
          toast.message("If you completed payment, unlock should update shortly.");
          await loadQuiz(authUser?.id);
        }
        if (paymentParam === "cancel") {
          toast.message("Payment cancelled.");
        }
      } catch (err) {
        if (!initialQuizId) {
          setError(err instanceof Error ? err.message : "Could not load quiz.");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [quizId, authChecking, authUser?.id, initialQuizId, loadQuiz, paymentParam]);

  const locked = Boolean(quiz?.requiresUnlock) && quiz?.unlocked !== true;

  const startAsLoggedIn = async () => {
    if (locked) {
      setUnlockOpen(true);
      return;
    }
    const token = getClientCookie("session_token");
    if (!token || !authUser) {
      toast.error(t("public.pleaseLogInAgain"));
      deleteClientCookie("session_token");
      setAuthUser(null);
      return;
    }

    setStarting(true);
    try {
      const res = await fetch(`${APP_CONFIG.apiUrl}/quizzes/${quizId}/attempts`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        if (res.status === 401) {
          deleteClientCookie("session_token");
          setAuthUser(null);
          throw new Error(t("public.sessionExpired"));
        }
        throw new Error(body?.message || t("public.couldNotStart"));
      }
      const attempt = await res.json();
      sessionStorage.setItem(`auth_attempt_${quizId}`, attempt.id);
      sessionStorage.removeItem(`guest_attempt_${quizId}`);
      router.push(takeHref);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("public.couldNotStart"));
      setStarting(false);
    }
  };

  const startQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) {
      setUnlockOpen(true);
      return;
    }
    if (!studentName.trim() || !school.trim()) {
      toast.error(t("public.nameSchoolRequired"));
      return;
    }
    if (!SL_MOBILE.test(mobileNumber.trim())) {
      toast.error(t("public.invalidMobile"));
      return;
    }

    setStarting(true);
    try {
      const lead = saveGuestLead({
        studentName: studentName.trim(),
        school: school.trim(),
        mobileNumber: mobileNumber.trim(),
        email: email.trim() || undefined,
      });

      const res = await fetch(`${APP_CONFIG.apiUrl}/public/quizzes/${quizId}/guest-attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestSessionId: lead.guestSessionId,
          studentName: lead.studentName,
          school: lead.school,
          mobileNumber: lead.mobileNumber,
          email: lead.email,
          userId: authUser?.id,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || t("public.couldNotStart"));
      }

      const attempt = await res.json();
      sessionStorage.setItem(`guest_attempt_${quizId}`, attempt.id);
      sessionStorage.removeItem(`auth_attempt_${quizId}`);
      router.push(takeHref);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("public.couldNotStart"));
      setStarting(false);
    }
  };

  const isDriving = courseKindFromTitle(quiz?.course?.title) === "driving";

  if (loading) {
    return (
      <PublicQuizShell legacyTheme={isDriving}>
        <PublicContentSkeleton variant="detail" className="flex-1 py-8" />
      </PublicQuizShell>
    );
  }

  if (error || !quiz) {
    return (
      <PublicQuizShell legacyTheme={isDriving}>
        <PublicCenteredError
          className={cn(!isDriving && "[&_p]:text-kd-text-muted [&_svg]:text-kd-primary")}
          message={error ?? t("public.quizNotFound")}
          backLabel={t("public.backToQuizzes")}
        />
      </PublicQuizShell>
    );
  }

  const courseTitle = localize(quiz.course.title, quizLocale);
  const moduleTitle = localize(quiz.module?.title, quizLocale);
  const description = localize(quiz.description, quizLocale);
  const headingClass = isDriving
    ? "font-[family-name:var(--font-outfit)] text-slate-900"
    : "font-[family-name:var(--font-jakarta)] text-kd-text";
  const surfaceClass = isDriving ? "border-slate-200 bg-white shadow-sm" : "border-kd-border bg-kd-surface";
  const mutedClass = isDriving ? "text-slate-500" : "text-kd-text-muted";
  const actionClass =
    !isDriving &&
    "h-11 rounded-lg bg-kd-primary px-5 text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/40";
  const fieldClass = isDriving ? "rounded-xl" : "h-11 rounded-lg border-kd-border bg-kd-bg";

  return (
    <PublicQuizShell legacyTheme={isDriving}>
      <main
        className={
          isDriving
            ? "mx-auto w-full min-w-0 max-w-3xl flex-1 px-3 py-4 sm:px-4 sm:py-6 md:px-6 md:py-8"
            : "public-container flex-1 py-5 sm:py-7"
        }
      >
        <p lang={contentLanguage} className={cn("mb-4 text-sm", mutedClass)}>
          {courseTitle}
          {moduleTitle ? (
            <>
              {" · "}
              <span className={cn("font-medium", isDriving ? "text-slate-800" : "text-kd-text")}>{moduleTitle}</span>
            </>
          ) : null}
        </p>

        {languageLinks && (
          <nav aria-label={t("customer.changeLanguage")} className="mb-4 flex flex-wrap gap-2">
            {LOCALES.map(({ code, label }) => {
              const href = languageLinks[code];
              if (!href) return null;
              const active = code === contentLanguage;
              return (
                <Link
                  key={code}
                  href={href}
                  hrefLang={code}
                  lang={code}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-9 items-center rounded-lg border border-kd-border px-3 py-1.5 font-medium text-sm focus-visible:outline-2 focus-visible:outline-kd-primary focus-visible:outline-offset-2",
                    active ? "bg-kd-primary text-kd-primary-fg" : "bg-kd-surface text-kd-text hover:bg-kd-surface-alt",
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        )}

        <section
          className={
            isDriving
              ? cn("relative overflow-hidden rounded-3xl p-6 text-white md:p-8", PUBLIC_HERO_GRADIENT_CLASS)
              : "rounded-2xl border border-kd-border bg-kd-surface px-4 py-5 sm:px-7 sm:py-7 lg:px-10 lg:py-8"
          }
        >
          {isDriving ? <div aria-hidden className={PUBLIC_HERO_GLOW_CLASS} /> : null}
          {locked ? (
            <span
              className={cn(
                "relative inline-flex px-3 py-1 text-[11px] font-semibold",
                isDriving
                  ? "rounded-full bg-white/90 text-[#1563b8]"
                  : "rounded-md border border-kd-border bg-kd-surface-alt text-kd-primary",
              )}
            >
              {t("public.premium").replace("{price}", Number(quiz.priceLkr ?? 0).toFixed(0))}
            </span>
          ) : (
            <span
              className={cn(
                "relative inline-flex px-3 py-1 text-[11px] font-semibold",
                isDriving
                  ? "rounded-full bg-white/15 text-white ring-1 ring-white/25"
                  : "rounded-md border border-kd-border bg-kd-surface-alt text-kd-primary",
              )}
            >
              {t("public.featureEvent")}
            </span>
          )}
          <h1
            lang={contentLanguage}
            className={cn(
              "relative mt-4 text-2xl leading-tight",
              isDriving
                ? "font-[family-name:var(--font-outfit)] font-extrabold md:text-3xl"
                : "font-[family-name:var(--font-jakarta)] font-bold tracking-tight text-kd-text sm:text-3xl lg:text-4xl",
            )}
          >
            {localize(quiz.title, quizLocale)}
          </h1>
          <div
            className={cn(
              "relative mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm",
              isDriving ? "gap-y-4 text-white/90" : "text-kd-text-muted",
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="size-4" />
              {t("public.mins").replace("{count}", String(quiz.durationMinutes))}
            </span>
            <span>{t("public.questionsCount").replace("{count}", String(quiz.questions?.length ?? 0))}</span>
            <span>
              {(quiz.maxAttempts ?? 1) === 1
                ? t("public.oneAttempt")
                : t("public.upToAttempts").replace("{count}", String(quiz.maxAttempts))}
            </span>
            <span>{t("public.passPercent").replace("{percent}", String(quiz.passingScorePercentage))}</span>
          </div>
        </section>

        {description && (
          <section className={cn("mt-5 rounded-2xl border p-5", surfaceClass)}>
            <h2 className={cn("text-sm font-semibold", headingClass)}>{t("public.description")}</h2>
            <div lang={contentLanguage} className={cn("mt-2 text-sm", isDriving ? "text-slate-600" : "text-kd-text-muted")}>
              <RichHtml
                html={description}
                className={
                  isDriving
                    ? "prose-slate prose-headings:text-slate-900"
                    : "[&_a]:text-kd-primary [&_p]:text-kd-text-muted [&_strong]:text-kd-text"
                }
              />
            </div>
          </section>
        )}

        {locked ? (
          <section className={cn("mt-5 rounded-2xl border p-5 text-center md:p-6", surfaceClass)}>
            <Lock className={cn("mx-auto size-8", isDriving ? "text-slate-400" : "text-kd-primary")} />
            <h2 className={cn("mt-3 text-lg font-bold", headingClass)}>{t("public.unlockToAttempt")}</h2>
            <p className={cn("mt-1 text-sm", mutedClass)}>{t("public.unlockHint")}</p>
            <Button
              variant="brand"
              size="lg"
              className={cn("mt-5 w-full font-semibold sm:w-auto", actionClass)}
              onClick={() => setUnlockOpen(true)}
            >
              <Lock className="size-4" />
              {t("public.unlockPrice").replace("{price}", Number(quiz.priceLkr ?? 0).toFixed(0))}
            </Button>
          </section>
        ) : authUser ? (
          <section className={cn("mt-5 rounded-2xl border p-5 md:p-6", surfaceClass)}>
            <div className="mx-auto flex max-w-md flex-col items-center text-center">
              <span
                className={cn(
                  "flex size-12 items-center justify-center rounded-full",
                  isDriving ? "bg-[#eef6ff] text-[#1563b8]" : "bg-kd-surface-alt text-kd-primary",
                )}
              >
                <UserRound className="size-6" />
              </span>
              <h2 className={cn("mt-3 text-lg font-bold", headingClass)}>{t("public.readyToStart")}</h2>
              <p className={cn("mt-1 text-sm", mutedClass)}>
                {t("public.signedInAs")}{" "}
                <span className={cn("font-semibold", isDriving ? "text-slate-800" : "text-kd-text")}>
                  {authUser.name}
                </span>
                {authUser.email ? (
                  <>
                    {" "}
                    · <span className={isDriving ? "text-slate-600" : "text-kd-text-muted"}>{authUser.email}</span>
                  </>
                ) : null}
              </p>
              <p className={cn("mt-2 text-xs", isDriving ? "text-slate-400" : mutedClass)}>
                {t("public.accountDetailsHint")}
              </p>
              <Button
                variant="brand"
                size="lg"
                disabled={starting}
                onClick={() => void startAsLoggedIn()}
                className={cn("mt-5 w-full font-bold", actionClass)}
              >
                {starting ? (
                  <>
                    <Spinner className="size-4" />
                    {t("public.starting")}
                  </>
                ) : (
                  <>
                    {t("public.startNow")}
                    <Play className="size-4 fill-current" />
                  </>
                )}
              </Button>
            </div>
          </section>
        ) : (
          <section className={cn("mt-5 rounded-2xl border p-5 md:p-6", surfaceClass)}>
            <h2 className={cn("text-center text-lg font-bold", headingClass)}>{t("public.enterDetails")}</h2>
            <p className={cn("mt-1 text-center text-sm", mutedClass)}>
              {t("public.noPasswordNeeded")}{" "}
              <Link
                href="/login"
                className={cn("font-medium hover:underline", isDriving ? "text-[#1563b8]" : "text-kd-primary")}
              >
                {t("public.alreadyHaveAccount")}
              </Link>
            </p>

            <form onSubmit={startQuiz} className="mx-auto mt-6 grid max-w-md gap-4">
              <div className="grid gap-2">
                <Label htmlFor="studentName">{t("public.fullName")}</Label>
                <Input
                  id="studentName"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder={t("public.fullNamePlaceholder")}
                  required
                  className={fieldClass}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="school">{t("public.school")}</Label>
                <Input
                  id="school"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder={t("public.schoolPlaceholder")}
                  required
                  className={fieldClass}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="mobile">{t("public.mobile")}</Label>
                <Input
                  id="mobile"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="07XXXXXXXX"
                  inputMode="numeric"
                  required
                  className={fieldClass}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">{t("public.emailOptional")}</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={fieldClass}
                />
              </div>

              <Button
                type="submit"
                variant="brand"
                size="lg"
                disabled={starting}
                className={cn("mt-2 w-full font-bold", actionClass)}
              >
                {starting ? (
                  <>
                    <Spinner className="size-4" />
                    {t("public.starting")}
                  </>
                ) : (
                  <>
                    {t("public.startNow")}
                    <Play className="size-4 fill-current" />
                  </>
                )}
              </Button>
            </form>

            <div className="mx-auto mt-4 grid max-w-md gap-4">
              <div
                className={cn(
                  "relative text-center text-xs after:absolute after:inset-0 after:top-1/2 after:border-t",
                  isDriving ? "text-slate-400 after:border-slate-200" : "text-kd-text-muted after:border-kd-border",
                )}
              >
                <span className={cn("relative z-10 px-2", isDriving ? "bg-white" : "bg-kd-surface")}>
                  {t("public.or")}
                </span>
              </div>

              <GoogleButton accountType="student" onSuccess={() => void handleGoogleSignedIn()} />
            </div>
          </section>
        )}
      </main>

      <QuizUnlockModal
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        quiz={{
          id: quiz.id,
          title: localize(quiz.title, quizLocale),
          priceLkr: quiz.priceLkr ?? null,
          legacyTheme: isDriving,
        }}
        onUnlocked={async (quizId) => {
          try {
            await loadQuiz(authUser?.id);
          } catch {
            /* ignore */
          }
          // Already on quiz page — refresh is enough; start stays unlocked.
          void quizId;
        }}
      />
    </PublicQuizShell>
  );
}
