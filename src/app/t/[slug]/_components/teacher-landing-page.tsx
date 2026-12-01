"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileCheck,
  GraduationCap,
  HelpCircle,
  Layers,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { getClientCookie } from "@/lib/cookie.client";
import { ensureGuestSessionId } from "@/lib/guest-session";
import { cn } from "@/lib/utils";
import { localize, mediaUrl, type LocalizedText } from "@/types/quiz";

export type TeacherTab = "overview" | "courses" | "classes" | "timetable" | "quizzes" | "about";

const primaryButtonClass =
  "h-11 bg-kd-primary px-4 text-sm font-semibold text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/40";
const outlineButtonClass =
  "h-11 border-kd-primary bg-transparent px-4 text-sm font-semibold text-kd-primary-hover hover:bg-kd-surface-alt hover:text-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/40 dark:border-kd-primary dark:bg-transparent dark:hover:bg-kd-surface-alt";
const formControlClass =
  "border-kd-border bg-kd-surface text-kd-text placeholder:text-kd-text-muted focus-visible:border-kd-primary focus-visible:ring-kd-primary/40 dark:bg-kd-surface";

interface TeacherStats {
  studentsCount: number;
  classesCount: number;
  coursesCount: number;
  quizzesCount: number;
}

interface TeacherCourseModule {
  id: string;
  title: LocalizedText | string;
}

interface TeacherCourseItem {
  id: string;
  title: LocalizedText | string;
  description?: LocalizedText | string | null;
  modules?: TeacherCourseModule[];
  modulesCount: number;
  quizzesCount: number;
  classesCount: number;
  linkedClassId?: string | null;
}

interface ClassScheduleEntry {
  id: string;
  weekday: number;
  weekdayLabel: string;
  localStartTime: string;
  localEndTime: string;
  timeRange: string;
  timezone?: string;
  locationType?: string;
}

interface TeacherClassItem {
  id: string;
  title: string;
  description: string | null;
  subject?: string | null;
  grade?: string | null;
  courseId?: string | null;
  courseTitle?: LocalizedText | string | null;
  scheduleTime?: string | null;
  schedules?: ClassScheduleEntry[];
  location?: string | null;
  classDate?: string | null;
  feeLabel?: string | null;
  whatsappGroupUrl?: string | null;
  isLive?: boolean;
  isClassroomBatch?: boolean;
}

interface TeacherQuizItem {
  id: string;
  title: LocalizedText | string;
  description?: LocalizedText | string | null;
  courseTitle?: LocalizedText | string | null;
  questionsCount: number;
  durationMinutes: number;
  requiresUnlock?: boolean;
  priceLkr?: number | null;
}

interface TimetableItem {
  id: string;
  classId?: string;
  weekday: string;
  classTitle: string;
  timeRange: string;
  subtitle?: string;
}

interface TeacherProfileData {
  slug: string;
  displayName: string;
  title: string | null;
  description: string | null;
  aboutText?: string | null;
  contactText?: string | null;
  contactPhone?: string | null;
  contactWhatsappUrl?: string | null;
  contactAddress?: string | null;
  sideBannerUrl: string | null;
  subject?: string | null;
  stats?: TeacherStats;
  courses?: TeacherCourseItem[];
  classes?: TeacherClassItem[];
  classroomClasses?: TeacherClassItem[];
  upcomingSessions?: Array<{
    id: string;
    startsAtUtc: string;
    endsAtUtc: string;
    localDate: string;
    timezone: string;
    status: string;
    title?: LocalizedText | string | null;
    classBatch?: {
      id: string;
      grade?: string | null;
      subject?: string | null;
      title?: LocalizedText | string | null;
    };
  }>;
}

function resolveTeacherMediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/uploads/")) return mediaUrl(path, APP_CONFIG.apiUrl);
  return path;
}

