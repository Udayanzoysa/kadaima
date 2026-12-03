"use client";

import { useEffect, useMemo, useState } from "react";

import Link from "next/link";
import { CalendarClock, CheckCircle2, Clock } from "lucide-react";

import { StudentSessionDelivery } from "@/components/site/student-session-delivery";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/use-i18n";
import { fetchClassSessions } from "@/lib/classes-api";
import { createStudentSessionFormatters, getColomboDateKey, STUDENT_SESSION_TIME_ZONE } from "@/lib/student-session-time";
import { cn } from "@/lib/utils";
import type { AttendanceStatus, ClassSessionItem, StudentClassAttendanceItem, TimetableOccurrence } from "@/types/classes";
import { localize } from "@/types/quiz";

const attendanceLabels: Record<AttendanceStatus, string> = {
  PRESENT: "classes.attendance.statusPresent",
  LATE: "classes.attendance.statusLate",
  ABSENT: "classes.attendance.statusAbsent",
  EXCUSED: "classes.attendance.statusExcused",
  UNMARKED: "classes.attendance.statusUnmarked",
};

const attendanceColors: Record<AttendanceStatus, string> = {
  PRESENT: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  LATE: "border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  ABSENT: "border-rose-300 bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200",
  EXCUSED: "border-blue-300 bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  UNMARKED: "border-kd-border bg-kd-surface-alt text-kd-text",
};

const summaryItems: { key: "present" | "late" | "absent" | "excused" | "unmarked"; status: AttendanceStatus }[] = [
  { key: "present", status: "PRESENT" },
  { key: "late", status: "LATE" },
  { key: "absent", status: "ABSENT" },
  { key: "excused", status: "EXCUSED" },
  { key: "unmarked", status: "UNMARKED" },
];

const sectionClass = "space-y-4 rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs sm:p-6";

type PreviewSession = Pick<ClassSessionItem, "id" | "title" | "startsAtUtc" | "endsAtUtc" | "mode">;

export function ClassSchedulePreview({ classId, windowMs }: { classId: string; windowMs: number }) {
  const { locale, t } = useI18n();
  const formats = useMemo(() => createStudentSessionFormatters(locale), [locale]);
  const [result, setResult] = useState<PreviewSession[] | "error" | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const now = new Date();

    void fetchClassSessions(classId, {
      from: getColomboDateKey(now),
      to: getColomboDateKey(new Date(now.getTime() + windowMs)),
      status: "SCHEDULED",
      autoGenerate: false,
      signal: controller.signal,
    }).then(({ sessions }) => {
      if (controller.signal.aborted) return;
      setResult(sessions
        .filter((session) => Date.parse(session.endsAtUtc) > Date.now())
        .map(({ id, title, startsAtUtc, endsAtUtc, mode, schedule }) => ({
          id, title, startsAtUtc, endsAtUtc, mode: mode ?? schedule?.locationType,
        })));
    }).catch(() => {
      if (!controller.signal.aborted) setResult("error");
    });

    return () => controller.abort();
  }, [classId, windowMs]);

  const sessions = Array.isArray(result) ? result : [];

  return (
    <section className={sectionClass} aria-labelledby="class-schedule-preview-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="class-schedule-preview-heading" className="flex items-center gap-2 font-bold font-heading text-kd-text text-lg">
            <CalendarClock className="size-5 text-kd-primary" aria-hidden="true" />
            {t("studentClassUi.upcomingSessions")}
          </h2>
          <p className="text-kd-text-muted text-sm">{t("studentClassUi.staffSchedulePreview")}</p>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link href={`/admin/classes/${classId}?tab=sessions`} prefetch={false}>
            {t("studentClassUi.manageSessions")}
          </Link>
        </Button>
      </div>
      {sessions.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {sessions.map((session) => {
            const start = new Date(session.startsAtUtc);
            const end = new Date(session.endsAtUtc);

            return (
              <li key={session.id} className="min-w-0 space-y-1 rounded-xl border border-kd-border bg-kd-bg p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="break-words font-semibold text-kd-text text-sm">
                    {localize(session.title, locale) || t("studentClassUi.classSession")}
                  </h3>
                  {session.mode ? (
                    <Badge variant="outline">{t(`classes.schedule.${session.mode.toLowerCase()}`)}</Badge>
                  ) : null}
                </div>
                <time dateTime={session.startsAtUtc} className="block text-kd-text text-sm">
                  {formats.date.format(start)}
                </time>
                <p className="text-kd-text-muted text-xs">
                  {formats.timeRange(start, end)} ({STUDENT_SESSION_TIME_ZONE})
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-kd-text-muted text-sm" role="status">
          {t(result === null ? "studentClassUi.loadingSessions" : result === "error"
            ? "studentClassUi.loadTimetableFailed" : "classes.studentPortal.noSessionsInWindow")}
        </p>
      )}
    </section>
  );
}

function useSessionClock(sessions: TimetableOccurrence[]) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const clock = Math.max(now, Date.now());
    let nextUpdate = clock + 30_000;
    for (const session of sessions) {
      for (const date of [session.joinOpensAtUtc, session.startsAtUtc, session.endsAtUtc]) {
        if (!date) continue;
        const boundary = Date.parse(date);
        if (boundary > clock) nextUpdate = Math.min(nextUpdate, boundary);
      }
    }
    const timer = window.setTimeout(() => setNow(Date.now()), nextUpdate - clock + 10);
    return () => window.clearTimeout(timer);
  }, [now, sessions]);

  return now;
}

