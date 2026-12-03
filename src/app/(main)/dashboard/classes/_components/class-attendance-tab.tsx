"use client";

import { type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import {
  AlertCircle,
  Ban,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  History,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Users,
  Video,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/hooks/use-i18n";
import {
  createManualClassSession,
  deleteClassSession,
  downloadClassAttendanceCsv,
  fetchClassAttendanceSummary,
  fetchClassSessions,
  fetchSessionAttendance,
  generateClassSessionsFromSchedule,
  restoreClassSession,
  saveSessionAttendance,
  updateClassSession,
} from "@/lib/classes-api";
import { AUTH_CHANGED_EVENT, decodeJwtPayload } from "@/lib/auth-redirect";
import { getClientCookie } from "@/lib/cookie.client";
import { isPlatformOwner } from "@/lib/platform-owner";
import type {
  AttendanceStatus,
  ClassAttendanceSummaryResponse,
  ClassLocationType,
  ClassSessionItem,
  SessionAttendanceDetailResponse,
} from "@/types/classes";
import { emptyLocalizedText, localize, type SupportedLocale } from "@/types/quiz";

interface ClassAttendanceTabProps {
  classId: string;
  recurringScheduleInitiallyOpen?: boolean;
  isArchived?: boolean;
  children: ReactNode;
}

type SessionDetails = SessionAttendanceDetailResponse["session"];

interface SessionEditor {
  original: SessionDetails | null;
  date: string;
  startTime: string;
  endTime: string;
  topic: string;
  topicLocale: SupportedLocale;
  timezone: string;
  mode: ClassLocationType;
  meetingUrl: string;
  location: string;
}

const CLASSROOM_TIMEZONE = "Asia/Colombo";
const DELIVERY_MODES: ClassLocationType[] = ["ONLINE", "PHYSICAL", "HYBRID"];
const TOPIC_LOCALES: SupportedLocale[] = ["en", "si", "ta"];
const MODE_LABEL: Record<ClassLocationType, string> = {
  ONLINE: "classes.schedule.online",
  PHYSICAL: "classes.schedule.physical",
  HYBRID: "classes.schedule.hybrid",
};

const ATTENDANCE_STATUS_OPTIONS: AttendanceStatus[] = [
  "PRESENT",
  "LATE",
  "ABSENT",
  "EXCUSED",
  "UNMARKED",
];

function getColomboDate() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: CLASSROOM_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function getMonthBounds(yyyyMm: string): { from: string; to: string } {
  const [y, m] = yyyyMm.split("-").map(Number);
  if (!y || !m) {
    return getMonthBounds(getColomboDate().slice(0, 7));
  }
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, "0");
  const dd = String(lastDay).padStart(2, "0");
  return {
    from: `${y}-${mm}-01`,
    to: `${y}-${mm}-${dd}`,
  };
}

function formatTimeRange(startsAtUtc: string, endsAtUtc: string, tz = CLASSROOM_TIMEZONE) {
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    return `${fmt.format(new Date(startsAtUtc))} – ${fmt.format(new Date(endsAtUtc))}`;
  } catch {
    return `${startsAtUtc.slice(11, 16)} – ${endsAtUtc.slice(11, 16)}`;
  }
}

function toLocalTime(timestamp: string, timezone: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(timestamp));
  } catch {
    return timestamp.slice(11, 16);
  }
}

function httpMeetingUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function getDelivery(session: Pick<SessionDetails, "mode" | "meetingUrl" | "location" | "schedule">) {
  const mode = session.mode ?? session.schedule?.locationType ?? null;
  const scheduleValue = session.schedule?.locationValue;
  const scheduleUrl = mode !== "PHYSICAL" ? httpMeetingUrl(scheduleValue) : null;
  const meetingUrl = session.meetingUrl === undefined ? scheduleUrl : httpMeetingUrl(session.meetingUrl);
  const location = session.location === undefined && mode !== "ONLINE" && !scheduleUrl
    ? scheduleValue
    : session.location;
  return { mode, meetingUrl, location };
}

