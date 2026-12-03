"use client";

import { useEffect, useMemo, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { CalendarDays, Clock, GraduationCap, User, Zap } from "lucide-react";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { PublicEmptyState } from "@/components/site/public-feedback";
import { StudentSessionDelivery } from "@/components/site/student-session-delivery";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/use-i18n";
import { fetchMyStudentTimetable } from "@/lib/classes-api";
import { getClientCookie } from "@/lib/cookie.client";
import { STUDENT_SESSION_TIME_ZONE, createStudentSessionFormatters, getColomboDateKey } from "@/lib/student-session-time";
import { cn } from "@/lib/utils";
import type { TimetableOccurrence } from "@/types/classes";
import { localize } from "@/types/quiz";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Modern Student Timetable View — matches high-fidelity Image 2 design.
 * Features Next 7/14/30 date filter pills, mini-calendar month date strip,
 * and horizontal session cards with date block, tags, and quick-join links.
 */
export function StudentTimetableView() {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [daysWindow, setDaysWindow] = useState<7 | 14 | 30>(14);
  const [loading, setLoading] = useState(true);
  const [occurrences, setOccurrences] = useState<TimetableOccurrence[]>([]);
  const [error, setError] = useState<string | null>(null);
  const formats = useMemo(() => createStudentSessionFormatters(locale), [locale]);

  useEffect(() => {
    if (!getClientCookie("session_token")) {
      router.push("/login");
      return;
    }
    const request = new AbortController();
    const loadTimetable = async () => {
      setLoading(true);
      setError(null);
      try {
        const from = new Date();
        const to = new Date(from.getTime() + daysWindow * DAY_MS);
        const res = await fetchMyStudentTimetable(from.toISOString(), to.toISOString(), { signal: request.signal });
        if (!request.signal.aborted) setOccurrences(res.occurrences);
      } catch (err) {
        if (!request.signal.aborted) setError(err instanceof Error ? err.message : "");
      } finally {
        if (!request.signal.aborted) setLoading(false);
      }
    };
    void loadTimetable();
    return () => request.abort();
  }, [daysWindow, router]);

  const todayKey = getColomboDateKey(new Date());
  const today = new Date(`${todayKey}T12:00:00Z`);
  const mondayOffset = (today.getUTCDay() + 6) % 7;
  const calendarWeek = Array.from({ length: 7 }, (_, i) => new Date(today.getTime() + (i - mondayOffset) * DAY_MS));

  return (
    <PublicQuizShell activeNav="timetable">
      <main className="public-container flex-1 space-y-6 py-5 pb-24 sm:py-7 md:pb-12">
        {/* Top Header & Mini Calendar Strip Row (Image 2) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center justify-between">
          <div className="lg:col-span-7 space-y-3">
            <h1 className="font-[family-name:var(--font-jakarta)] font-bold text-2xl text-kd-text tracking-tight sm:text-3xl">
              {t("classes.studentPortal.timetableTitle")}
            </h1>
            <p className="text-kd-text-muted text-xs sm:text-sm">
              {t("classes.studentPortal.timetableSubtitle")}
            </p>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {([7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDaysWindow(d)}
                  aria-pressed={daysWindow === d}
                  className={cn(
                    "rounded-xl px-4 py-2 text-xs font-semibold transition-all shadow-2xs cursor-pointer",
                    daysWindow === d
                      ? "bg-kd-primary text-kd-primary-fg shadow-xs"
                      : "border border-kd-border bg-kd-surface text-kd-text hover:border-kd-primary/40 hover:bg-kd-surface-alt",
                  )}
                >
                  {d === 7
                    ? t("classes.studentPortal.next7Days")
                    : d === 14
                      ? t("classes.studentPortal.next14Days")
                      : t("classes.studentPortal.next30Days")}
                </button>
              ))}

              <Link
                href="/classes"
                className="inline-flex items-center gap-1.5 rounded-xl border border-kd-border bg-kd-surface px-4 py-2 text-xs font-semibold text-kd-text shadow-2xs transition hover:border-kd-primary/40 hover:bg-kd-surface-alt"
              >
                <GraduationCap className="size-4 text-kd-primary" />
                <span>{t("classes.studentPortal.myClassesTitle")}</span>
              </Link>
            </div>
          </div>

          {/* Right Mini-Calendar Strip Widget (Image 2) */}
          <div className="lg:col-span-5 flex justify-start lg:justify-end">
            <div className="w-full max-w-sm rounded-2xl border border-kd-border bg-kd-surface p-3.5 shadow-2xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-kd-border text-xs">
                <span className="font-bold text-kd-text flex items-center gap-1.5">
                  <CalendarDays className="size-3.5 text-kd-primary" />
                  <span>{formats.monthYear.format(today)}</span>
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-7 gap-1 text-center">
                {calendarWeek.map((day) => {
                  const isToday = day.getTime() === today.getTime();
                  return (
                    <div key={day.toISOString()} className="flex flex-col items-center">
                      <span className="text-[10px] font-medium text-kd-text-muted uppercase">
                        {formats.weekday.format(day)}
                      </span>
                      <span
                        className={cn(
                          "mt-1 flex size-7 items-center justify-center rounded-full text-xs font-semibold transition",
                          isToday
                            ? "bg-kd-primary font-bold text-kd-primary-fg shadow-xs"
                            : "text-kd-text hover:bg-kd-surface-alt",
                        )}
                      >
                        {formats.day.format(day)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Upcoming sessions and sort order */}
        <div className="flex items-center justify-between border-b border-kd-border pb-3 pt-2">
          <div className="flex items-center gap-2.5">
            <h2 className="font-[family-name:var(--font-jakarta)] font-bold text-lg text-kd-text">
              {t("studentClassUi.upcomingSessions")}
            </h2>
            <span className="rounded-full border border-kd-border bg-kd-surface-alt px-2.5 py-0.5 text-xs font-bold text-kd-primary">
              {t("studentClassUi.sessionCount", { count: occurrences.length })}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-kd-text-muted">
            <span className="hidden sm:inline">{t("studentClassUi.sortBy")}</span>
            <div className="flex items-center gap-1 rounded-xl border border-kd-border bg-kd-surface px-3 py-1.5 text-xs font-semibold text-kd-text shadow-2xs">
              <CalendarDays className="size-3.5 text-kd-primary" />
              <span>{t("studentClassUi.soonestFirst")}</span>
            </div>
          </div>
        </div>

        {/* Loading / Error / Empty / List */}
        {loading ? (
          <PublicContentSkeleton variant="cards" />
        ) : error !== null ? (
          <div className="rounded-xl border border-kd-live/30 bg-kd-live/10 p-4 text-kd-live text-sm" role="alert">
            {error || t("studentClassUi.loadTimetableFailed")}
          </div>
        ) : occurrences.length === 0 ? (
          <PublicEmptyState
            icon={CalendarDays}
            message={`${t("classes.studentPortal.noSessionsInWindow")} — ${t("classes.studentPortal.noEnrolledClassesHint")}`}
          />
        ) : (
          <div className="space-y-4">
            {occurrences.map((occ, idx) => {
              const classTitle = localize(occ.classTitle, locale) || t("studentClassUi.class");
              const courseTitle = localize(occ.courseTitle, locale);
              const sessionTitle = localize(occ.title, locale);
              const start = new Date(occ.startsAtUtc);
              const end = new Date(occ.endsAtUtc);
              const sessionDay = new Date(`${getColomboDateKey(start)}T12:00:00Z`);
              const relative = formats.relativeDate.format((sessionDay.getTime() - today.getTime()) / DAY_MS, "day");

              return (
                <article
                  key={occ.occurrenceKey}
                  className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs transition hover:border-kd-primary/40 hover:shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
                >
                  {/* Left Column: Date Block (Image 2) */}
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-kd-surface-alt border border-kd-border text-center">
                      <span className="text-[10px] font-bold text-kd-text-muted uppercase tracking-wider">
                        {formats.month.format(start)}
                      </span>
                      <span className="font-[family-name:var(--font-jakarta)] font-extrabold text-2xl text-kd-text leading-tight">
                        {formats.day.format(start)}
                      </span>
                      <span className="text-[10px] font-medium text-kd-text-muted">
                        {formats.weekday.format(start)}
                      </span>
                    </div>

                    {/* Middle Info Column */}
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {idx === 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-kd-success/30 bg-kd-success/10 px-2.5 py-0.5 text-xs font-semibold text-kd-success">
                            <Zap className="size-3 fill-current" aria-hidden="true" />
                            <span>{t("classes.studentPortal.nextSessionLabel")}</span>
                          </span>
                        ) : null}

                        <span className="inline-flex items-center gap-1 text-xs text-kd-text-muted font-medium">
                          <Clock className="size-3 text-kd-text-muted" />
                          <span>{formats.timeRange(start, end)} ({STUDENT_SESSION_TIME_ZONE})</span>
                        </span>

                        {courseTitle ? (
                          <span className="rounded-full bg-kd-surface-alt px-2.5 py-0.5 text-xs text-kd-text font-medium">
                            {courseTitle}
                          </span>
                        ) : null}
                      </div>

                      <Link
                        href={`/classes/${occ.classId}`}
                        className="block font-[family-name:var(--font-jakarta)] font-bold text-base text-kd-text hover:text-kd-primary hover:underline"
                      >
                        {classTitle}
                      </Link>

                      {sessionTitle ? <p className="break-words text-sm font-medium text-kd-text">{sessionTitle}</p> : null}
                      <div className="flex items-center gap-1 text-xs text-kd-text-muted">
                        <User className="size-3.5 text-kd-text-muted" aria-hidden="true" />
                        <span>{occ.teacher.name}</span>
                      </div>
                      <StudentSessionDelivery session={occ} />
                    </div>
                  </div>

                  {/* Right Actions & Relative Badge Column (Image 2) */}
                  <div className="flex w-full md:w-auto flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    {/* Relative Badge */}
                    <div className="flex items-center gap-1.5 rounded-xl border border-kd-success/30 bg-kd-success/10 px-3 py-2 text-xs font-semibold text-kd-success">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      <div>
                        <span>{relative}</span>
                        <span className="block text-[10px] font-normal">
                          {formats.date.format(start)}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2">
                      <Button
                        asChild
                        size="sm"
                        className="rounded-xl bg-kd-primary hover:bg-kd-primary-hover text-kd-primary-fg text-xs font-semibold h-9 px-4.5 shadow-xs"
                      >
                        <Link href={`/classes/${occ.classId}`} className="flex items-center gap-1.5">
                          <GraduationCap className="size-3.5" />
                          <span>{t("classes.studentPortal.openClass")}</span>
                        </Link>
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </PublicQuizShell>
  );
}