function getUpcomingSessions(sessions: TimetableOccurrence[], now: number) {
  return sessions.filter((session) => Date.parse(session.endsAtUtc) > now);
}

function StudentClassSessionCard({
  session,
  now,
  highlight = false,
  onJoined,
}: {
  session: TimetableOccurrence;
  now: number;
  highlight?: boolean;
  onJoined: () => void;
}) {
  const { locale, t } = useI18n();
  const formats = useMemo(() => createStudentSessionFormatters(locale), [locale]);
  const relative = useMemo(() => new Intl.RelativeTimeFormat(`${locale}-LK`, { numeric: "always" }), [locale]);
  const start = new Date(session.startsAtUtc);
  const end = new Date(session.endsAtUtc);
  const title = localize(session.title, locale) || t("studentClassUi.classSession");
  const minutes = Math.ceil((start.getTime() - now) / 60_000);
  let startLabel = t("studentClassUi.sessionInProgress");
  if (minutes > 0) {
    const unit = minutes >= 1440 ? "day" : minutes >= 60 ? "hour" : "minute";
    const value = unit === "day" ? Math.floor(minutes / 1440) : unit === "hour" ? Math.floor(minutes / 60) : minutes;
    startLabel = t("studentClassUi.sessionStarts", { when: relative.format(value, unit) });
  }

  return (
    <article
      className={cn(
        "min-w-0 space-y-3 rounded-xl border bg-kd-bg p-4",
        highlight ? "border-kd-primary/40" : "border-kd-border",
      )}
    >
      <div className="space-y-1">
        <h3 className="break-words font-semibold text-kd-text text-sm">{title}</h3>
        <time dateTime={session.startsAtUtc} className="block text-kd-text text-sm">
          {formats.date.format(start)}
        </time>
        <p className="text-kd-text-muted text-xs">
          {formats.timeRange(start, end)} ({STUDENT_SESSION_TIME_ZONE})
        </p>
        {highlight ? (
          <p className="inline-flex items-center gap-1.5 font-semibold text-kd-primary text-xs">
            <Clock className="size-3.5" aria-hidden="true" /> {startLabel}
          </p>
        ) : null}
      </div>
      <StudentSessionDelivery session={session} now={now} onJoined={onJoined} />
    </article>
  );
}

export function StudentClassNextSession({
  sessions,
  message,
  onJoined,
}: {
  sessions: TimetableOccurrence[];
  message: string;
  onJoined: () => void;
}) {
  const { t } = useI18n();
  const now = useSessionClock(sessions);
  const [next] = getUpcomingSessions(sessions, now);

  return next ? (
    <StudentClassSessionCard session={next} now={now} highlight onJoined={onJoined} />
  ) : (
    <p className="text-kd-text-muted text-xs" role="status">
      {t(message)}
    </p>
  );
}

