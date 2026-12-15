"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";

import { FilterX, Play } from "lucide-react";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import type { UnlockQuizTarget } from "@/app/quiz/_components/quiz-unlock-modal";
import { PublicQuizCard } from "@/components/quiz/public-quiz-card";
import { PublicBreadcrumbs } from "@/components/site/public-breadcrumbs";
import { PublicCatalogSearch } from "@/components/site/public-catalog-search";
import { PublicEmptyState, PublicErrorBanner } from "@/components/site/public-feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { getClientCookie } from "@/lib/cookie.client";
import { ensureGuestSessionId, getOrCreateGuestLead } from "@/lib/guest-session";
import {
  courseKindFromTitle,
  courseSectionSubtitleKey,
  filterQuizzesByModule,
  plainFromHtml,
} from "@/lib/public-catalog";
import type { CatalogQuiz } from "@/lib/public-quizzes";
import { getTouristGuideCourseCover, getTouristGuideQuizCover } from "@/lib/tourist-guide-covers";
import { cn } from "@/lib/utils";
import { type LocalizedText, localize, mediaUrl } from "@/types/quiz";

const QuizUnlockModal = dynamic(
  () => import("@/app/quiz/_components/quiz-unlock-modal").then((m) => m.QuizUnlockModal),
  { ssr: false },
);

const drivingCoverSizes =
  "(min-width: 1280px) 459px, (min-width: 1024px) calc((100vw - 362px) / 2), (min-width: 640px) calc((100vw - 60px) / 2), calc(100vw - 32px)";
const courseCoverSizes =
  "(min-width: 1280px) 302px, (min-width: 1024px) calc((100vw - 362px) / 2), (min-width: 640px) calc((100vw - 60px) / 2), calc(100vw - 32px)";

function sectionSubtitle(kind: ReturnType<typeof courseKindFromTitle>, t: (key: string) => string): string {
  return t(courseSectionSubtitleKey(kind));
}