export function ClassAttendanceTab({ classId, recurringScheduleInitiallyOpen, isArchived = false, children }: ClassAttendanceTabProps) {
  const { t, locale } = useI18n();
  const [canRestoreSessions, setCanRestoreSessions] = useState(false);
  useEffect(() => {
    const updateRestorePermission = () => {
      const token = getClientCookie("session_token");
      setCanRestoreSessions(isPlatformOwner(token ? decodeJwtPayload(token) : null));
    };
    updateRestorePermission();
    window.addEventListener(AUTH_CHANGED_EVENT, updateRestorePermission);
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, updateRestorePermission);
  }, []);
  const activeLocale = (locale as SupportedLocale) || "en";

  const currentMonth = useMemo(() => getColomboDate().slice(0, 7), []);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [viewMode, setViewMode] = useState<"rollcall" | "summary" | "deleted">("rollcall");
  const showDeleted = viewMode === "deleted" && canRestoreSessions;
  const showRollCall = viewMode === "rollcall" || (viewMode === "deleted" && !canRestoreSessions);
  const [deletedList, setDeletedList] = useState<{
    classId: string;
    month: string;
    sessions: ClassSessionItem[] | null;
  } | null>(null);
  const [deletedRefresh, setDeletedRefresh] = useState(0);
  const displayedDeletedList = deletedList?.classId === classId && deletedList.month === selectedMonth ? deletedList : null;
  const rollCallTrigger = useRef<HTMLButtonElement>(null);
  const deletedViewTrigger = useRef<HTMLButtonElement>(null);
  const sessionActionTrigger = useRef<HTMLButtonElement>(null);
  const [sessionAction, setSessionAction] = useState<{
    type: "delete" | "restore";
    session: SessionDetails | ClassSessionItem;
  } | null>(null);
  const [sessionActionBusy, setSessionActionBusy] = useState(false);
  const sessionActionInFlight = useRef(false);
  const isRestoreAction = sessionAction?.type === "restore";

  const [sessions, setSessions] = useState<ClassSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [syncingSchedule, setSyncingSchedule] = useState(false);
  const sessionListRequestId = useRef(0);

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [sessionDetail, setSessionDetail] =
    useState<SessionAttendanceDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailLoadFailed, setDetailLoadFailed] = useState(false);
  const detailRequestId = useRef(0);

  // Editable draft state for selected session
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [correctionReason, setCorrectionReason] = useState("");
  const [savingAttendance, setSavingAttendance] = useState(false);

  // Monthly summary state
  const [summaryData, setSummaryData] =
    useState<ClassAttendanceSummaryResponse | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  const sessionEditorId = useId();
  const sessionEditorTrigger = useRef<HTMLElement | null>(null);
  const [sessionEditor, setSessionEditor] = useState<SessionEditor | null>(null);
  const [savingSession, setSavingSession] = useState(false);

  // Cancel session modal
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancellingSession, setCancellingSession] = useState(false);

  const statusLabel = useCallback(
    (st: AttendanceStatus | null | undefined) => {
      switch (st) {
        case "PRESENT":
          return t("classes.attendance.statusPresent");
        case "ABSENT":
          return t("classes.attendance.statusAbsent");
        case "LATE":
          return t("classes.attendance.statusLate");
        case "EXCUSED":
          return t("classes.attendance.statusExcused");
        default:
          return t("classes.attendance.statusUnmarked");
      }
    },
    [t],
  );

  const loadSessions = useCallback(async (preferredSessionId?: string) => {
    const requestId = ++sessionListRequestId.current;
    setLoadingSessions(true);
    try {
      const { from, to } = getMonthBounds(selectedMonth);
      const res = await fetchClassSessions(classId, {
        from,
        to,
        autoGenerate: true,
      });
      if (requestId !== sessionListRequestId.current) return;
      setSessions(res.sessions);
      if (res.sessions.length > 0) {
        setSelectedSessionId((prev) => {
          const desiredId = preferredSessionId ?? prev;
          return res.sessions.some((session) => session.id === desiredId) ? desiredId : res.sessions[0].id;
        });
      } else {
        setSelectedSessionId(null);
        setSessionDetail(null);
      }
    } catch (err) {
      if (requestId === sessionListRequestId.current) {
        toast.error(err instanceof Error ? err.message : "Failed to load class sessions");
      }
    } finally {
      if (requestId === sessionListRequestId.current) setLoadingSessions(false);
    }
  }, [classId, selectedMonth]);

  const loadSessionDetail = useCallback(async (sessionId: string) => {
    const requestId = ++detailRequestId.current;
    setLoadingDetail(true);
    setDetailLoadFailed(false);
    try {
      const detail = await fetchSessionAttendance(sessionId);
      if (requestId !== detailRequestId.current) return;
      setSessionDetail(detail);
      const nextStatuses: Record<string, AttendanceStatus> = {};
      const nextNotes: Record<string, string> = {};
      for (const r of detail.roster) {
        nextStatuses[r.studentId] = r.status;
        nextNotes[r.studentId] = r.note || "";
      }
      setDraftStatuses(nextStatuses);
      setDraftNotes(nextNotes);
      setCorrectionReason("");
    } catch (err) {
      if (requestId === detailRequestId.current) {
        setDetailLoadFailed(true);
        toast.error(err instanceof Error ? err.message : "Failed to load session attendance");
      }
    } finally {
      if (requestId === detailRequestId.current) setLoadingDetail(false);
    }
  }, []);

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const data = await fetchClassAttendanceSummary(classId, selectedMonth);
      setSummaryData(data);
    } catch (err: any) {
      toast.error(err?.message || "Failed to load attendance summary");
    } finally {
      setLoadingSummary(false);
    }
  }, [classId, selectedMonth]);

  useEffect(() => {
    void loadSessions();
    return () => {
      sessionListRequestId.current += 1;
    };
  }, [loadSessions]);

  useEffect(() => {
    if (selectedSessionId && showRollCall) {
      void loadSessionDetail(selectedSessionId);
    }
    return () => {
      detailRequestId.current += 1;
    };
  }, [selectedSessionId, showRollCall, loadSessionDetail]);

  useEffect(() => {
    if (viewMode === "summary") {
      void loadSummary();
    }
  }, [viewMode, loadSummary]);

  useEffect(() => {
    if (!showDeleted) return;
    const request = new AbortController();
    const { from, to } = getMonthBounds(selectedMonth);

    void fetchClassSessions(classId, { from, to, deletedOnly: true, autoGenerate: false, signal: request.signal })
      .then(({ sessions: deleted }) => {
        if (!request.signal.aborted) setDeletedList({ classId, month: selectedMonth, sessions: deleted });
      })
      .catch(() => {
        if (!request.signal.aborted) setDeletedList({ classId, month: selectedMonth, sessions: null });
      });
    return () => request.abort();
  }, [classId, selectedMonth, showDeleted, deletedRefresh]);

  const handleSyncFromSchedule = async () => {
    const requestId = ++sessionListRequestId.current;
    setSyncingSchedule(true);
    try {
      const { from, to } = getMonthBounds(selectedMonth);
      const res = await generateClassSessionsFromSchedule(classId, from, to);
      if (requestId === sessionListRequestId.current) {
        setSessions(res.sessions);
        setSelectedSessionId((current) =>
          res.sessions.some((session) => session.id === current) ? current : (res.sessions[0]?.id ?? null),
        );
      }
      toast.success(
        `Synced ${res.generatedCount ?? res.sessions.length} session(s) from recurring schedule`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to sync sessions from schedule");
    } finally {
      if (requestId === sessionListRequestId.current) setLoadingSessions(false);
      setSyncingSchedule(false);
    }
  };

  const openSessionEditor = (session: SessionDetails | null) => {
    sessionEditorTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const today = getColomboDate();
    const timezone = session?.timezone ?? CLASSROOM_TIMEZONE;
    const delivery = session ? getDelivery(session) : null;
    const topicLocale = session?.title?.[activeLocale]?.trim()
      ? activeLocale
      : (TOPIC_LOCALES.find((language) => session?.title?.[language]?.trim()) ?? activeLocale);
    setSessionEditor({
      original: session,
      date: session?.localDate ?? (selectedMonth === today.slice(0, 7) ? today : `${selectedMonth}-01`),
      startTime: session ? toLocalTime(session.startsAtUtc, timezone) : "09:00",
      endTime: session ? toLocalTime(session.endsAtUtc, timezone) : "11:00",
      topic: session?.title?.[topicLocale] ?? "",
      topicLocale,
      timezone,
      mode: delivery?.mode ?? "ONLINE",
      meetingUrl: delivery?.meetingUrl ?? "",
      location: delivery?.location ?? "",
    });
  };

  function updateEditorField<K extends keyof SessionEditor>(field: K, value: SessionEditor[K]) {
    setSessionEditor((current) => (current ? { ...current, [field]: value } : current));
  }

  const handleSaveSession = async () => {
    if (!sessionEditor || savingSession) return;
    const { original, date, startTime, endTime, topic, topicLocale, timezone, mode } = sessionEditor;
    const localTimesChanged = !original || date !== original.localDate ||
      startTime !== toLocalTime(original.startsAtUtc, timezone) ||
      endTime !== toLocalTime(original.endsAtUtc, timezone);

    if (!date || !startTime || !endTime || (localTimesChanged && startTime >= endTime)) {
      toast.error(t("classes.sessions.invalidTimeRange"));
      return;
    }

    const rawMeetingUrl = mode === "PHYSICAL" ? "" : sessionEditor.meetingUrl.trim();
    const meetingUrl = httpMeetingUrl(rawMeetingUrl);
    if (rawMeetingUrl && !meetingUrl) {
      toast.error(t("classes.sessions.invalidMeetingUrl"));
      return;
    }

    const title = { ...emptyLocalizedText(), ...original?.title, [topicLocale]: topic.trim() };
    const details = {
      title: Object.values(title).some(Boolean) ? title : null,
      mode,
      meetingUrl,
      location: mode === "ONLINE" ? null : sessionEditor.location.trim() || null,
    };
    const localTimes = { date, startTime, endTime, timezone };

    setSavingSession(true);
    try {
      const saved = original
        ? await updateClassSession(classId, original.id, { ...details, ...(localTimesChanged ? localTimes : {}) })
        : await createManualClassSession(classId, { ...details, ...localTimes });
      if (original) {
        setSessionDetail((current) =>
          current?.session.id === saved.id
            ? {
                ...current,
                session: {
                  ...current.session,
                  ...details,
                  startsAtUtc: saved.startsAtUtc,
                  endsAtUtc: saved.endsAtUtc,
                  localDate: saved.localDate,
                  timezone: saved.timezone,
                },
              }
            : current,
        );
      }
      setSessionEditor(null);
      setViewMode("rollcall");
      toast.success(t(original ? "classes.sessions.sessionUpdated" : "classes.sessions.sessionAdded"));
      const savedMonth = saved.localDate.slice(0, 7);
      if (savedMonth === selectedMonth) {
        await loadSessions(saved.id);
      } else {
        setSelectedSessionId(saved.id);
        setSelectedMonth(savedMonth);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("classes.sessions.saveFailed"));
    } finally {
      setSavingSession(false);
    }
  };

  const handleCopyMeetingLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("classes.sessions.linkCopied"));
    } catch {
      toast.error(t("classes.sessions.copyFailed"));
    }
  };

  const handleBulkMarkAllPresent = () => {
    if (!sessionDetail) return;
    const next: Record<string, AttendanceStatus> = {};
    for (const r of sessionDetail.roster) {
      next[r.studentId] = "PRESENT";
    }
    setDraftStatuses(next);
  };

  const handleSaveAttendance = async () => {
    if (!selectedSessionId || sessionDetail?.session.id !== selectedSessionId) return;
    const detailVersion = detailRequestId.current;
    setSavingAttendance(true);
    try {
      const records = sessionDetail.roster.map((r) => ({
        studentId: r.studentId,
        status: draftStatuses[r.studentId] ?? r.status ?? "UNMARKED",
        note: draftNotes[r.studentId]?.trim() || null,
      }));
      const updated = await saveSessionAttendance(selectedSessionId, {
        records,
        reason: correctionReason.trim() || null,
        markSessionCompleted: true,
      });
      if (detailVersion === detailRequestId.current) {
        setSessionDetail(updated);
        setCorrectionReason("");
      }
      await loadSessions();
      toast.success("Session attendance saved");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save attendance");
    } finally {
      setSavingAttendance(false);
    }
  };

  const handleCancelSession = async () => {
    if (!selectedSessionId || !cancelReason.trim()) {
      toast.error(t("classes.attendance.cancellationReasonPrompt"));
      return;
    }
    setCancellingSession(true);
    try {
      await updateClassSession(classId, selectedSessionId, {
        status: "CANCELLED",
        cancellationReason: cancelReason.trim(),
      });
      toast.success("Session cancelled");
      setCancelOpen(false);
      setCancelReason("");
      await loadSessions();
      await loadSessionDetail(selectedSessionId);
    } catch (err: any) {
      toast.error(err?.message || "Failed to cancel session");
    } finally {
      setCancellingSession(false);
    }
  };

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      await downloadClassAttendanceCsv(classId, selectedMonth);
      toast.success("Attendance CSV downloaded");
    } catch (err: any) {
      toast.error(err?.message || "Failed to export CSV");
    } finally {
      setExportingCsv(false);
    }
  };

  const handleSessionAction = async () => {
    if (!sessionAction || sessionActionInFlight.current) return;
    const { type, session } = sessionAction;
    if (isArchived || (type === "restore" && !canRestoreSessions)) return;

    sessionActionInFlight.current = true;
    setSessionActionBusy(true);
    try {
      if (type === "restore") {
        await restoreClassSession(classId, session.id);
        setDeletedList((previous) => previous?.sessions
          ? { ...previous, sessions: previous.sessions.filter((item) => item.id !== session.id) }
          : previous);
        setDeletedRefresh((previous) => previous + 1);
        toast.success(t("classes.sessions.restoreSucceeded"));
      } else {
        await deleteClassSession(classId, session.id);
        sessionListRequestId.current += 1;
        if (selectedSessionId === session.id) {
          detailRequestId.current += 1;
          setSelectedSessionId(null);
          setSessionDetail(null);
        }
        setSessions((previous) => previous.filter((item) => item.id !== session.id));
        setDeletedList(null);
        toast.success(t("classes.sessions.deleteSucceeded"));
      }
      setSessionAction(null);
      void loadSessions(type === "restore" ? session.id : undefined);
    } catch {
      toast.error(t(type === "restore" ? "classes.sessions.restoreFailed" : "classes.sessions.deleteFailed"));
    } finally {
      sessionActionInFlight.current = false;
      setSessionActionBusy(false);
    }
  };

  const selectedDelivery = sessionDetail ? getDelivery(sessionDetail.session) : null;
  const selectedMeetingUrl = selectedDelivery?.meetingUrl;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-lg font-semibold">{t("classes.sessions.title")}</h3>
          <p className="text-muted-foreground text-sm">
            {t("classes.sessions.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value || currentMonth)}
            aria-label={t("classes.sessions.sessionMonth")}
            className="w-44"
          />

          <div className="inline-flex flex-wrap rounded-lg border p-1">
            <Button
              ref={rollCallTrigger}
              type="button"
              variant={showRollCall ? "default" : "ghost"}
              size="sm"
              aria-pressed={showRollCall}
              onClick={() => setViewMode("rollcall")}
            >
              <CheckCircle2 className="mr-1.5 h-4 w-4" />
              {t("classes.attendance.tabSessions")}
            </Button>
            <Button
              type="button"
              variant={viewMode === "summary" ? "default" : "ghost"}
              size="sm"
              aria-pressed={viewMode === "summary"}
              onClick={() => setViewMode("summary")}
            >
              <Users className="mr-1.5 h-4 w-4" />
              {t("classes.attendance.tabSummary")}
            </Button>
            {canRestoreSessions ? (
              <Button
                ref={deletedViewTrigger}
                type="button"
                variant={showDeleted ? "default" : "ghost"}
                size="sm"
                aria-pressed={showDeleted}
                onClick={() => setViewMode("deleted")}
              >
                <Trash2 className="mr-1.5 size-4" aria-hidden="true" />
                {t("classes.sessions.deletedSessions")}
              </Button>
            ) : null}
          </div>

          {viewMode === "summary" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={exportingCsv}
            >
              {exportingCsv ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-1.5 h-4 w-4" />
              )}
              {t("classes.attendance.exportCsv")}
            </Button>
          ) : null}
          <Button type="button" size="sm" onClick={() => openSessionEditor(null)}>
            <Plus className="mr-1.5 size-4" />
            {t("classes.sessions.addSession")}
          </Button>
        </div>
      </div>

      <Collapsible defaultOpen={recurringScheduleInitiallyOpen} className="group/recurring rounded-xl border">
        <CollapsibleTrigger asChild>
          <Button type="button" variant="ghost" className="h-auto w-full justify-between rounded-xl px-4 py-3 text-left">
            <span className="flex items-center gap-2">
              <Calendar className="size-4" />
              {t("classes.sessions.recurringSchedule")}
            </span>
            <ChevronDown className="size-4 transition-transform group-data-[state=open]/recurring:rotate-180" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-4 border-t p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-muted-foreground text-sm">{t("classes.sessions.recurringDescription")}</p>
            <Button type="button" variant="outline" size="sm" onClick={handleSyncFromSchedule} disabled={syncingSchedule}>
              {syncingSchedule ? (
                <Loader2 className="mr-1.5 size-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-1.5 size-4" />
              )}
              {t("classes.attendance.generateFromSchedule")}
            </Button>
          </div>
          {children}
        </CollapsibleContent>
      </Collapsible>

      {/* Consistent Formula Explanation Note */}
      <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
        <span>{t("classes.attendance.formulaHint")}</span>
      </div>

      {showDeleted ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("classes.sessions.deletedSessions")}</CardTitle>
            <CardDescription>{t("classes.sessions.deletedSessionsDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            {!displayedDeletedList ? (
              <p className="text-muted-foreground text-sm" role="status">
                {t("classes.sessions.deletedSessionsLoading")}
              </p>
            ) : displayedDeletedList.sessions === null ? (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-destructive text-sm" role="alert">{t("classes.sessions.deletedSessionsFailed")}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDeletedList(null);
                    setDeletedRefresh((previous) => previous + 1);
                  }}
                >
                  {t("classes.sessions.retry")}
                </Button>
              </div>
            ) : displayedDeletedList.sessions.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t("classes.sessions.deletedSessionsEmpty")}</p>
            ) : (
              <ul className="space-y-2">
                {displayedDeletedList.sessions.map((session) => (
                  <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                    <div className="min-w-0 space-y-1">
                      <p className="break-words font-semibold text-sm">
                        {localize(session.title, activeLocale) || t("classes.sessions.detailsTitle")}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {session.localDate} · {formatTimeRange(session.startsAtUtc, session.endsAtUtc, session.timezone)}
                      </p>
                    </div>
                    {!isArchived ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={sessionActionBusy}
                        onClick={(event) => {
                          sessionActionTrigger.current = event.currentTarget;
                          setSessionAction({ type: "restore", session });
                        }}
                      >
                        {t("classes.sessions.restoreSession")}
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : showRollCall ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left column: Session List */}
          <Card className="lg:col-span-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                {selectedMonth} ({sessions.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {loadingSessions ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : sessions.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {t("classes.attendance.noSessions")}
                </p>
              ) : (
                sessions.map((sess) => {
                  const isSelected = sess.id === selectedSessionId;
                  const delivery = getDelivery(sess);
                  const titleText = sess.title
                    ? localize(sess.title, activeLocale)
                    : null;
                  return (
                    <button
                      key={sess.id}
                      type="button"
                      onClick={() => setSelectedSessionId(sess.id)}
                      aria-pressed={isSelected}
                      className={`w-full rounded-lg border p-3 text-left transition-colors ${
                        isSelected
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-sm flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                          {sess.localDate}
                        </span>
                        <Badge
                          variant={
                            sess.status === "COMPLETED"
                              ? "default"
                              : sess.status === "CANCELLED"
                                ? "destructive"
                                : "secondary"
                          }
                          className="text-[11px]"
                        >
                          {sess.status === "COMPLETED"
                            ? t("classes.attendance.sessionCompleted")
                            : sess.status === "CANCELLED"
                              ? t("classes.attendance.sessionCancelled")
                              : t("classes.attendance.sessionScheduled")}
                        </Badge>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {formatTimeRange(
                          sess.startsAtUtc,
                          sess.endsAtUtc,
                          sess.timezone,
                        )}
                      </div>
                      {titleText && (
                        <p className="mt-1 break-words text-sm font-medium">
                          {titleText}
                        </p>
                      )}
                      <div className="mt-2">
                        <Badge variant="outline">
                          {t(delivery.mode ? MODE_LABEL[delivery.mode] : "classes.sessions.modeUnspecified")}
                        </Badge>
                      </div>
                      {delivery.meetingUrl ? (
                        <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                          <Video className="size-3 shrink-0" />
                          <span className="truncate" title={delivery.meetingUrl}>{delivery.meetingUrl}</span>
                        </div>
                      ) : null}
                      {delivery.location ? (
                        <div className="mt-1 flex items-start gap-1.5 text-xs text-muted-foreground">
                          <MapPin className="mt-0.5 size-3 shrink-0" />
                          <span className="min-w-0 break-words">{delivery.location}</span>
                        </div>
                      ) : null}
                      {sess.status !== "CANCELLED" && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                          <span className="text-emerald-600 font-medium">
                            P: {sess.counts.present}
                          </span>
                          <span className="text-amber-600 font-medium">
                            L: {sess.counts.late}
                          </span>
                          <span className="text-rose-600 font-medium">
                            A: {sess.counts.absent}
                          </span>
                          <span>E: {sess.counts.excused}</span>
                          <span>U: {sess.counts.unmarked}</span>
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Right column: Selected Session Roll Call & Audit Trail */}
          <div className="space-y-6 lg:col-span-8">
            {!selectedSessionId ? (
              <Card>
                <CardContent className="py-14 text-center text-sm text-muted-foreground">
                  {t("classes.attendance.selectSessionPrompt")}
                </CardContent>
              </Card>
            ) : detailLoadFailed && !loadingDetail ? (
              <Card>
                <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                  <p className="text-sm text-muted-foreground">{t("classes.sessions.detailLoadFailed")}</p>
                  <Button type="button" variant="outline" size="sm" onClick={() => void loadSessionDetail(selectedSessionId)}>
                    {t("classes.sessions.retry")}
                  </Button>
                </CardContent>
              </Card>
            ) : loadingDetail || sessionDetail?.session.id !== selectedSessionId ? (
              <Card>
                <CardContent className="flex items-center justify-center py-16">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </CardContent>
              </Card>
            ) : (
              <>
                <Card>
                  <CardHeader className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="break-words text-base">
                          {localize(sessionDetail.session.title, activeLocale) || t("classes.sessions.detailsTitle")}
                        </CardTitle>
                        <Badge
                          variant={
                            sessionDetail.session.status === "COMPLETED"
                              ? "default"
                              : sessionDetail.session.status === "CANCELLED"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {t(
                            sessionDetail.session.status === "COMPLETED"
                              ? "classes.attendance.sessionCompleted"
                              : sessionDetail.session.status === "CANCELLED"
                                ? "classes.attendance.sessionCancelled"
                                : "classes.attendance.sessionScheduled",
                          )}
                        </Badge>
                      </div>
                      <CardDescription className="mt-1">
                        {sessionDetail.session.localDate} ·{" "}
                        {formatTimeRange(
                          sessionDetail.session.startsAtUtc,
                          sessionDetail.session.endsAtUtc,
                          sessionDetail.session.timezone,
                        )} · {sessionDetail.session.timezone}
                      </CardDescription>
                      {sessionDetail.session.cancellationReason && (
                        <p className="mt-1 text-xs text-destructive flex items-center gap-1">
                          <AlertCircle className="h-3.5 w-3.5" />
                          {sessionDetail.session.cancellationReason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => openSessionEditor(sessionDetail.session)}>
                        <Pencil className="mr-1.5 size-4" />
                        {t("classes.sessions.editSession")}
                      </Button>
                      {!isArchived && (canRestoreSessions || !sessionDetail.session.isLocked) ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-destructive"
                          disabled={savingAttendance || sessionActionBusy}
                          onClick={(event) => {
                            sessionActionTrigger.current = event.currentTarget;
                            setSessionAction({ type: "delete", session: sessionDetail.session });
                          }}
                        >
                          <Trash2 className="mr-1.5 size-4" aria-hidden="true" />
                          {t("classes.sessions.deleteSession")}
                        </Button>
                      ) : null}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-4">
                    <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
                      <Badge variant="outline">
                        {t(selectedDelivery?.mode ? MODE_LABEL[selectedDelivery.mode] : "classes.sessions.modeUnspecified")}
                      </Badge>
                      {selectedDelivery?.location ? (
                        <p className="flex items-start gap-2 text-sm">
                          <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                          <span className="min-w-0 break-words">{selectedDelivery.location}</span>
                        </p>
                      ) : null}
                      {sessionDetail.session.status !== "CANCELLED" && selectedMeetingUrl ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Button asChild size="sm">
                            <a href={selectedMeetingUrl} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="mr-1.5 size-4" />
                              {t("classes.sessions.joinSession")}
                            </a>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void handleCopyMeetingLink(selectedMeetingUrl)}
                          >
                            <Copy className="mr-1.5 size-4" />
                            {t("classes.sessions.copyLink")}
                          </Button>
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-semibold text-sm">{t("classes.sessions.rollCall")}</h4>
                      {sessionDetail.session.status !== "CANCELLED" && (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleBulkMarkAllPresent}
                        >
                          <CheckCircle2 className="mr-1.5 h-4 w-4 text-emerald-600" />
                          {t("classes.attendance.markAllPresent")}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setCancelOpen(true)}
                        >
                          <Ban className="mr-1.5 h-4 w-4 text-destructive" />
                          {t("classes.attendance.cancelSession")}
                        </Button>
                      </div>
                      )}
                    </div>
                    {sessionDetail.roster.length === 0 ? (
                      <p className="py-8 text-center text-sm text-muted-foreground">
                        No active students enrolled in this class batch yet.
                      </p>
                    ) : (
                      <div className="divide-y rounded-lg border">
                        {sessionDetail.roster.map((student) => {
                          const currentStatus =
                            draftStatuses[student.studentId] ??
                            student.status ??
                            "UNMARKED";
                          const disabled =
                            sessionDetail.session.status === "CANCELLED";

                          return (
                            <div
                              key={student.studentId}
                              className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-sm truncate">
                                    {student.name}
                                  </span>
                                  {student.studentCode && (
                                    <Badge variant="outline" className="text-[10px]">
                                      {student.studentCode}
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground truncate">
                                  {student.email}
                                </p>
                                <Input
                                  value={draftNotes[student.studentId] ?? ""}
                                  onChange={(e) =>
                                    setDraftNotes((prev) => ({
                                      ...prev,
                                      [student.studentId]: e.target.value,
                                    }))
                                  }
                                  disabled={disabled}
                                  placeholder={t("classes.attendance.notePlaceholder")}
                                  className="mt-2 h-8 text-xs max-w-sm"
                                />
                              </div>

                              <div className="flex flex-wrap items-center gap-1">
                                {ATTENDANCE_STATUS_OPTIONS.map((opt) => {
                                  const active = currentStatus === opt;
                                  let activeClass = "";
                                  if (active) {
                                    if (opt === "PRESENT")
                                      activeClass =
                                        "bg-emerald-600 text-white hover:bg-emerald-700";
                                    else if (opt === "LATE")
                                      activeClass =
                                        "bg-amber-600 text-white hover:bg-amber-700";
                                    else if (opt === "ABSENT")
                                      activeClass =
                                        "bg-rose-600 text-white hover:bg-rose-700";
                                    else if (opt === "EXCUSED")
                                      activeClass =
                                        "bg-blue-600 text-white hover:bg-blue-700";
                                    else
                                      activeClass =
                                        "bg-slate-700 text-white hover:bg-slate-800";
                                  }
                                  return (
                                    <Button
                                      key={opt}
                                      type="button"
                                      size="sm"
                                      variant={active ? "default" : "outline"}
                                      disabled={disabled}
                                      className={`h-8 px-2.5 text-xs ${activeClass}`}
                                      onClick={() =>
                                        setDraftStatuses((prev) => ({
                                          ...prev,
                                          [student.studentId]: opt,
                                        }))
                                      }
                                    >
                                      {statusLabel(opt)}
                                    </Button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {sessionDetail.session.status !== "CANCELLED" &&
                      sessionDetail.roster.length > 0 && (
                        <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3.5 sm:flex-row sm:items-end sm:justify-between">
                          <div className="flex-1 space-y-1.5">
                            <Label className="text-xs">
                              {t("classes.attendance.correctionReason")}
                            </Label>
                            <Input
                              value={correctionReason}
                              onChange={(e) => setCorrectionReason(e.target.value)}
                              placeholder={t(
                                "classes.attendance.correctionReasonPlaceholder",
                              )}
                              className="h-9 text-sm"
                            />
                          </div>
                          <Button
                            type="button"
                            onClick={handleSaveAttendance}
                            disabled={savingAttendance}
                          >
                            {savingAttendance ? (
                              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                            ) : (
                              <Save className="mr-1.5 h-4 w-4" />
                            )}
                            {savingAttendance
                              ? t("classes.attendance.saving")
                              : t("classes.attendance.saveAttendance")}
                          </Button>
                        </div>
                      )}
                  </CardContent>
                </Card>

                {/* Correction Audit Trail */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <History className="h-4 w-4 text-muted-foreground" />
                      {t("classes.attendance.auditTrailTitle")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {sessionDetail.auditLog.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        {t("classes.attendance.noAuditEntries")}
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {sessionDetail.auditLog.map((entry) => (
                          <div
                            key={entry.id}
                            className="flex flex-col justify-between gap-1 rounded-md border p-2.5 text-xs sm:flex-row sm:items-center"
                          >
                            <div>
                              <span className="font-medium">
                                {entry.studentName}
                              </span>{" "}
                              <span className="text-muted-foreground">
                                ({statusLabel(entry.previousStatus)} →{" "}
                                <strong className="text-foreground">
                                  {statusLabel(entry.newStatus)}
                                </strong>
                                )
                              </span>
                              {entry.reason && (
                                <p className="mt-0.5 text-muted-foreground italic">
                                  “{entry.reason}”
                                </p>
                              )}
                            </div>
                            <div className="text-right text-[11px] text-muted-foreground">
                              <div>{entry.actor?.name || "Teacher"}</div>
                              <div>
                                {new Date(entry.changedAt).toLocaleString()}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Monthly Summary & Export View */
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t("classes.attendance.tabSummary")} ({selectedMonth})
            </CardTitle>
            <CardDescription>{t("classes.attendance.formulaHint")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {loadingSummary || !summaryData ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-lg border p-3">
                    <div className="text-xs text-muted-foreground">
                      Active Sessions
                    </div>
                    <div className="mt-1 text-2xl font-bold">
                      {summaryData.totals.activeSessions}
                    </div>
                  </div>
                  <div className="rounded-lg border p-3">
                    <div className="text-xs text-muted-foreground">
                      Completed
                    </div>
                    <div className="mt-1 text-2xl font-bold">
                      {summaryData.totals.completedSessions}
                    </div>
                  </div>
                  <div className="rounded-lg border p-3">
                    <div className="text-xs text-muted-foreground">
                      Students
                    </div>
                    <div className="mt-1 text-2xl font-bold">
                      {summaryData.totals.studentCount}
                    </div>
                  </div>
                  <div className="rounded-lg border p-3">
                    <div className="text-xs text-muted-foreground">
                      {t("classes.attendance.attendanceRate")}
                    </div>
                    <div className="mt-1 text-2xl font-bold text-primary">
                      {summaryData.totals.averageAttendancePercentage !== null
                        ? `${summaryData.totals.averageAttendancePercentage}%`
                        : "N/A"}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2.5 text-left">Student</th>
                        <th className="px-3 py-2.5 text-center">
                          {t("classes.attendance.statusPresent")}
                        </th>
                        <th className="px-3 py-2.5 text-center">
                          {t("classes.attendance.statusLate")}
                        </th>
                        <th className="px-3 py-2.5 text-center">
                          {t("classes.attendance.statusAbsent")}
                        </th>
                        <th className="px-3 py-2.5 text-center">
                          {t("classes.attendance.statusExcused")}
                        </th>
                        <th className="px-3 py-2.5 text-center">
                          {t("classes.attendance.statusUnmarked")}
                        </th>
                        <th className="px-3 py-2.5 text-center">
                          Attended / Eligible
                        </th>
                        <th className="px-3 py-2.5 text-right">
                          {t("classes.attendance.attendanceRate")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {summaryData.students.map((st) => (
                        <tr key={st.studentId} className="hover:bg-muted/30">
                          <td className="px-3 py-2.5">
                            <div className="font-medium">{st.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {st.email}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center font-medium text-emerald-600">
                            {st.present}
                          </td>
                          <td className="px-3 py-2.5 text-center font-medium text-amber-600">
                            {st.late}
                          </td>
                          <td className="px-3 py-2.5 text-center font-medium text-rose-600">
                            {st.absent}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            {st.excused}
                          </td>
                          <td className="px-3 py-2.5 text-center text-muted-foreground">
                            {st.unmarked}
                          </td>
                          <td className="px-3 py-2.5 text-center text-xs">
                            {st.attended} / {st.eligible}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <Badge
                              variant={
                                st.attendancePercentage === null
                                  ? "secondary"
                                  : st.attendancePercentage >= 75
                                    ? "default"
                                    : "destructive"
                              }
                            >
                              {st.attendancePercentage !== null
                                ? `${st.attendancePercentage}%`
                                : "N/A"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog
        open={sessionEditor !== null}
        onOpenChange={(open) => {
          if (!open && !savingSession) setSessionEditor(null);
        }}
      >
        {sessionEditor ? (
          <DialogContent
            className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
            onCloseAutoFocus={(event) => {
              if (sessionEditorTrigger.current?.isConnected) {
                event.preventDefault();
                sessionEditorTrigger.current.focus();
              }
            }}
          >
            <DialogHeader>
              <DialogTitle>
                {t(sessionEditor.original ? "classes.sessions.editSession" : "classes.sessions.addSession")}
              </DialogTitle>
              <DialogDescription>
                {t("classes.sessions.sessionTimezone", { timezone: sessionEditor.timezone })}
              </DialogDescription>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void handleSaveSession();
              }}
            >
              <fieldset className="space-y-4" disabled={savingSession}>
                <div className="space-y-1.5">
                  <Label htmlFor={`${sessionEditorId}-date`}>{t("classes.sessions.date")}</Label>
                  <Input
                    id={`${sessionEditorId}-date`}
                    type="date"
                    value={sessionEditor.date}
                    required
                    onChange={(event) => updateEditorField("date", event.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`${sessionEditorId}-start`}>{t("classes.schedule.startTime")}</Label>
                    <Input
                      id={`${sessionEditorId}-start`}
                      type="time"
                      value={sessionEditor.startTime}
                      required
                      onChange={(event) => updateEditorField("startTime", event.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`${sessionEditorId}-end`}>{t("classes.schedule.endTime")}</Label>
                    <Input
                      id={`${sessionEditorId}-end`}
                      type="time"
                      value={sessionEditor.endTime}
                      required
                      onChange={(event) => updateEditorField("endTime", event.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${sessionEditorId}-topic`}>{t("classes.sessions.topic")}</Label>
                  <Input
                    id={`${sessionEditorId}-topic`}
                    value={sessionEditor.topic}
                    onChange={(event) => updateEditorField("topic", event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${sessionEditorId}-mode`}>{t("classes.sessions.deliveryMode")}</Label>
                  <Select
                    value={sessionEditor.mode}
                    onValueChange={(mode: ClassLocationType) => updateEditorField("mode", mode)}
                    disabled={savingSession}
                  >
                    <SelectTrigger id={`${sessionEditorId}-mode`} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DELIVERY_MODES.map((mode) => (
                        <SelectItem key={mode} value={mode}>{t(MODE_LABEL[mode])}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {sessionEditor.mode !== "PHYSICAL" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor={`${sessionEditorId}-link`}>{t("classes.sessions.meetingLink")}</Label>
                    <Input
                      id={`${sessionEditorId}-link`}
                      type="url"
                      placeholder="https://"
                      value={sessionEditor.meetingUrl}
                      onChange={(event) => updateEditorField("meetingUrl", event.target.value)}
                    />
                  </div>
                ) : null}
                {sessionEditor.mode !== "ONLINE" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor={`${sessionEditorId}-location`}>{t("classes.sessions.venue")}</Label>
                    <Input
                      id={`${sessionEditorId}-location`}
                      value={sessionEditor.location}
                      onChange={(event) => updateEditorField("location", event.target.value)}
                    />
                  </div>
                ) : null}
              </fieldset>
              <DialogFooter>
                <Button type="button" variant="outline" disabled={savingSession} onClick={() => setSessionEditor(null)}>
                  {t("classes.sessions.cancel")}
                </Button>
                <Button type="submit" disabled={savingSession}>
                  {savingSession ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : null}
                  {t(sessionEditor.original ? "classes.sessions.saveSession" : "classes.sessions.addSession")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        ) : null}
      </Dialog>

      <AlertDialog
        open={sessionAction !== null}
        onOpenChange={(open) => {
          if (!open && !sessionActionInFlight.current) setSessionAction(null);
        }}
      >
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const trigger = sessionActionTrigger.current;
            const fallback = showDeleted ? deletedViewTrigger.current : rollCallTrigger.current;
            (trigger?.isConnected ? trigger : fallback)?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t(isRestoreAction ? "classes.sessions.restoreConfirmationTitle" : "classes.sessions.deleteConfirmationTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(isRestoreAction ? "classes.sessions.restoreConfirmationDescription" : "classes.sessions.deleteConfirmationDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={sessionActionBusy}>{t("classes.sessions.cancel")}</AlertDialogCancel>
            <Button
              type="button"
              variant={isRestoreAction ? "default" : "destructive"}
              disabled={sessionActionBusy}
              onClick={() => void handleSessionAction()}
            >
              {sessionActionBusy ? <Loader2 className="mr-1.5 size-4 animate-spin" aria-hidden="true" /> : null}
              {t(isRestoreAction ? "classes.sessions.restoreSession" : "classes.sessions.deleteSession")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Cancel Session Dialog */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("classes.attendance.cancelSession")}</DialogTitle>
            <DialogDescription>
              Cancelled sessions are excluded from student attendance percentage denominators.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>{t("classes.attendance.cancellationReasonPrompt")}</Label>
            <Input
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Public holiday — Poya Day"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Back
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelSession}
              disabled={cancellingSession || !cancelReason.trim()}
            >
              {cancellingSession && (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              )}
              {t("classes.attendance.cancelSession")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