export function TeacherLandingPage({
  slug,
  initialTeacher,
}: {
  slug: string;
  initialTeacher?: TeacherProfileData | null;
}) {
  const { locale, t: rawT } = useI18n();
  const t = (key: string, fallback?: string) => {
    const res = rawT(key);
    return res && res !== key ? res : fallback || key;
  };

  const [loading, setLoading] = useState(!initialTeacher);
  const [error, setError] = useState<string | null>(null);
  const [teacher, setTeacher] = useState<TeacherProfileData | null>(initialTeacher ?? null);
  const [quizzes, setQuizzes] = useState<TeacherQuizItem[]>([]);
  const [activeTab, setActiveTab] = useState<TeacherTab>("overview");

  // Enrollment Modal state
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const enrollTriggerRef = useRef<HTMLElement | null>(null);
  const [selectedClassForEnroll, setSelectedClassForEnroll] = useState<TeacherClassItem | null>(null);
  const [enrollForm, setEnrollForm] = useState({
    studentName: "",
    mobileNumber: "",
    email: "",
    note: "",
  });
  const [enrollSubmitting, setEnrollSubmitting] = useState(false);
  const [enrollSuccessMessage, setEnrollSuccessMessage] = useState<string | null>(null);
  const [enrollErrorMessage, setEnrollErrorMessage] = useState<string | null>(null);

  // Contact form state
  const [contactForm, setContactForm] = useState({
    name: "",
    contact: "",
    message: "",
  });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactStatus, setContactStatus] = useState<"idle" | "success" | "error">("idle");
  const [contactMessage, setContactMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      if (!initialTeacher) setLoading(true);
      setError(null);

      try {
        const guestSessionId = ensureGuestSessionId();
        const headers: Record<string, string> = {};
        if (guestSessionId) headers["x-guest-session-id"] = guestSessionId;
        const token =
          getClientCookie("session_token") || getClientCookie("auth_token") || getClientCookie("token");
        if (token) headers["authorization"] = `Bearer ${token}`;

        const [teacherRes, quizzesRes] = await Promise.all([
          fetch(`${APP_CONFIG.apiUrl}/public/teachers/${encodeURIComponent(slug)}`, {
            headers,
            cache: "no-store",
          }).catch(() => null),
          fetch(`${APP_CONFIG.apiUrl}/public/teachers/${encodeURIComponent(slug)}/quizzes`, {
            headers,
            cache: "no-store",
          }).catch(() => null),
        ]);

        if (isCancelled) return;

        if (teacherRes && teacherRes.ok) {
          const teacherData = (await teacherRes.json()) as TeacherProfileData;
          setTeacher(teacherData);
        } else if (!initialTeacher) {
          setError("Teacher profile not found or not published yet.");
        }

        if (quizzesRes && quizzesRes.ok) {
          const qData = await quizzesRes.json();
          const items = Array.isArray(qData) ? qData : qData.items || qData.quizzes || [];
          setQuizzes(
            items.map((q: any) => ({
              id: q.id,
              title: q.title,
              description: q.description,
              courseTitle: q.course?.title ?? null,
              questionsCount: Number(q._count?.quizQuestions ?? q._count?.questions ?? q.questionsCount ?? 0),
              durationMinutes: Number(q.durationMinutes ?? 0),
              requiresUnlock: Boolean(q.requiresUnlock),
              priceLkr: q.priceLkr != null ? Number(q.priceLkr) : null,
            })),
          );
        } else {
          setQuizzes([]);
        }
      } catch (err: any) {
        if (!isCancelled && !initialTeacher) {
          setError(err?.message || "Failed to load teacher profile.");
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    void loadData();

    return () => {
      isCancelled = true;
    };
  }, [slug, initialTeacher]);

  const courses = useMemo<TeacherCourseItem[]>(() => teacher?.courses ?? [], [teacher]);

  const allClasses = useMemo<TeacherClassItem[]>(() => {
    if (!teacher) return [];
    const classroomBatches = (teacher.classroomClasses || []).map((b) => ({
      ...b,
      isLive: b.isLive ?? true,
      isClassroomBatch: true,
    }));
    const directClasses = (teacher.classes || []).map((c) => ({
      ...c,
      isLive: c.isLive ?? true,
      isClassroomBatch: false,
    }));
    return [...classroomBatches, ...directClasses];
  }, [teacher]);

  const timetableItems = useMemo<TimetableItem[]>(() => {
    if (!teacher) return [];

    if (teacher.upcomingSessions && teacher.upcomingSessions.length > 0) {
      return teacher.upcomingSessions.map((s) => {
        const start = new Date(s.startsAtUtc);
        const end = new Date(s.endsAtUtc);
        const weekdayStr = start.toLocaleDateString("en-US", {
          weekday: "short",
          timeZone: s.timezone || "Asia/Colombo",
        });
        const startStr = start.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
          timeZone: s.timezone || "Asia/Colombo",
        });
        const endStr = end.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
          timeZone: s.timezone || "Asia/Colombo",
        });
        const sessionTitle = localize(s.title, locale);
        const batchTitle = localize(s.classBatch?.title, locale);
        return {
          id: s.id,
          classId: s.classBatch?.id,
          weekday: weekdayStr,
          classTitle: sessionTitle || batchTitle || "Scheduled Class",
          timeRange: `${startStr} - ${endStr}`,
          subtitle: batchTitle && sessionTitle && batchTitle !== sessionTitle ? batchTitle : "Live Interactive Session",
        };
      });
    }

    const weeklyItems: TimetableItem[] = [];
    for (const cls of teacher.classroomClasses || []) {
      for (const sched of cls.schedules || []) {
        weeklyItems.push({
          id: `${cls.id}-${sched.id}`,
          classId: cls.id,
          weekday: sched.weekdayLabel,
          classTitle: cls.title,
          timeRange: sched.timeRange,
          subtitle: sched.locationType === "ONLINE" ? "Live Online Class" : "Weekly Class",
        });
      }
    }
    return weeklyItems;
  }, [teacher, locale]);

  const handleOpenEnrollModal = (cls?: TeacherClassItem) => {
    enrollTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelectedClassForEnroll(cls || allClasses[0] || null);
    setEnrollSuccessMessage(null);
    setEnrollErrorMessage(null);
    setEnrollModalOpen(true);
  };

  const handleEnrollSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEnrollSubmitting(true);
    setEnrollErrorMessage(null);

    const cleanPhone = enrollForm.mobileNumber.replace(/\s+/g, "");
    if (!/^07\d{8}$/.test(cleanPhone)) {
      setEnrollErrorMessage("Please enter a valid 10-digit Sri Lankan mobile number (e.g. 0771234567).");
      setEnrollSubmitting(false);
      return;
    }

    try {
      const guestSessionId = ensureGuestSessionId();
      const token =
        getClientCookie("session_token") || getClientCookie("auth_token") || getClientCookie("token");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (guestSessionId) headers["x-guest-session-id"] = guestSessionId;
      if (token) headers["authorization"] = `Bearer ${token}`;

      const res = await fetch(`${APP_CONFIG.apiUrl}/public/teachers/${encodeURIComponent(slug)}/enrollment-requests`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          studentName: enrollForm.studentName,
          mobileNumber: cleanPhone,
          email: enrollForm.email || undefined,
          classId: selectedClassForEnroll?.id || "general-inquiry",
          className: selectedClassForEnroll?.title || "General Enrollment",
          note: enrollForm.note || undefined,
          guestSessionId,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Could not submit enrollment request.");
      }

      setEnrollSuccessMessage(
        data.message || "Enrollment request submitted! The teacher will review and contact you shortly.",
      );
      setEnrollForm({ studentName: "", mobileNumber: "", email: "", note: "" });
    } catch (err: any) {
      setEnrollErrorMessage(err.message || "An error occurred while sending your request.");
    } finally {
      setEnrollSubmitting(false);
    }
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setContactSubmitting(true);
    setContactStatus("idle");
    setContactMessage(null);

    try {
      const guestSessionId = ensureGuestSessionId();
      const isEmail = contactForm.contact.includes("@");

      const res = await fetch(`${APP_CONFIG.apiUrl}/public/teachers/${encodeURIComponent(slug)}/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: contactForm.name,
          mobileNumber: isEmail ? "0770000000" : contactForm.contact,
          email: isEmail ? contactForm.contact : undefined,
          message: contactForm.message,
          guestSessionId,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Could not send inquiry.");
      }

      setContactStatus("success");
      setContactMessage(
        data.message || t("teacherStorefront.messageSent", "Message sent! The teacher will reply to you soon."),
      );
      setContactForm({ name: "", contact: "", message: "" });
    } catch (err: any) {
      setContactStatus("error");
      setContactMessage(err.message || "Failed to send message. Please try again later.");
    } finally {
      setContactSubmitting(false);
    }
  };

  const scrollToContact = () => {
    setActiveTab("overview");
    setTimeout(() => {
      const el = document.getElementById("contact-section");
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    }, 100);
  };

  if (loading) {
    return (
      <PublicQuizShell>
        <main className="public-container flex-1 py-5 sm:py-7">
          <PublicContentSkeleton className="p-0" />
        </main>
      </PublicQuizShell>
    );
  }

  if (error || !teacher) {
    return (
      <PublicQuizShell>
        <main className="public-container flex-1 py-5 sm:py-7">
          <section className="flex flex-col items-center gap-4 rounded-2xl border border-kd-border bg-kd-surface px-4 py-12 text-center">
            <AlertTriangle className="size-8 text-kd-primary-hover" aria-hidden />
            <p role="alert" className="text-sm text-kd-text-muted">
              {error || "This educator profile is currently not available."}
            </p>
            <Button asChild variant="outline" className={outlineButtonClass}>
              <Link href="/">Return to Homepage</Link>
            </Button>
          </section>
        </main>
      </PublicQuizShell>
    );
  }

  const profileImageUrl = resolveTeacherMediaUrl(teacher.sideBannerUrl);

  const teacherBrandSlot = (
    <Link href={`/t/${teacher.slug}`} className="group flex min-w-0 items-center gap-2.5 transition-opacity hover:opacity-90">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-kd-surface-alt ring-2 ring-kd-primary/20">
        {profileImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profileImageUrl} alt="" className="h-full w-full object-cover object-top" />
        ) : (
          <span className="font-bold text-xs text-kd-primary-hover">{teacher.displayName.charAt(0).toUpperCase()}</span>
        )}
      </div>
      <span className="max-w-[45vw] truncate font-heading text-base font-bold leading-tight text-kd-text transition-colors group-hover:text-kd-primary-hover sm:max-w-48 sm:text-lg">
        {teacher.displayName}
      </span>
    </Link>
  );

  const stats: TeacherStats = {
    studentsCount: teacher.stats?.studentsCount ?? 0,
    classesCount: teacher.stats?.classesCount ?? allClasses.length,
    coursesCount: teacher.stats?.coursesCount ?? courses.length,
    quizzesCount: quizzes.length > 0 ? quizzes.length : (teacher.stats?.quizzesCount ?? 0),
  };

  const tabs: Array<{ id: TeacherTab; label: string; icon?: typeof BookOpen; count?: number }> = [
    { id: "overview", label: t("teacherStorefront.tabs.overview", "Overview") },
    { id: "courses", label: "Courses", icon: GraduationCap, count: courses.length },
    { id: "classes", label: t("teacherStorefront.tabs.classes", "Classes"), icon: BookOpen, count: allClasses.length },
    { id: "timetable", label: t("teacherStorefront.tabs.timetable", "Timetable"), icon: CalendarDays },
    { id: "quizzes", label: t("teacherStorefront.tabs.quizzes", "Quizzes"), icon: Layers, count: quizzes.length },
    { id: "about", label: t("teacherStorefront.tabs.about", "About"), icon: HelpCircle },
  ];

  return (
    <PublicQuizShell brandSlot={teacherBrandSlot}>
      <main className="flex-1 py-5 sm:py-7">
        <div className="public-container">
          {/* ======================================================== */}
          {/* TEACHER HERO HEADER                                      */}
          {/* ======================================================== */}
          <section className="rounded-2xl border border-kd-border bg-kd-surface px-4 py-5 sm:px-7 sm:py-7 lg:px-10 lg:py-8" aria-labelledby="teacher-name">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
                <div className="size-20 shrink-0 overflow-hidden rounded-xl border border-kd-border bg-kd-surface-alt sm:size-28">
                  {profileImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profileImageUrl}
                      alt={teacher.displayName}
                      width={112}
                      height={112}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center font-heading text-2xl font-bold text-kd-primary-hover" aria-hidden>
                      {teacher.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-col">
                  <div className="flex items-center gap-2">
                    <h1 id="teacher-name" className="break-words font-heading text-2xl font-bold leading-tight tracking-tight text-kd-text sm:text-3xl lg:text-[36px]">
                      {teacher.displayName}
                    </h1>
                    <span title="Verified Kadaima Educator" className="inline-flex shrink-0 text-kd-primary-hover">
                      <CheckCircle2 className="size-6" aria-hidden />
                      <span className="sr-only">Verified Kadaima Educator</span>
                    </span>
                  </div>

                  {teacher.title ? <p className="mt-1 font-semibold text-sm text-kd-text-muted">{teacher.title}</p> : null}

                  {teacher.subject ? (
                    <div className="mt-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-kd-border bg-kd-surface-alt px-2.5 py-1 text-xs font-semibold text-kd-primary-hover">
                        <GraduationCap className="h-3.5 w-3.5" />
                        <span>{teacher.subject}</span>
                      </span>
                    </div>
                  ) : null}

                  {teacher.description ? (
                    <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-kd-text-muted sm:text-base">{teacher.description}</p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-kd-text-muted">
                    {stats.studentsCount > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-kd-primary-hover" />
                        <span>
                          {stats.studentsCount.toLocaleString()} {t("teacherStorefront.students", "Students")}
                        </span>
                      </div>
                    ) : null}

                    <div className="flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 text-kd-primary-hover" />
                      <span>
                        {stats.coursesCount} {stats.coursesCount === 1 ? "Course" : "Courses"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-kd-primary-hover" />
                      <span>
                        {stats.classesCount} {stats.classesCount === 1 ? "Class" : t("teacherStorefront.classes", "Classes")}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Layers className="h-4 w-4 text-kd-primary-hover" />
                      <span>
                        {stats.quizzesCount} {stats.quizzesCount === 1 ? "Quiz" : t("teacherStorefront.quizzes", "Quizzes")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 xl:shrink-0">
                <Button
                  onClick={() => handleOpenEnrollModal()}
                  className={cn(primaryButtonClass, "gap-2 px-5")}
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{t("teacherStorefront.requestEnrollment", "Request Enrollment")}</span>
                </Button>

                <Button
                  variant="outline"
                  onClick={scrollToContact}
                  className={cn(outlineButtonClass, "gap-2 px-5")}
                >
                  <Mail className="h-4 w-4 text-kd-primary-hover" />
                  <span>{t("teacherStorefront.contactTeacher", "Contact Teacher")}</span>
                </Button>
              </div>
            </div>
          </section>

          {/* ======================================================== */}
          {/* TAB NAVIGATION                                           */}
          {/* ======================================================== */}
          <nav className="mt-5 flex items-center rounded-xl border border-kd-border bg-kd-surface p-1 text-sm sm:mt-6" aria-label="Teacher profile">
            <div className="scrollbar-none flex min-w-0 gap-1 overflow-x-auto">
              {tabs.map(({ id, label, icon: Icon, count }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-pressed={activeTab === id}
                  className={cn(
                    "flex h-11 shrink-0 items-center gap-2 rounded-lg px-3 font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-kd-primary/40 focus-visible:ring-inset sm:px-4",
                    activeTab === id
                      ? "bg-kd-surface-alt text-kd-primary-hover"
                      : "text-kd-text-muted hover:bg-kd-surface-alt hover:text-kd-text",
                  )}
                >
                  {Icon ? <Icon className="size-4" aria-hidden /> : null}
                  <span>{label}</span>
                  {count !== undefined ? (
                    <span className="rounded-full border border-kd-border px-2 py-0.5 text-xs">{count}</span>
                  ) : null}
                </button>
              ))}
            </div>
          </nav>

          {/* ======================================================== */}
          {/* TAB 1: OVERVIEW                                          */}
          {/* ======================================================== */}
          {activeTab === "overview" && (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:mt-6 lg:grid-cols-12">
              <div className="flex min-w-0 flex-col gap-4 lg:col-span-7">
                {/* COURSES CARD */}
                <div className="rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs sm:p-5">
                  <div className="flex items-center justify-between pb-4">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-5 w-5 text-kd-primary-hover" />
                      <h2 className="font-heading text-base font-bold text-kd-text sm:text-lg">Courses</h2>
                    </div>
                    {courses.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab("courses")}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-kd-primary-hover hover:underline sm:text-sm"
                      >
                        <span>View All Courses</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>

                  {courses.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-kd-border px-4 py-6 text-center text-sm text-kd-text-muted">
                      No published courses yet.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {courses.slice(0, 3).map((course) => (
                        <div
                          key={course.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-kd-border p-3.5 transition-all hover:border-kd-primary/40 hover:bg-kd-surface-alt sm:flex-row sm:items-center"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-kd-surface-alt text-kd-primary-hover shadow-sm">
                              <GraduationCap className="h-6 w-6" />
                            </div>
                            <div className="flex flex-col">
                              <h3 className="font-heading text-sm font-bold leading-tight text-kd-text">
                                {localize(course.title, locale)}
                              </h3>
                              {course.description ? (
                                <p className="mt-1 line-clamp-1 text-xs text-kd-text-muted">
                                  {localize(course.description, locale)}
                                </p>
                              ) : null}
                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-kd-text-muted">
                                <span>{course.modulesCount} Modules</span>
                                <span>•</span>
                                <span>
                                  {course.classesCount} {course.classesCount === 1 ? "Class" : "Classes"}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0 self-end sm:self-center">
                            {course.linkedClassId ? (
                              <Button asChild variant="outline" className={cn(outlineButtonClass, "h-9 px-3 text-xs")}>
                                <Link href={`/classes/${course.linkedClassId}`}>View Details</Link>
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setActiveTab("courses")}
                                className={cn(outlineButtonClass, "h-9 px-3 text-xs")}
                              >
                                View Details
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* CLASSES CARD */}
                <div className="rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs sm:p-5">
                  <div className="flex items-center justify-between pb-4">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-5 w-5 text-kd-primary-hover" />
                      <h2 className="font-heading text-base font-bold text-kd-text sm:text-lg">
                        {t("teacherStorefront.upcomingClasses", "Classes")}
                      </h2>
                    </div>
                    {allClasses.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab("classes")}
                        className="inline-flex items-center gap-1 text-right text-xs font-semibold text-kd-primary-hover hover:underline sm:text-sm"
                      >
                        <span>{t("teacherStorefront.viewAllClasses", "View All Classes")}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>

                  {allClasses.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-kd-border px-4 py-6 text-center text-sm text-kd-text-muted">
                      {t("teacherStorefront.emptyClasses", "No classes currently scheduled for enrollment.")}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {allClasses.slice(0, 3).map((cls) => (
                        <div
                          key={cls.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-kd-border p-3.5 transition-all hover:border-kd-primary/40 hover:bg-kd-surface-alt sm:flex-row sm:items-center"
                        >
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-kd-surface-alt text-kd-primary-hover shadow-sm">
                              <BookOpen className="h-5 w-5" />
                            </div>
                            <div className="flex flex-col">
                              <h3 className="font-heading text-sm font-bold leading-tight text-kd-text">{cls.title}</h3>
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                {cls.grade || cls.subject ? (
                                  <span className="font-medium text-xs text-kd-text-muted">
                                    {[cls.grade, cls.subject].filter(Boolean).join(" • ")}
                                  </span>
                                ) : null}
                                {cls.courseTitle ? (
                                  <span className="rounded-full bg-kd-surface-alt px-2 py-0.5 font-medium text-[11px] text-kd-text-muted">
                                    {localize(cls.courseTitle, locale)}
                                  </span>
                                ) : null}
                                {cls.isLive !== false ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-kd-live/20 bg-kd-live/10 px-2 py-0.5 font-semibold text-[11px] text-kd-live">
                                    <span className="h-1.5 w-1.5 rounded-full bg-kd-live" />
                                    <span>{t("teacherStorefront.liveClass", "Live Class")}</span>
                                  </span>
                                ) : null}
                              </div>
                              {cls.scheduleTime ? (
                                <div className="mt-1 flex items-center gap-1.5 text-xs text-kd-text-muted">
                                  <Clock3 className="h-3.5 w-3.5 text-kd-text-muted" />
                                  <span>{cls.scheduleTime}</span>
                                </div>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2 self-end sm:shrink-0 sm:self-center">
                            {cls.isClassroomBatch ? (
                              <Button asChild variant="outline" className={cn(outlineButtonClass, "h-9 px-3 text-xs")}>
                                <Link href={`/classes/${cls.id}`}>View</Link>
                              </Button>
                            ) : null}
                            <Button
                              size="sm"
                              onClick={() => handleOpenEnrollModal(cls)}
                              className={cn(primaryButtonClass, "h-9 px-3 text-xs")}
                            >
                              {t("teacherStorefront.requestEnrollment", "Request Enrollment")}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* QUIZZES CARD */}
                <div className="rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs sm:p-5">
                  <div className="flex items-center justify-between pb-4">
                    <div className="flex items-center gap-2">
                      <Layers className="h-5 w-5 text-kd-primary-hover" />
                      <h2 className="font-heading text-base font-bold text-kd-text sm:text-lg">
                        {t("teacherStorefront.publishedQuizzes", "Published Quizzes")}
                      </h2>
                    </div>
                    {quizzes.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab("quizzes")}
                        className="inline-flex items-center gap-1 text-right text-xs font-semibold text-kd-primary-hover hover:underline sm:text-sm"
                      >
                        <span>{t("teacherStorefront.viewAllQuizzes", "View All Quizzes")}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>

                  {quizzes.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-kd-border px-4 py-6 text-center text-sm text-kd-text-muted">
                      No published quizzes yet.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {quizzes.slice(0, 3).map((quiz) => (
                        <div
                          key={quiz.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-kd-border p-3.5 transition-all hover:border-kd-primary/40 hover:bg-kd-surface-alt sm:flex-row sm:items-center"
                        >
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-kd-border bg-kd-surface-alt text-kd-primary-hover shadow-sm">
                              <FileCheck className="h-5 w-5" />
                            </div>

                            <div className="flex flex-col">
                              <h3 className="font-heading text-sm font-bold leading-tight text-kd-text">
                                {localize(quiz.title, locale)}
                              </h3>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-kd-text-muted">
                                {quiz.courseTitle ? (
                                  <span className="font-medium">{localize(quiz.courseTitle, locale)}</span>
                                ) : null}
                                {quiz.questionsCount > 0 ? (
                                  <>
                                    {quiz.courseTitle ? <span>•</span> : null}
                                    <span className="inline-flex items-center gap-1">
                                      <HelpCircle className="h-3.5 w-3.5 text-kd-text-muted" />
                                      <span>
                                        {quiz.questionsCount} {t("teacherStorefront.questions", "Questions")}
                                      </span>
                                    </span>
                                  </>
                                ) : null}
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0 self-end sm:self-center">
                            <Button asChild variant="outline" className={cn(outlineButtonClass, "h-9 px-3 text-xs")}>
                              <Link href={`/quiz/${quiz.id}`}>
                                {t("teacherStorefront.startQuiz", "Start Quiz")}
                              </Link>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN */}
              <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
                {/* TIMETABLE CARD */}
                <div className="rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs sm:p-5">
                  <div className="flex items-center justify-between pb-4">
                    <div className="flex items-center gap-2">
                      <CalendarCheck className="h-5 w-5 text-kd-primary-hover" />
                      <h2 className="font-heading text-base font-bold text-kd-text sm:text-lg">
                        {t("teacherStorefront.classTimetable", "Class Timetable")}
                      </h2>
                    </div>
                    {timetableItems.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab("timetable")}
                        className="inline-flex items-center gap-1 text-right text-xs font-semibold text-kd-primary-hover hover:underline"
                      >
                        <span>{t("teacherStorefront.viewFullTimetable", "View Full Timetable")}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    ) : null}
                  </div>

                  {timetableItems.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-kd-border px-4 py-6 text-center text-sm text-kd-text-muted">
                      No class schedule posted yet.
                    </p>
                  ) : (
                    <div className="flex flex-col divide-y divide-kd-border">
                      {timetableItems.slice(0, 5).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2 py-2.5 text-xs sm:text-sm">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="inline-block min-w-[42px] shrink-0 rounded-md bg-kd-surface-alt px-2 py-1 text-center font-bold text-xs text-kd-primary-hover">
                              {item.weekday}
                            </span>
                            <span className="truncate font-semibold text-kd-text">{item.classTitle}</span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 font-medium text-xs text-kd-text-muted">
                            <Clock3 className="h-3.5 w-3.5 text-kd-text-muted" />
                            <span>{item.timeRange}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* CONTACT THE TEACHER */}
                <div id="contact-section" className="scroll-mt-20 rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs sm:p-5">
                  <div className="flex items-center gap-2 pb-2">
                    <Mail className="h-5 w-5 text-kd-primary-hover" />
                    <h2 className="font-heading text-base font-bold text-kd-text sm:text-lg">
                      {t("teacherStorefront.contactTitle", "Contact the Teacher")}
                    </h2>
                  </div>
                  <p className="mb-4 text-xs leading-relaxed text-kd-text-muted">
                    {teacher.contactText ||
                      t(
                        "teacherStorefront.contactSubtitle",
                        "Have a question about classes, enrollment or study materials? Send a message directly to the teacher.",
                      )}
                  </p>

                  {(teacher.contactPhone || teacher.contactWhatsappUrl || teacher.contactAddress) ? (
                    <div className="mb-4 flex flex-col gap-2 rounded-xl border border-kd-border bg-kd-surface-alt p-3 text-xs text-kd-text">
                      {teacher.contactPhone ? (
                        <a href={`tel:${teacher.contactPhone}`} className="flex items-center gap-2 font-medium hover:text-kd-primary-hover">
                          <Phone className="h-3.5 w-3.5 text-kd-primary-hover" />
                          <span>{teacher.contactPhone}</span>
                        </a>
                      ) : null}
                      {teacher.contactAddress ? (
                        <div className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-kd-primary-hover" />
                          <span>{teacher.contactAddress}</span>
                        </div>
                      ) : null}
                      {teacher.contactWhatsappUrl ? (
                        <a
                          href={teacher.contactWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-kd-success/10 px-2.5 py-1 font-semibold text-kd-success hover:bg-kd-success/20"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      ) : null}
                    </div>
                  ) : null}

                  <form onSubmit={handleContactSubmit} className="flex flex-col gap-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-kd-text-muted" aria-hidden />
                        <Input
                          required
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          placeholder={t("teacherStorefront.yourName", "Your name")}
                          aria-label={t("teacherStorefront.yourName", "Your name")}
                          className={cn(formControlClass, "h-10 pl-9")}
                        />
                      </div>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-kd-text-muted" aria-hidden />
                        <Input
                          required
                          value={contactForm.contact}
                          onChange={(e) => setContactForm({ ...contactForm, contact: e.target.value })}
                          placeholder={t("teacherStorefront.yourEmail", "Your email or mobile")}
                          aria-label={t("teacherStorefront.yourEmail", "Your email or mobile")}
                          className={cn(formControlClass, "h-10 pl-9")}
                        />
                      </div>
                    </div>

                    <div className="relative">
                      <MessageSquare className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-kd-text-muted" aria-hidden />
                      <Textarea
                        required
                        rows={3}
                        value={contactForm.message}
                        onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        placeholder={t("teacherStorefront.yourMessage", "Type your message...")}
                        aria-label={t("teacherStorefront.yourMessage", "Type your message...")}
                        className={cn(formControlClass, "resize-none pl-9")}
                      />
                    </div>

                    {contactStatus === "success" && (
                      <div role="status" className="flex items-center gap-2 rounded-lg bg-kd-success/10 p-2.5 text-sm font-medium text-kd-success">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-kd-success" />
                        <span>{contactMessage}</span>
                      </div>
                    )}

                    {contactStatus === "error" && (
                      <div role="alert" className="flex items-center gap-2 rounded-lg bg-kd-live/10 p-2.5 text-sm font-medium text-kd-live">
                        <span>{contactMessage}</span>
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={contactSubmitting}
                      className={cn(primaryButtonClass, "mt-1 w-full gap-2")}
                    >
                      {contactSubmitting ? (
                        <>
                          <Spinner className="h-4 w-4" />
                          <span>{t("teacherStorefront.sending", "Sending...")}</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span>{t("teacherStorefront.sendMessage", "Send Message")}</span>
                        </>
                      )}
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: COURSES                                           */}
          {/* ======================================================== */}
          {activeTab === "courses" && (
            <div className="mt-6 flex flex-col gap-6">
              <div>
                <h2 className="font-heading text-xl font-bold text-kd-text sm:text-2xl">Courses</h2>
                <p className="mt-1 text-sm text-kd-text-muted">
                  Published courses and modules created by {teacher.displayName}.
                </p>
              </div>

              {courses.length === 0 ? (
                <div className="rounded-2xl border border-kd-border bg-kd-surface p-12 text-center text-sm text-kd-text-muted">
                  No published courses yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 min-[1440px]:grid-cols-4">
                  {courses.map((course) => (
                    <div
                      key={course.id}
                      className="flex flex-col justify-between rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs transition-colors hover:border-kd-primary/50"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-kd-surface-alt px-2.5 py-0.5 font-semibold text-xs text-kd-primary-hover">
                            {course.modulesCount} {course.modulesCount === 1 ? "Module" : "Modules"}
                          </span>
                          <span className="font-medium text-xs text-kd-text-muted">
                            {course.classesCount} {course.classesCount === 1 ? "Class" : "Classes"}
                          </span>
                        </div>

                        <h3 className="mt-3 font-heading text-lg font-bold leading-snug text-kd-text">
                          {localize(course.title, locale)}
                        </h3>
                        {course.description ? (
                          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-kd-text-muted">
                            {localize(course.description, locale)}
                          </p>
                        ) : null}

                        {course.modules && course.modules.length > 0 ? (
                          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-kd-border pt-3">
                            {course.modules.slice(0, 4).map((m) => (
                              <span
                                key={m.id}
                                className="rounded-md bg-kd-surface-alt px-2 py-0.5 font-medium text-[11px] text-kd-text"
                              >
                                {localize(m.title, locale)}
                              </span>
                            ))}
                            {course.modules.length > 4 ? (
                              <span className="px-1 text-[11px] text-kd-text-muted">
                                +{course.modules.length - 4} more
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 pt-2">
                        {course.linkedClassId ? (
                          <Button asChild className={cn(primaryButtonClass, "flex-1 px-3")}>
                            <Link href={`/classes/${course.linkedClassId}`}>View Details</Link>
                          </Button>
                        ) : null}
                        {course.quizzesCount > 0 ? (
                          <Button
                            asChild
                            variant={course.linkedClassId ? "outline" : "default"}
                            className={cn(course.linkedClassId ? outlineButtonClass : primaryButtonClass, "flex-1 px-3")}
                          >
                            <Link href={`/quiz/course/${course.id}`}>Browse Quizzes</Link>
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: CLASSES                                           */}
          {/* ======================================================== */}
          {activeTab === "classes" && (
            <div className="mt-6 flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-xl font-bold text-kd-text sm:text-2xl">
                    {t("teacherStorefront.tabs.classes", "Classes")}
                  </h2>
                  <p className="mt-1 text-sm text-kd-text-muted">
                    Active batches and classes led by {teacher.displayName}.
                  </p>
                </div>
                {allClasses.length > 0 ? (
                  <Button
                    onClick={() => handleOpenEnrollModal()}
                    className={primaryButtonClass}
                  >
                    <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                    Request Enrollment
                  </Button>
                ) : null}
              </div>

              {allClasses.length === 0 ? (
                <div className="rounded-2xl border border-kd-border bg-kd-surface p-12 text-center text-sm text-kd-text-muted">
                  {t("teacherStorefront.emptyClasses", "No classes currently scheduled for enrollment.")}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 min-[1440px]:grid-cols-4">
                  {allClasses.map((cls) => (
                    <div
                      key={cls.id}
                      className="flex flex-col justify-between rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs transition-colors hover:border-kd-primary/50"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-kd-surface-alt px-2.5 py-0.5 font-semibold text-xs text-kd-primary-hover">
                            {[cls.grade, cls.subject].filter(Boolean).join(" • ") ||
                              (cls.courseTitle ? localize(cls.courseTitle, locale) : "Class")}
                          </span>
                          {cls.isLive !== false ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-kd-live/20 bg-kd-live/10 px-2 py-0.5 font-semibold text-[11px] text-kd-live">
                              <span className="h-1.5 w-1.5 rounded-full bg-kd-live" />
                              <span>Live</span>
                            </span>
                          ) : null}
                        </div>

                        <h3 className="mt-3 font-heading text-lg font-bold leading-snug text-kd-text">{cls.title}</h3>
                        {cls.description ? (
                          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-kd-text-muted">{cls.description}</p>
                        ) : null}

                        <div className="mt-4 flex flex-col gap-1.5 border-t border-kd-border pt-3 text-xs text-kd-text-muted">
                          {cls.scheduleTime ? (
                            <div className="flex items-center gap-1.5">
                              <Clock3 className="h-3.5 w-3.5 text-kd-text-muted" />
                              <span>{cls.scheduleTime}</span>
                            </div>
                          ) : null}
                          {cls.feeLabel ? (
                            <div className="mt-1 text-sm font-bold text-kd-success">{cls.feeLabel}</div>
                          ) : null}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 pt-2">
                        {cls.isClassroomBatch ? (
                          <Button asChild variant="outline" className={cn(outlineButtonClass, "flex-1 px-3")}>
                            <Link href={`/classes/${cls.id}`}>Class Details</Link>
                          </Button>
                        ) : null}
                        <Button
                          onClick={() => handleOpenEnrollModal(cls)}
                          className={cn(primaryButtonClass, "flex-1 px-3")}
                        >
                          {t("teacherStorefront.requestEnrollment", "Request Enrollment")}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 4: TIMETABLE                                         */}
          {/* ======================================================== */}
          {activeTab === "timetable" && (
            <div className="mt-6 flex flex-col gap-6">
              <div>
                <h2 className="font-heading text-xl font-bold text-kd-text sm:text-2xl">
                  {t("teacherStorefront.tabs.timetable", "Timetable")}
                </h2>
                <p className="mt-1 text-sm text-kd-text-muted">Class schedule and upcoming sessions.</p>
              </div>

              {timetableItems.length === 0 ? (
                <div className="rounded-2xl border border-kd-border bg-kd-surface p-12 text-center text-sm text-kd-text-muted">
                  No class schedule posted yet.
                </div>
              ) : (
                <div className="rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs sm:p-5">
                  <div className="flex flex-col divide-y divide-kd-border">
                    {timetableItems.map((item) => {
                      const matchedClass = item.classId ? allClasses.find((c) => c.id === item.classId) : undefined;
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-center gap-3">
                            <span className="inline-block min-w-[50px] rounded-lg bg-kd-surface-alt py-1.5 text-center font-extrabold text-sm text-kd-primary-hover">
                              {item.weekday}
                            </span>
                            <div>
                              <h3 className="font-bold text-sm text-kd-text sm:text-base">{item.classTitle}</h3>
                              {item.subtitle ? <span className="text-xs text-kd-text-muted">{item.subtitle}</span> : null}
                            </div>
                          </div>

                          <div className="flex items-center gap-4 self-end sm:self-center">
                            <div className="flex items-center gap-1.5 font-semibold text-xs text-kd-text-muted">
                              <Clock3 className="h-4 w-4 text-kd-primary-hover" />
                              <span>{item.timeRange}</span>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => handleOpenEnrollModal(matchedClass)}
                              className={cn(primaryButtonClass, "h-9 px-3 text-xs")}
                            >
                              Enroll
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 5: QUIZZES                                           */}
          {/* ======================================================== */}
          {activeTab === "quizzes" && (
            <div className="mt-6 flex flex-col gap-6">
              <div>
                <h2 className="font-heading text-xl font-bold text-kd-text sm:text-2xl">
                  {t("teacherStorefront.tabs.quizzes", "Quizzes")}
                </h2>
                <p className="mt-1 text-sm text-kd-text-muted">
                  Practice tests and assessments created by {teacher.displayName}.
                </p>
              </div>

              {quizzes.length === 0 ? (
                <div className="rounded-2xl border border-kd-border bg-kd-surface p-12 text-center text-sm text-kd-text-muted">
                  No published quizzes yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 min-[1440px]:grid-cols-4">
                  {quizzes.map((quiz) => (
                    <div
                      key={quiz.id}
                      className="flex flex-col justify-between rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs transition-colors hover:border-kd-primary/50"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          {quiz.courseTitle ? (
                            <span className="rounded-full bg-kd-surface-alt px-2.5 py-0.5 font-semibold text-xs text-kd-primary-hover">
                              {localize(quiz.courseTitle, locale)}
                            </span>
                          ) : (
                            <span />
                          )}
                          {quiz.durationMinutes > 0 ? (
                            <div className="flex items-center gap-1 text-xs text-kd-text-muted">
                              <Clock3 className="h-3.5 w-3.5" />
                              <span>
                                {quiz.durationMinutes} {t("teacherStorefront.minutes", "min")}
                              </span>
                            </div>
                          ) : null}
                        </div>

                        <h3 className="mt-3 font-heading text-lg font-bold leading-snug text-kd-text">
                          {localize(quiz.title, locale)}
                        </h3>
                        {quiz.description ? (
                          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-kd-text-muted">
                            {localize(quiz.description, locale)}
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-5 border-t border-kd-border pt-3">
                        <div className="mb-3 flex items-center justify-between font-medium text-xs text-kd-text-muted">
                          <span>
                            {quiz.questionsCount} {t("teacherStorefront.questions", "Questions")}
                          </span>
                          <span
                            className={cn(
                              "font-semibold",
                              quiz.requiresUnlock ? "text-kd-primary-hover" : "text-kd-success",
                            )}
                          >
                            {quiz.requiresUnlock
                              ? quiz.priceLkr
                                ? `LKR ${quiz.priceLkr.toLocaleString()}`
                                : "Unlock required"
                              : "Free Practice"}
                          </span>
                        </div>
                        <Button asChild className={cn(primaryButtonClass, "w-full")}>
                          <Link href={`/quiz/${quiz.id}`}>
                            {t("teacherStorefront.startQuiz", "Start Quiz")}
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 6: ABOUT                                             */}
          {/* ======================================================== */}
          {activeTab === "about" && (
            <div className="mt-6 flex flex-col gap-6">
              <div className="rounded-2xl border border-kd-border bg-kd-surface p-6 shadow-sm sm:p-8">
                <h2 className="font-heading text-xl font-bold text-kd-text sm:text-2xl">About {teacher.displayName}</h2>
                <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-kd-text">
                  {teacher.aboutText ? (
                    <p className="whitespace-pre-wrap">{teacher.aboutText}</p>
                  ) : teacher.description ? (
                    <p className="whitespace-pre-wrap">{teacher.description}</p>
                  ) : (
                    <p className="text-kd-text-muted">No detailed bio added yet.</p>
                  )}

                  {teacher.contactText ? (
                    <div className="border-t border-kd-border pt-4">
                      <h3 className="font-bold text-base text-kd-text">Contact Note</h3>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-kd-text-muted">{teacher.contactText}</p>
                    </div>
                  ) : null}

                  {(teacher.contactPhone || teacher.contactWhatsappUrl || teacher.contactAddress) ? (
                    <div className="flex flex-wrap items-center gap-4 border-t border-kd-border pt-4">
                      {teacher.contactPhone ? (
                        <div className="flex items-center gap-2 font-semibold text-xs text-kd-text">
                          <Phone className="h-4 w-4 text-kd-primary-hover" />
                          <span>{teacher.contactPhone}</span>
                        </div>
                      ) : null}
                      {teacher.contactAddress ? (
                        <div className="flex items-center gap-2 font-semibold text-xs text-kd-text">
                          <MapPin className="h-4 w-4 text-kd-primary-hover" />
                          <span>{teacher.contactAddress}</span>
                        </div>
                      ) : null}
                      {teacher.contactWhatsappUrl ? (
                        <a
                          href={teacher.contactWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-lg bg-kd-success/10 px-3 py-1.5 font-semibold text-xs text-kd-success hover:bg-kd-success/20"
                        >
                          <MessageSquare className="h-4 w-4" />
                          <span>WhatsApp</span>
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* ENROLLMENT REQUEST MODAL                                 */}
        {/* ======================================================== */}
        <Dialog open={enrollModalOpen} onOpenChange={setEnrollModalOpen}>
          <DialogContent
            showCloseButton={false}
            className="block max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-kd-border bg-kd-surface p-5 text-kd-text shadow-xl ring-0 motion-reduce:animate-none sm:max-w-md sm:p-6"
            onPointerDownOutside={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              enrollTriggerRef.current?.focus();
            }}
          >
            <button
              type="button"
              aria-label={t("teacherStorefront.enrollmentModal.close", "Close")}
              onClick={() => setEnrollModalOpen(false)}
              className="absolute right-3 top-3 inline-flex size-10 items-center justify-center rounded-lg text-kd-text-muted hover:bg-kd-surface-alt hover:text-kd-text focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-kd-primary/40"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2.5 pr-11">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-kd-surface-alt text-kd-primary-hover">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="font-heading text-base font-bold text-kd-text">
                  {t("teacherStorefront.enrollmentModal.title", "Request Class Enrollment")}
                </DialogTitle>
                <DialogDescription className="text-xs text-kd-text-muted">{teacher.displayName}</DialogDescription>
              </div>
            </div>

            {enrollSuccessMessage ? (
              <div className="py-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-kd-success/20 text-kd-success">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h4 className="mt-3 font-bold text-base text-kd-text">
                  {t("teacherStorefront.enrollmentModal.successTitle", "Enrollment Request Sent!")}
                </h4>
                <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-kd-text-muted">
                  {enrollSuccessMessage}
                </p>
                <Button
                  onClick={() => setEnrollModalOpen(false)}
                  className={cn(primaryButtonClass, "mt-6 w-full")}
                >
                  {t("teacherStorefront.enrollmentModal.close", "Close")}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleEnrollSubmit} className="mt-4 flex flex-col gap-3.5">
                {allClasses.length > 0 ? (
                  <div>
                    <label htmlFor="teacher-enrollment-class" className="mb-1 block text-sm font-semibold text-kd-text">
                      {t("teacherStorefront.enrollmentModal.selectedClass", "Selected Class")}
                    </label>
                    <select
                      id="teacher-enrollment-class"
                      value={selectedClassForEnroll?.id || ""}
                      onChange={(e) => {
                        const found = allClasses.find((c) => c.id === e.target.value);
                        setSelectedClassForEnroll(found || null);
                      }}
                      className={cn(formControlClass, "h-10 w-full rounded-lg border px-3 text-base focus-visible:outline-hidden focus-visible:ring-2 md:text-sm")}
                    >
                      {allClasses.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.title} {cls.feeLabel ? `(${cls.feeLabel})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <div>
                  <label htmlFor="teacher-enrollment-name" className="mb-1 block text-sm font-semibold text-kd-text">
                    {t("teacherStorefront.enrollmentModal.studentName", "Student Full Name")} *
                  </label>
                  <Input
                    id="teacher-enrollment-name"
                    required
                    value={enrollForm.studentName}
                    onChange={(e) => setEnrollForm({ ...enrollForm, studentName: e.target.value })}
                    placeholder="e.g. Kasun Perera"
                    className={cn(formControlClass, "h-10")}
                  />
                </div>

                <div>
                  <label htmlFor="teacher-enrollment-mobile" className="mb-1 block text-sm font-semibold text-kd-text">
                    {t("teacherStorefront.enrollmentModal.mobileNumber", "Mobile Number (07XXXXXXXX)")} *
                  </label>
                  <Input
                    id="teacher-enrollment-mobile"
                    required
                    type="tel"
                    value={enrollForm.mobileNumber}
                    onChange={(e) => setEnrollForm({ ...enrollForm, mobileNumber: e.target.value })}
                    placeholder="0771234567"
                    className={cn(formControlClass, "h-10")}
                  />
                </div>

                <div>
                  <label htmlFor="teacher-enrollment-email" className="mb-1 block text-sm font-semibold text-kd-text">
                    {t("teacherStorefront.enrollmentModal.email", "Email Address (Optional)")}
                  </label>
                  <Input
                    id="teacher-enrollment-email"
                    type="email"
                    value={enrollForm.email}
                    onChange={(e) => setEnrollForm({ ...enrollForm, email: e.target.value })}
                    placeholder="kasun@example.com"
                    className={cn(formControlClass, "h-10")}
                  />
                </div>

                <div>
                  <label htmlFor="teacher-enrollment-note" className="mb-1 block text-sm font-semibold text-kd-text">
                    {t("teacherStorefront.enrollmentModal.note", "Message or Note (Optional)")}
                  </label>
                  <Textarea
                    id="teacher-enrollment-note"
                    rows={2}
                    value={enrollForm.note}
                    onChange={(e) => setEnrollForm({ ...enrollForm, note: e.target.value })}
                    placeholder="Any specific questions about batch schedule or materials..."
                    className={cn(formControlClass, "resize-none")}
                  />
                </div>

                {enrollErrorMessage && (
                  <div role="alert" className="rounded-lg bg-kd-live/10 p-2 text-sm font-medium text-kd-live">
                    {enrollErrorMessage}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={enrollSubmitting}
                  className={cn(primaryButtonClass, "mt-2 w-full")}
                >
                  {enrollSubmitting ? (
                    <>
                      <Spinner className="mr-2 h-4 w-4" />
                      <span>{t("teacherStorefront.enrollmentModal.submitting", "Submitting...")}</span>
                    </>
                  ) : (
                    <span>{t("teacherStorefront.enrollmentModal.submit", "Submit Request")}</span>
                  )}
                </Button>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </PublicQuizShell>
  );
}