export function CourseQuizzesView({ courseId, initialQuizzes }: { courseId: string; initialQuizzes: CatalogQuiz[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, t } = useI18n();
  const [quizzes, setQuizzes] = useState<CatalogQuiz[]>(initialQuizzes);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inProgressByQuiz, setInProgressByQuiz] = useState<Record<string, boolean>>({});
  const [unlockTarget, setUnlockTarget] = useState<UnlockQuizTarget | null>(null);

  const moduleFromUrl = searchParams.get("module")?.trim() || "all";
  const [activeModuleId, setActiveModuleId] = useState<string | "all">(moduleFromUrl);

  useEffect(() => {
    setActiveModuleId(moduleFromUrl);
  }, [moduleFromUrl]);

  const courseTitle = useMemo(() => {
    const first = quizzes[0] ?? initialQuizzes[0];
    if (!first) return t("public.coursePageFallbackTitle");
    return localize(first.course.title as LocalizedText, locale as "en" | "si" | "ta");
  }, [quizzes, initialQuizzes, locale, t]);

  const kind = useMemo(() => {
    const first = quizzes[0] ?? initialQuizzes[0];
    return first ? courseKindFromTitle(first.course.title) : "other";
  }, [quizzes, initialQuizzes]);

  const modules = useMemo(() => {
    const map = new Map<string, string>();
    for (const quiz of quizzes) {
      if (!quiz.module?.id) continue;
      const title = localize(quiz.module.title as LocalizedText, locale as "en" | "si" | "ta");
      if (!map.has(quiz.module.id)) map.set(quiz.module.id, title);
    }
    return [...map.entries()].map(([id, title]) => ({ id, title }));
  }, [quizzes, locale]);

  const visibleQuizzes = useMemo(() => filterQuizzesByModule(quizzes, activeModuleId), [quizzes, activeModuleId]);

  const reloadQuizzes = useCallback(async () => {
    const guestSessionId = ensureGuestSessionId();
    let userId = "";
    const token = getClientCookie("session_token");
    if (token) {
      const meRes = await fetch(`${APP_CONFIG.apiUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (meRes.ok) {
        const me = await meRes.json();
        if (me?.id) userId = `&userId=${encodeURIComponent(me.id)}`;
      }
    }
    const res = await fetch(
      `${APP_CONFIG.apiUrl}/public/quizzes?courseId=${encodeURIComponent(courseId)}&guestSessionId=${encodeURIComponent(guestSessionId)}${userId}`,
    );
    if (!res.ok) throw new Error(t("public.courseLoadError"));
    setQuizzes((await res.json()) as CatalogQuiz[]);
  }, [courseId, t]);

  useEffect(() => {
    if (!getClientCookie("session_token") && !getOrCreateGuestLead()?.guestSessionId) return;

    let cancelled = false;
    let idleId: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const loadProgress = async () => {
      const token = getClientCookie("session_token");
      if (token) {
        const progressRes = await fetch(`${APP_CONFIG.apiUrl}/quizzes/me/in-progress`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (progressRes.ok) {
          const list = (await progressRes.json()) as Array<{ quizId: string }>;
          const map: Record<string, boolean> = {};
          for (const item of list) map[item.quizId] = true;
          if (!cancelled) setInProgressByQuiz(map);
          return;
        }
      }
      const lead = getOrCreateGuestLead();
      if (!lead) return;
      const progressRes = await fetch(
        `${APP_CONFIG.apiUrl}/public/quizzes/in-progress?guestSessionId=${encodeURIComponent(lead.guestSessionId)}`,
      );
      if (progressRes.ok) {
        const list = (await progressRes.json()) as Array<{ quizId: string }>;
        const map: Record<string, boolean> = {};
        for (const item of list) map[item.quizId] = true;
        if (!cancelled) setInProgressByQuiz(map);
      }
    };

    const refresh = async () => {
      try {
        await reloadQuizzes();
        if (!cancelled) await loadProgress();
      } catch {
        /* keep SSR list */
      }
    };

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(() => void refresh(), { timeout: 2500 });
    } else {
      timer = setTimeout(() => void refresh(), 400);
    }

    return () => {
      cancelled = true;
      if (idleId !== undefined && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [reloadQuizzes]);

  const setModuleFilter = (moduleId: string | "all") => {
    setActiveModuleId(moduleId);
    const params = new URLSearchParams(searchParams.toString());
    if (moduleId === "all") params.delete("module");
    else params.set("module", moduleId);
    const qs = params.toString();
    const path = `/quiz/course/${courseId}`;
    window.history.replaceState(null, "", qs ? `${path}?${qs}` : path);
  };

  const needsUnlock = (quiz: CatalogQuiz) => Boolean(quiz.requiresUnlock) && quiz.unlocked !== true;

  const startHref = (quiz: CatalogQuiz) => (inProgressByQuiz[quiz.id] ? `/quiz/${quiz.id}/take` : `/quiz/${quiz.id}`);

  const handlePrimary = (quiz: CatalogQuiz) => {
    if (needsUnlock(quiz)) {
      setUnlockTarget({
        id: quiz.id,
        title: localize(quiz.title, locale as "en" | "si" | "ta"),
        priceLkr: quiz.priceLkr ?? null,
        legacyTheme: kind === "driving",
      });
      return;
    }
    router.push(inProgressByQuiz[quiz.id] ? `/quiz/${quiz.id}/take` : `/quiz/${quiz.id}`);
  };

  const countLabel =
    quizzes.length === 1
      ? t("public.quizReadyOne")
      : t("public.quizzesReady").replace("{count}", String(quizzes.length));
  const isDriving = kind === "driving";
  const filterClass = "w-full rounded-lg px-2.5 py-2 text-left text-[13px] transition";
  const selectedFilter = isDriving
    ? "bg-[#eef6ff] font-semibold text-[#1563b8]"
    : "bg-kd-surface-alt font-semibold text-kd-primary";
  const unselectedFilter = isDriving
    ? "font-medium text-slate-700 hover:bg-slate-50"
    : "font-medium text-kd-text hover:bg-kd-surface-alt";

  const courseCover = getTouristGuideCourseCover(courseId);
  const courseHeading = (
    <>
      <h1
        className={cn(
          "break-words text-xl font-bold leading-[1.2] tracking-tight sm:text-3xl",
          isDriving
            ? "font-[family-name:var(--font-outfit)] text-[#123a6b]"
            : "font-[family-name:var(--font-jakarta)] text-kd-text",
        )}
      >
        {courseTitle}
      </h1>
      <p className={cn("mt-1 text-sm", isDriving ? "text-slate-600" : "text-kd-text-muted")}>
        {sectionSubtitle(kind, t)}
      </p>
      <p className={cn("mt-1 text-xs font-medium", isDriving ? "text-[#1563b8]" : "text-kd-primary")}>
        {countLabel}
      </p>
    </>
  );

  return (
    <PublicQuizShell activeNav="quiz" legacyTheme={isDriving} standardContainer>
      <main className="public-container flex-1 py-5 sm:py-7">
        <PublicBreadcrumbs
          className={cn(
            "mb-3",
            !isDriving && "[&_a]:text-kd-text-muted [&_a:hover]:text-kd-primary [&_[aria-current]]:text-kd-text",
          )}
          items={[
            { label: t("public.breadcrumbHome"), href: "/" },
            { label: t("public.breadcrumbQuizzes"), href: "/quiz" },
            { label: courseTitle },
          ]}
        />

        <header
          className={cn(
            "mb-5 rounded-[16px] border px-4 py-4 sm:mb-6 sm:px-7 sm:py-5",
            isDriving
              ? "border-[#DFE7F1] bg-white"
              : "border-kd-border bg-kd-surface",
          )}
        >
          {courseCover ? (
            <div className="grid items-center gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="min-w-0">{courseHeading}</div>
              <Image
                src={courseCover}
                alt=""
                width={1600}
                height={900}
                sizes="(min-width: 1024px) 360px, (min-width: 640px) calc(100vw - 104px), calc(100vw - 64px)"
                loading="eager"
                fetchPriority="high"
                className="h-auto w-full rounded-xl"
              />
            </div>
          ) : (
            courseHeading
          )}
        </header>

        <div className="flex flex-col gap-4 lg:flex-row lg:gap-5">
          <aside className="w-full shrink-0 space-y-3 lg:sticky lg:top-20 lg:w-[250px] lg:self-start">
            <PublicCatalogSearch
              inputClassName={cn(
                !isDriving &&
                  "h-11 rounded-lg border-kd-border bg-kd-surface text-kd-text placeholder:text-kd-text-muted focus:border-kd-primary focus:ring-kd-primary/30",
              )}
            />

            {modules.length > 0 ? (
              <nav
                aria-label={t("public.moduleNav")}
                className={cn(
                  "rounded-2xl border p-2",
                  isDriving ? "border-slate-200/80 bg-white shadow-sm" : "border-kd-border bg-kd-surface",
                )}
              >
                <p
                  className={cn(
                    "mb-1.5 px-2 pt-1 text-[10px] font-semibold tracking-[0.08em] uppercase",
                    isDriving ? "text-slate-600" : "text-kd-text-muted",
                  )}
                >
                  {t("public.moduleNav")}
                </p>
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => setModuleFilter("all")}
                    aria-pressed={activeModuleId === "all"}
                    className={cn(
                      "flex items-center",
                      filterClass,
                      isDriving && "rounded-xl",
                      activeModuleId === "all" ? selectedFilter : unselectedFilter,
                    )}
                  >
                    {t("public.allModules")}
                  </button>
                  {modules.map((mod) => (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => setModuleFilter(mod.id)}
                      aria-pressed={activeModuleId === mod.id}
                      className={cn(
                        "block",
                        filterClass,
                        isDriving && "rounded-xl",
                        activeModuleId === mod.id ? selectedFilter : unselectedFilter,
                      )}
                    >
                      {mod.title}
                    </button>
                  ))}
                </div>
                {activeModuleId !== "all" ? (
                  <button
                    type="button"
                    onClick={() => setModuleFilter("all")}
                    className={cn(
                      "mt-2 flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold transition",
                      isDriving
                        ? "rounded-xl bg-[#eef6ff] text-[#1563b8] hover:bg-[#dcebff]"
                        : "rounded-lg bg-kd-surface-alt text-kd-primary hover:text-kd-primary-hover",
                    )}
                  >
                    <FilterX className="size-3.5" />
                    {t("public.clearFilters")}
                  </button>
                ) : null}
              </nav>
            ) : null}
          </aside>

          <div className="min-w-0 flex-1">
            {loading ? (
              <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", !isDriving && "xl:grid-cols-3")}>
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton
                    key={i}
                    className={cn("h-28 w-full rounded-2xl", isDriving ? "bg-slate-200/70" : "bg-kd-surface-alt")}
                  />
                ))}
              </div>
            ) : null}

            {error ? (
              <PublicErrorBanner
                className="mb-4"
                message={error}
                onRetry={() => {
                  setLoading(true);
                  setError(null);
                  void reloadQuizzes()
                    .catch((err) => setError(err instanceof Error ? err.message : t("public.courseLoadError")))
                    .finally(() => setLoading(false));
                }}
                retryLabel={t("student.tryAgain")}
              />
            ) : null}

            {!loading && !error && visibleQuizzes.length === 0 ? (
              <PublicEmptyState
                className={cn(
                  !isDriving && "border-kd-border bg-kd-surface [&_p]:text-kd-text-muted [&_svg]:text-kd-text-muted",
                )}
                message={t("public.noQuizzesInModule")}
                icon={Play}
              />
            ) : null}

            {!loading && visibleQuizzes.length > 0 ? (
              <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", !isDriving && "xl:grid-cols-3")}>
                {visibleQuizzes.map((quiz, index) => {
                  const desc =
                    plainFromHtml(localize(quiz.description, locale as "en" | "si" | "ta")) ||
                    (quiz.module ? localize(quiz.module.title as LocalizedText, locale as "en" | "si" | "ta") : null) ||
                    t("public.cardFallbackDesc");
                  return (
                    <PublicQuizCard
                      key={quiz.id}
                      title={localize(quiz.title, locale as "en" | "si" | "ta")}
                      description={desc}
                      durationMinutes={quiz.durationMinutes}
                      questionCount={quiz._count.questions}
                      viewCount={quiz._count.attempts ?? 0}
                      coverImageUrl={
                        mediaUrl(quiz.coverImageUrl, APP_CONFIG.apiUrl) ?? getTouristGuideQuizCover(quiz.id)
                      }
                      coverSizes={isDriving ? drivingCoverSizes : courseCoverSizes}
                      prioritizeCover={isDriving && index === 0}
                      locked={needsUnlock(quiz)}
                      languages={quiz.languages}
                      language={quiz.language}
                      marketplace={!isDriving}
                      href={startHref(quiz)}
                      onPrimary={() => handlePrimary(quiz)}
                    />
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      </main>

      {unlockTarget ? (
        <QuizUnlockModal
          open
          onOpenChange={(open) => {
            if (!open) setUnlockTarget(null);
          }}
          quiz={unlockTarget}
          onUnlocked={async (quizId) => {
            try {
              await reloadQuizzes();
            } catch {
              /* ignore */
            }
            router.push(`/quiz/${quizId}`);
          }}
        />
      ) : null}
    </PublicQuizShell>
  );
}