export function StudentClassSessions({
  sessions,
  timetableMessage,
  attendance,
  timetableNext,
  timetableBusy,
  onJoined,
  replayResources,
  onWatchReplay,
}: {
  sessions: TimetableOccurrence[];
  timetableMessage: string;
  attendance: StudentClassAttendanceItem | null;
  timetableNext: (() => void) | null;
  timetableBusy: boolean;
  onJoined: () => void;
  replayResources: ReadonlySet<string>;
  onWatchReplay: (resourceId: string) => void;
}) {
  const { locale, t } = useI18n();
  const formats = useMemo(() => createStudentSessionFormatters(locale), [locale]);
  const joinedTime = useMemo(
    () =>
      new Intl.DateTimeFormat(`${locale}-LK`, {
        timeZone: STUDENT_SESSION_TIME_ZONE,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    [locale],
  );
  const now = useSessionClock(sessions);
  const history =
    attendance?.sessions.filter((entry) => entry.sessionStatus === "COMPLETED" || Date.parse(entry.endsAtUtc) <= now) ??
    [];
  const [nextSession, ...futureSessions] = getUpcomingSessions(sessions, now);

  return (
    <div className="space-y-5">
      <section className={sectionClass} aria-labelledby="student-attendance-heading">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <h2
              id="student-attendance-heading"
              className="flex items-center gap-2 font-bold font-heading text-kd-text text-lg"
            >
              <CheckCircle2 className="size-5 text-kd-primary" aria-hidden="true" />
              {t("classes.attendance.myAttendanceTitle")}
            </h2>
            <p className="text-kd-text-muted text-xs">{t("classes.attendance.formulaHint")}</p>
          </div>
          {attendance ? (
            <Badge variant="outline" className="border-kd-primary/40 text-kd-primary text-sm">
              {t("studentClassUi.rate")} {attendance.summary.attendancePercentage}%
            </Badge>
          ) : null}
        </div>
        {attendance ? (
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {summaryItems.map(({ key, status }) => (
              <div key={key} className={cn("rounded-xl border p-3 text-center", attendanceColors[status])}>
                <dt className="text-xs">{t(attendanceLabels[status])}</dt>
                <dd className="mt-1 font-bold text-lg">{attendance.summary[key]}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-kd-text-muted text-sm">{t("studentClassUi.attendanceUnavailable")}</p>
        )}
      </section>

      <section className={sectionClass} aria-labelledby="student-upcoming-heading">
        <h2
          id="student-upcoming-heading"
          className="flex items-center gap-2 font-bold font-heading text-kd-text text-lg"
        >
          <CalendarClock className="size-5 text-kd-primary" aria-hidden="true" />
          {t("studentClassUi.upcomingSessions")}
        </h2>
        {nextSession ? (
          <div className="space-y-2">
            <p className="font-semibold text-kd-primary text-xs">{t("classes.studentPortal.nextSessionLabel")}</p>
            <StudentClassSessionCard session={nextSession} now={now} highlight onJoined={onJoined} />
          </div>
        ) : null}
        {futureSessions.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {futureSessions.map((session) => (
              <li key={session.occurrenceKey}>
                <StudentClassSessionCard session={session} now={now} onJoined={onJoined} />
              </li>
            ))}
          </ul>
        ) : null}
        {!nextSession || timetableBusy || timetableMessage === "studentClassUi.loadTimetableFailed" ? (
          <p className="text-kd-text-muted text-sm" role="status">
            {t(timetableMessage)}
          </p>
        ) : null}
        {timetableNext ? (
          <Button variant="outline" size="sm" onClick={timetableNext} disabled={timetableBusy}>
            {t(
              timetableMessage === "studentClassUi.loadTimetableFailed"
                ? "studentClassUi.retry"
                : "studentClassUi.showLaterSessions",
            )}
          </Button>
        ) : null}
      </section>

      <section className={sectionClass} aria-labelledby="student-past-heading">
        <h2 id="student-past-heading" className="font-bold font-heading text-kd-text text-lg">
          {t("studentClassUi.pastSessions")}
        </h2>
        {history.length ? (
          <ul className="space-y-2">
            {history.map((session) => {
              const start = new Date(session.startsAtUtc);
              const end = new Date(session.endsAtUtc);
              const joined =
                session.markedSource === "AUTO_JOIN_LINK" && session.joinedAt ? new Date(session.joinedAt) : null;
              const replayId =
                session.replayLessonId &&
                session.replayResourceId &&
                replayResources.has(`${session.replayLessonId}:${session.replayResourceId}`)
                  ? session.replayResourceId
                  : null;

              return (
                <li
                  key={session.sessionId}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-kd-border bg-kd-bg p-3"
                >
                  <div className="min-w-0 space-y-1">
                    <h3 className="break-words font-semibold text-kd-text text-sm">
                      {localize(session.title, locale) || t("studentClassUi.classSession")}
                    </h3>
                    <time dateTime={session.startsAtUtc} className="block text-kd-text-muted text-xs">
                      {formats.date.format(start)} · {formats.timeRange(start, end)} ({STUDENT_SESSION_TIME_ZONE})
                    </time>
                    {joined && Number.isFinite(joined.getTime()) ? (
                      <time dateTime={session.joinedAt ?? undefined} className="block text-kd-text-muted text-xs">
                        {t("studentClassUi.joinedAt", { time: joinedTime.format(joined) })}
                      </time>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className={
                        attendanceColors[session.sessionStatus === "CANCELLED" ? "UNMARKED" : session.attendanceStatus]
                      }
                    >
                      {t(
                        session.sessionStatus === "CANCELLED"
                          ? "classes.attendance.sessionCancelled"
                          : attendanceLabels[session.attendanceStatus],
                      )}
                    </Badge>
                    {replayId ? (
                      <Button variant="outline" size="sm" onClick={() => onWatchReplay(replayId)}>
                        {t("studentClassUi.watchReplay")}
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-kd-text-muted text-sm">
            {t(attendance ? "studentClassUi.noAttendance" : "studentClassUi.attendanceUnavailable")}
          </p>
        )}
      </section>
    </div>
  );
}
