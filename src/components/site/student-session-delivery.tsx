"use client";

import { useEffect, useRef, useState } from "react";

import { ExternalLink, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/use-i18n";
import { joinStudentSession } from "@/lib/classes-api";
import type { ClassLocationType, StudentSessionJoinResponse, TimetableOccurrence } from "@/types/classes";

const modeLabel: Record<ClassLocationType, string> = {
  ONLINE: "classes.schedule.online",
  PHYSICAL: "classes.schedule.physical",
  HYBRID: "classes.schedule.hybrid",
};

function safeMeetingUrl(value?: string | null): string | null {
  const input = value?.trim();
  if (!input || !/^https?:\/\//i.test(input)) return null;
  try {
    const url = new URL(input);
    return url.username || url.password ? null : url.href;
  } catch {
    return null;
  }
}

export function StudentSessionDelivery({
  session,
  onJoined,
  now,
}: {
  session: TimetableOccurrence;
  onJoined?: (result: StudentSessionJoinResponse) => void;
  now?: number;
}) {
  const { t, locale } = useI18n();
  const [localNow, setLocalNow] = useState(Date.now);
  const [joinPending, setJoinPending] = useState(false);
  const [joinFailed, setJoinFailed] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [attendance, setAttendance] = useState<StudentSessionJoinResponse["attendanceStatus"] | null>();
  const joining = useRef(false);
  const mode = session.mode ?? session.locationType;
  const location = session.location === undefined && !safeMeetingUrl(session.locationValue)
    ? session.locationValue
    : session.location;
  const venue = mode === "ONLINE" ? null : location?.trim();
  const start = Date.parse(session.startsAtUtc);
  const end = Date.parse(session.endsAtUtc);
  const opens = Date.parse(session.joinOpensAtUtc ?? "");
  const clock = now ?? localNow;
  const canJoin = mode !== "PHYSICAL" && session.canJoinOnline === true && Number.isFinite(opens) &&
    Number.isFinite(end) && Boolean(session.sessionId || session.scheduleId);
  const canJoinNow = canJoin && clock >= opens && clock < end;
  const joinEarly = Math.max(0, Math.round((start - opens) / 60_000));
  const joinedStatus = attendance === undefined && session.markedSource === "AUTO_JOIN_LINK"
    ? session.attendanceStatus
    : attendance;
  const joinedLabel = joinedStatus === "PRESENT" ? "studentClassUi.sessionJoinedPresent" :
    joinedStatus === "LATE" ? "studentClassUi.sessionJoinedLate" : null;

  useEffect(() => {
    if (now !== undefined || !canJoin || localNow >= end) return;
    const boundary = localNow < opens ? opens : end;
    const timer = window.setTimeout(() => setLocalNow(Date.now()), Math.max(0, Math.min(boundary - Date.now(), 2_147_483_647)));
    return () => window.clearTimeout(timer);
  }, [now, canJoin, localNow, opens, end]);

  const handleJoin = async () => {
    const identity = session.sessionId ? { sessionId: session.sessionId }
      : session.scheduleId ? { scheduleId: session.scheduleId, localDate: session.localDate } : null;
    if (!identity || joining.current || !canJoinNow) return;

    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    joining.current = true;
    setJoinPending(true);
    setJoinFailed(false);
    setFallbackUrl(null);

    let result: StudentSessionJoinResponse;
    try {
      result = await joinStudentSession(session.classId, identity);
      const meetingUrl = safeMeetingUrl(result.meetingUrl);
      if (!meetingUrl) throw new Error("Invalid meeting link");
      if (tab && !tab.closed) tab.location.replace(meetingUrl);
      else setFallbackUrl(meetingUrl);
    } catch {
      tab?.close();
      setJoinFailed(true);
      return;
    } finally {
      joining.current = false;
      setJoinPending(false);
    }
    setAttendance(result.markedSource === "AUTO_JOIN_LINK" ? result.attendanceStatus : null);
    onJoined?.(result);
  };

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
      <span className="rounded-full bg-kd-surface-alt px-2.5 py-0.5 font-semibold text-kd-text text-xs">
        {t(modeLabel[mode])}
      </span>
      {venue ? (
        <span className="inline-flex min-w-0 items-start gap-1.5 break-words text-kd-text-muted text-xs">
          <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0">
            <span className="font-semibold">{t("classes.sessions.venue")}</span> {venue}
          </span>
        </span>
      ) : null}
      {canJoin ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!canJoinNow || joinPending}
          onClick={() => void handleJoin()}
          className="rounded-xl border-kd-border bg-kd-surface text-kd-text hover:border-kd-primary/40 hover:text-kd-primary"
        >
          <ExternalLink className="size-3.5 text-kd-primary" aria-hidden="true" />
          {joinPending
            ? t("studentClassUi.sessionJoining")
            : canJoinNow
              ? t("studentClassUi.joinLiveSession")
              : clock >= end
                ? t("studentClassUi.sessionJoinClosed")
                : t("studentClassUi.sessionJoinOpens", { minutes: new Intl.NumberFormat(locale).format(joinEarly) })}
        </Button>
      ) : null}
      {joinedLabel ? <span className="text-xs font-semibold text-kd-success" role="status">{t(joinedLabel)}</span> : null}
      {joinFailed ? <p className="basis-full text-xs text-kd-live" role="alert">{t("studentClassUi.sessionJoinFailed")}</p> : null}
      {fallbackUrl && clock < end ? (
        <a href={fallbackUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-kd-primary underline">
          {t("studentClassUi.sessionOpenMeeting")}
        </a>
      ) : null}
    </div>
  );
}
