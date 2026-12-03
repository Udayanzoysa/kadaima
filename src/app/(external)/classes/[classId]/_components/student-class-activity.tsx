import { CalendarDays, CheckCircle2, Trophy } from "lucide-react";

import { useI18n } from "@/hooks/use-i18n";
import { STUDENT_SESSION_TIME_ZONE } from "@/lib/student-session-time";
import type { ClassLearningResponse, StudentClassAttendanceItem } from "@/types/classes";
import { localize } from "@/types/quiz";

const activityIcons = { lesson: CheckCircle2, quiz: Trophy, attendance: CalendarDays };
const activityLimit = 6;

type Activity = {
  kind: keyof typeof activityIcons;
  id: string;
  label: string;
  title: string;
  at: string;
  open: () => void;
  score?: number | null;
};

export function StudentClassActivity({
  learning,
  attendance,
  onOpenLesson,
  onOpenQuizzes,
  onOpenSessions,
}: {
  learning: ClassLearningResponse | null;
  attendance: StudentClassAttendanceItem | null;
  onOpenLesson: (lessonId: string) => void;
  onOpenQuizzes: () => void;
  onOpenSessions: () => void;
}) {
  const { locale, t } = useI18n();
  const formatDate = new Intl.DateTimeFormat(`${locale}-LK`, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: STUDENT_SESSION_TIME_ZONE,
  });
  const activities: Activity[] = [];

  for (const lesson of learning?.modules.flatMap((module) => module.lessons) ?? []) {
    if (!lesson.isCompleted || !lesson.completedAt) continue;
    activities.push({
      kind: "lesson",
      id: lesson.id,
      label: "studentClassUi.activityLessonCompleted",
      title: localize(lesson.title, locale) || t("studentClassUi.untitledLesson"),
      at: lesson.completedAt,
      open: () => onOpenLesson(lesson.id),
    });
  }

  for (const assignment of learning?.quizAssignments ?? []) {
    const { latestSubmittedAt, latestSubmittedScore } = assignment.studentAttemptSummary;
    if (!latestSubmittedAt) continue;
    activities.push({
      kind: "quiz",
      id: assignment.id,
      label: "studentClassUi.activityQuizResult",
      title: localize(assignment.displayTitle, locale) || t("studentClassUi.classQuiz"),
      at: latestSubmittedAt,
      score: latestSubmittedScore,
      open: onOpenQuizzes,
    });
  }

  for (const session of attendance?.sessions ?? []) {
    const at = session.joinedAt ?? session.markedAt;
    if (!at || session.sessionStatus === "CANCELLED" || session.attendanceStatus === "UNMARKED") continue;
    activities.push({
      kind: "attendance",
      id: session.sessionId,
      label: session.joinedAt ? "studentClassUi.activitySessionJoined" : "studentClassUi.activityAttendanceRecorded",
      title: localize(session.title, locale) || t("studentClassUi.classSession"),
      at,
      open: onOpenSessions,
    });
  }

  const recent = activities
    .map((activity) => ({ ...activity, time: Date.parse(activity.at) }))
    .filter(({ time }) => Number.isFinite(time))
    .sort((a, b) => b.time - a.time)
    .slice(0, activityLimit);

  return (
    <section aria-labelledby="class-recent-activity" className="space-y-3 rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs">
      <div>
        <h2 id="class-recent-activity" className="font-heading text-base font-bold text-kd-text">
          {t("studentClassUi.recentActivity")}
        </h2>
        <p className="text-xs text-kd-text-muted">{t("studentClassUi.recentActivityHint")}</p>
      </div>
      {recent.length > 0 ? (
        <ul className="space-y-2">
          {recent.map((activity) => {
            const Icon = activityIcons[activity.kind];
            return (
              <li key={`${activity.kind}:${activity.id}`}>
                <button type="button" onClick={activity.open} className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-kd-border px-3 py-2.5 text-left hover:bg-kd-bg focus-visible:outline-2 focus-visible:outline-kd-primary">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-kd-surface-alt text-kd-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 break-words text-sm font-medium text-kd-text">
                    <span className="block text-xs text-kd-text-muted">{t(activity.label)}</span>
                    {activity.title}
                    {activity.score != null ? <span className="block text-xs text-kd-text-muted">{t("studentClassUi.activityQuizScore", { score: activity.score })}</span> : null}
                  </span>
                  <time dateTime={activity.at} className="text-xs text-kd-text-muted">{formatDate.format(activity.time)}</time>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-kd-border bg-kd-bg p-3 text-sm text-kd-text-muted">{t("studentClassUi.recentActivityEmpty")}</p>
      )}
    </section>
  );
}
