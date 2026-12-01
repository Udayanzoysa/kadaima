"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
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
import { PublicCenteredError } from "@/components/site/public-feedback";
import { Button } from "@/components/ui/button";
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
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  if (loading) {
    return (
      <PublicQuizShell>
        <div className="mx-auto max-w-6xl px-4 py-12">
          <PublicContentSkeleton />
        </div>
      </PublicQuizShell>
    );
  }

  if (error || !teacher) {
    return (
      <PublicQuizShell>
        <div className="mx-auto max-w-4xl px-4 py-16">
          <PublicCenteredError message={error || "This educator profile is currently not available."} />
          <div className="mt-6 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              Return to Homepage
            </Link>
          </div>
        </div>
      </PublicQuizShell>
    );
  }

  const profileImageUrl = resolveTeacherMediaUrl(teacher.sideBannerUrl);

  const teacherBrandSlot = (
    <Link href={`/t/${teacher.slug}`} className="group flex items-center gap-2.5 transition-opacity hover:opacity-90">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 ring-2 ring-blue-500/20">
        {profileImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profileImageUrl} alt={teacher.displayName} className="h-full w-full object-cover object-top" />
        ) : (
          <span className="font-bold text-xs text-blue-700">{teacher.displayName.charAt(0).toUpperCase()}</span>
        )}
      </div>
      <div className="flex flex-col text-left leading-tight">
        <span className="font-bold text-base text-slate-900 transition-colors group-hover:text-blue-600 sm:text-lg">
          {teacher.displayName}
        </span>
      </div>
    </Link>
  );

  const stats: TeacherStats = {
    studentsCount: teacher.stats?.studentsCount ?? 0,
    classesCount: teacher.stats?.classesCount ?? allClasses.length,
    coursesCount: teacher.stats?.coursesCount ?? courses.length,
    quizzesCount: quizzes.length > 0 ? quizzes.length : (teacher.stats?.quizzesCount ?? 0),
  };

  return (
    <PublicQuizShell brandSlot={teacherBrandSlot}>
      <main className="min-h-screen bg-[#f8fbff]/70 pb-20 pt-4 sm:pt-6">
        <div className="mx-auto max-w-6xl px-3 sm:px-4 md:px-6">
          {/* ======================================================== */}
          {/* TEACHER HERO HEADER                                      */}
          {/* ======================================================== */}
          <section className="relative overflow-hidden rounded-3xl border border-blue-100/90 bg-gradient-to-r from-blue-50/90 via-sky-50/80 to-blue-100/70 p-6 shadow-sm sm:p-8 md:p-10">
            <div
              className="pointer-events-none absolute right-4 top-2 select-none opacity-25 md:right-8 md:top-4"
              aria-hidden="true"
            >
              <svg width="200" height="160" viewBox="0 0 220 180" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M125 140 L135 175 L155 175 L165 140 Z"
                  fill="#3b82f6"
                  fillOpacity="0.15"
                  stroke="#2563eb"
                  strokeWidth="1.5"
                />
                <line x1="138" y1="140" x2="128" y2="105" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="146" y1="140" x2="146" y2="98" stroke="#1d4ed8" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="154" y1="140" x2="164" y2="108" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="150" y="152" width="60" height="10" rx="2" fill="#bfdbfe" stroke="#1e40af" strokeWidth="1.2" />
                <rect x="145" y="163" width="70" height="11" rx="2" fill="#93c5fd" stroke="#1e40af" strokeWidth="1.2" />
              </svg>
            </div>

            <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm ring-4 ring-white/90 sm:h-28 sm:w-28">
                  {profileImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profileImageUrl}
                      alt={teacher.displayName}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-blue-100 font-bold text-2xl text-blue-700">
                      {teacher.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <h1 className="font-extrabold text-2xl tracking-tight text-slate-900 sm:text-3xl">
                      {teacher.displayName}
                    </h1>
                    <span title="Verified Kadaima Educator" className="inline-flex text-blue-600">
                      <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1.2 14.2l-3.5-3.5 1.4-1.4 2.1 2.1 5.6-5.6 1.4 1.4-7 7z" />
                      </svg>
                    </span>
                  </div>

                  {teacher.title ? <p className="mt-1 font-semibold text-sm text-slate-600">{teacher.title}</p> : null}

                  {teacher.subject ? (
                    <div className="mt-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-white/80 px-3 py-0.5 font-semibold text-xs text-blue-700">
                        <GraduationCap className="h-3.5 w-3.5" />
                        <span>{teacher.subject}</span>
                      </span>
                    </div>
                  ) : null}

                  {teacher.description ? (
                    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">{teacher.description}</p>
                  ) : null}

                  <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 font-semibold text-xs text-slate-700">
                    {stats.studentsCount > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-blue-600" />
                        <span>
                          {stats.studentsCount.toLocaleString()} {t("teacherStorefront.students", "Students")}
                        </span>
                      </div>
                    ) : null}

                    <div className="flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 text-blue-600" />
                      <span>
                        {stats.coursesCount} {stats.coursesCount === 1 ? "Course" : "Courses"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-blue-600" />
                      <span>
                        {stats.classesCount} {stats.classesCount === 1 ? "Class" : t("teacherStorefront.classes", "Classes")}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Layers className="h-4 w-4 text-blue-600" />
                      <span>
                        {stats.quizzesCount} {stats.quizzesCount === 1 ? "Quiz" : t("teacherStorefront.quizzes", "Quizzes")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-row gap-3 pt-2 sm:flex-col lg:flex-row lg:pt-0">
                <Button
                  onClick={() => handleOpenEnrollModal()}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 font-semibold text-sm text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{t("teacherStorefront.requestEnrollment", "Request Enrollment")}</span>
                </Button>

                <Button
                  variant="outline"
                  onClick={scrollToContact}
                  className="inline-flex items-center gap-2 rounded-xl border-blue-200 bg-white px-5 py-2.5 font-semibold text-sm text-slate-700 shadow-sm transition-all hover:bg-slate-50"
                >
                  <Mail className="h-4 w-4 text-blue-600" />
                  <span>{t("teacherStorefront.contactTeacher", "Contact Teacher")}</span>
                </Button>
              </div>
            </div>
          </section>

          {/* ======================================================== */}
          {/* TAB NAVIGATION                                           */}
          {/* ======================================================== */}
          <nav className="mt-8 flex items-center border-b border-slate-200/90 font-medium text-sm">
            <div className="scrollbar-none flex gap-2 overflow-x-auto pb-px sm:gap-6">
              <button
                onClick={() => setActiveTab("overview")}
                className={cn(
                  "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 font-semibold transition-colors sm:px-4",
                  activeTab === "overview"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-600 hover:text-slate-900",
                )}
              >
                <span>{t("teacherStorefront.tabs.overview", "Overview")}</span>
              </button>

              <button
                onClick={() => setActiveTab("courses")}
                className={cn(
                  "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 font-semibold transition-colors sm:px-4",
                  activeTab === "courses"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-600 hover:text-slate-900",
                )}
              >
                <GraduationCap className="h-4 w-4" />
                <span>Courses</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{courses.length}</span>
              </button>

              <button
                onClick={() => setActiveTab("classes")}
                className={cn(
                  "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 font-semibold transition-colors sm:px-4",
                  activeTab === "classes"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-600 hover:text-slate-900",
                )}
              >
                <BookOpen className="h-4 w-4" />
                <span>{t("teacherStorefront.tabs.classes", "Classes")}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{allClasses.length}</span>
              </button>

              <button
                onClick={() => setActiveTab("timetable")}
                className={cn(
                  "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 font-semibold transition-colors sm:px-4",
                  activeTab === "timetable"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-600 hover:text-slate-900",
                )}
              >
                <CalendarDays className="h-4 w-4" />
                <span>{t("teacherStorefront.tabs.timetable", "Timetable")}</span>
              </button>

              <button
                onClick={() => setActiveTab("quizzes")}
                className={cn(
                  "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 font-semibold transition-colors sm:px-4",
                  activeTab === "quizzes"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-600 hover:text-slate-900",
                )}
              >
                <Layers className="h-4 w-4" />
                <span>{t("teacherStorefront.tabs.quizzes", "Quizzes")}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{quizzes.length}</span>
              </button>

              <button
                onClick={() => setActiveTab("about")}
                className={cn(
                  "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 font-semibold transition-colors sm:px-4",
                  activeTab === "about"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-600 hover:text-slate-900",
                )}
              >
                <HelpCircle className="h-4 w-4" />
                <span>{t("teacherStorefront.tabs.about", "About")}</span>
              </button>
            </div>
          </nav>

          {/* ======================================================== */}
          {/* TAB 1: OVERVIEW                                          */}
          {/* ======================================================== */}
          {activeTab === "overview" && (
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="flex flex-col gap-6 lg:col-span-7">
                {/* COURSES CARD */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between pb-4">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-5 w-5 text-blue-600" />
                      <h2 className="font-bold text-base text-slate-900 sm:text-lg">Courses</h2>
                    </div>
                    {courses.length > 0 ? (
                      <button
                        onClick={() => setActiveTab("courses")}
                        className="inline-flex items-center gap-1 font-semibold text-xs text-blue-600 hover:text-blue-700 hover:underline sm:text-sm"
                      >
                        <span>View All Courses</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>

                  {courses.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                      No published courses yet.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {courses.slice(0, 3).map((course) => (
                        <div
                          key={course.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-3.5 transition-all hover:border-blue-200 hover:bg-blue-50/20 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
                              <GraduationCap className="h-6 w-6" />
                            </div>
                            <div className="flex flex-col">
                              <h3 className="font-bold text-sm text-slate-900 leading-tight">
                                {localize(course.title, locale)}
                              </h3>
                              {course.description ? (
                                <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                                  {localize(course.description, locale)}
                                </p>
                              ) : null}
                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <span>{course.modulesCount} Modules</span>
                                <span>•</span>
                                <span>{course.classesCount} Classes</span>
                                <span>•</span>
                                <span>{course.quizzesCount} Quizzes</span>
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0 self-end sm:self-center">
                            {course.quizzesCount > 0 ? (
                              <Link href={`/quiz/course/${course.id}`}>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="rounded-lg border-blue-200 font-semibold text-xs text-blue-700 hover:bg-blue-50"
                                >
                                  Explore Quizzes
                                </Button>
                              </Link>
                            ) : course.linkedClassId ? (
                              <Link href={`/classes/${course.linkedClassId}`}>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="rounded-lg border-blue-200 font-semibold text-xs text-blue-700 hover:bg-blue-50"
                                >
                                  View Class
                                </Button>
                              </Link>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setActiveTab("courses")}
                                className="rounded-lg border-blue-200 font-semibold text-xs text-blue-700 hover:bg-blue-50"
                              >
                                Details
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* CLASSES CARD */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between pb-4">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-5 w-5 text-blue-600" />
                      <h2 className="font-bold text-base text-slate-900 sm:text-lg">
                        {t("teacherStorefront.upcomingClasses", "Classes")}
                      </h2>
                    </div>
                    {allClasses.length > 0 ? (
                      <button
                        onClick={() => setActiveTab("classes")}
                        className="inline-flex items-center gap-1 font-semibold text-xs text-blue-600 hover:text-blue-700 hover:underline sm:text-sm"
                      >
                        <span>{t("teacherStorefront.viewAllClasses", "View All Classes")}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>

                  {allClasses.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                      {t("teacherStorefront.emptyClasses", "No classes currently scheduled for enrollment.")}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {allClasses.slice(0, 3).map((cls) => (
                        <div
                          key={cls.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-3.5 transition-all hover:border-blue-200 hover:bg-blue-50/20 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm">
                              <BookOpen className="h-5 w-5" />
                            </div>
                            <div className="flex flex-col">
                              <h3 className="font-bold text-sm text-slate-900 leading-tight">{cls.title}</h3>
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                {cls.grade || cls.subject ? (
                                  <span className="font-medium text-xs text-slate-500">
                                    {[cls.grade, cls.subject].filter(Boolean).join(" • ")}
                                  </span>
                                ) : null}
                                {cls.courseTitle ? (
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-[11px] text-slate-600">
                                    {localize(cls.courseTitle, locale)}
                                  </span>
                                ) : null}
                                {cls.isLive !== false ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-semibold text-[11px] text-rose-600">
                                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" />
                                    <span>{t("teacherStorefront.liveClass", "Live Class")}</span>
                                  </span>
                                ) : null}
                              </div>
                              {cls.scheduleTime ? (
                                <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                  <Clock3 className="h-3.5 w-3.5 text-slate-400" />
                                  <span>{cls.scheduleTime}</span>
                                </div>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                            {cls.isClassroomBatch ? (
                              <Link href={`/classes/${cls.id}`}>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="rounded-lg border-slate-200 text-xs font-semibold text-slate-700"
                                >
                                  View
                                </Button>
                              </Link>
                            ) : null}
                            <Button
                              size="sm"
                              onClick={() => handleOpenEnrollModal(cls)}
                              className="rounded-lg bg-blue-600 px-4 py-1.5 font-semibold text-xs text-white shadow-sm hover:bg-blue-700"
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
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between pb-4">
                    <div className="flex items-center gap-2">
                      <Layers className="h-5 w-5 text-blue-600" />
                      <h2 className="font-bold text-base text-slate-900 sm:text-lg">
                        {t("teacherStorefront.publishedQuizzes", "Published Quizzes")}
                      </h2>
                    </div>
                    {quizzes.length > 0 ? (
                      <button
                        onClick={() => setActiveTab("quizzes")}
                        className="inline-flex items-center gap-1 font-semibold text-xs text-blue-600 hover:text-blue-700 hover:underline sm:text-sm"
                      >
                        <span>{t("teacherStorefront.viewAllQuizzes", "View All Quizzes")}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>

                  {quizzes.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                      No published quizzes yet.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {quizzes.slice(0, 3).map((quiz) => (
                        <div
                          key={quiz.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-3.5 transition-all hover:border-blue-200 hover:bg-blue-50/20 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-purple-100 bg-purple-50 text-purple-600 shadow-sm">
                              <FileCheck className="h-5 w-5" />
                            </div>

                            <div className="flex flex-col">
                              <h3 className="font-bold text-sm text-slate-900 leading-tight">
                                {localize(quiz.title, locale)}
                              </h3>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                {quiz.courseTitle ? (
                                  <span className="font-medium">{localize(quiz.courseTitle, locale)}</span>
                                ) : null}
                                {quiz.questionsCount > 0 ? (
                                  <>
                                    {quiz.courseTitle ? <span>•</span> : null}
                                    <span className="inline-flex items-center gap-1">
                                      <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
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
                            <Link href={`/quiz/${quiz.id}`}>
                              <Button
                                variant="outline"
                                size="sm"
                                className="rounded-lg border-blue-200 font-semibold text-xs text-blue-700 hover:bg-blue-50 hover:text-blue-800"
                              >
                                {t("teacherStorefront.startQuiz", "Start Quiz")}
                              </Button>
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN */}
              <div className="flex flex-col gap-6 lg:col-span-5">
                {/* TIMETABLE CARD */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between pb-4">
                    <div className="flex items-center gap-2">
                      <CalendarCheck className="h-5 w-5 text-blue-600" />
                      <h2 className="font-bold text-base text-slate-900 sm:text-lg">
                        {t("teacherStorefront.classTimetable", "Class Timetable")}
                      </h2>
                    </div>
                    {timetableItems.length > 0 ? (
                      <button
                        onClick={() => setActiveTab("timetable")}
                        className="inline-flex items-center gap-1 font-semibold text-xs text-blue-600 hover:text-blue-700 hover:underline"
                      >
                        <span>{t("teacherStorefront.viewFullTimetable", "View Full Timetable")}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    ) : null}
                  </div>

                  {timetableItems.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                      No class schedule posted yet.
                    </p>
                  ) : (
                    <div className="flex flex-col divide-y divide-slate-100">
                      {timetableItems.slice(0, 5).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2 py-2.5 text-xs sm:text-sm">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="inline-block min-w-[42px] shrink-0 rounded-md bg-blue-50 px-2 py-1 text-center font-bold text-xs text-blue-700">
                              {item.weekday}
                            </span>
                            <span className="truncate font-semibold text-slate-800">{item.classTitle}</span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 font-medium text-xs text-slate-500">
                            <Clock3 className="h-3.5 w-3.5 text-slate-400" />
                            <span>{item.timeRange}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* CONTACT THE TEACHER */}
                <div id="contact-section" className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center gap-2 pb-2">
                    <Mail className="h-5 w-5 text-blue-600" />
                    <h2 className="font-bold text-base text-slate-900 sm:text-lg">
                      {t("teacherStorefront.contactTitle", "Contact the Teacher")}
                    </h2>
                  </div>
                  <p className="mb-4 text-xs leading-relaxed text-slate-500">
                    {teacher.contactText ||
                      t(
                        "teacherStorefront.contactSubtitle",
                        "Have a question about classes, enrollment or study materials? Send a message directly to the teacher.",
                      )}
                  </p>

                  {(teacher.contactPhone || teacher.contactWhatsappUrl || teacher.contactAddress) ? (
                    <div className="mb-4 flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs text-slate-700">
                      {teacher.contactPhone ? (
                        <a href={`tel:${teacher.contactPhone}`} className="flex items-center gap-2 font-medium hover:text-blue-600">
                          <Phone className="h-3.5 w-3.5 text-blue-600" />
                          <span>{teacher.contactPhone}</span>
                        </a>
                      ) : null}
                      {teacher.contactAddress ? (
                        <div className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                          <span>{teacher.contactAddress}</span>
                        </div>
                      ) : null}
                      {teacher.contactWhatsappUrl ? (
                        <a
                          href={teacher.contactWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-100"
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
                        <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <Input
                          required
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          placeholder={t("teacherStorefront.yourName", "Your name")}
                          className="rounded-xl border-slate-200 pl-9 text-xs sm:text-sm"
                        />
                      </div>
                      <div className="relative">
                        <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <Input
                          required
                          value={contactForm.contact}
                          onChange={(e) => setContactForm({ ...contactForm, contact: e.target.value })}
                          placeholder={t("teacherStorefront.yourEmail", "Your email or mobile")}
                          className="rounded-xl border-slate-200 pl-9 text-xs sm:text-sm"
                        />
                      </div>
                    </div>

                    <div className="relative">
                      <MessageSquare className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Textarea
                        required
                        rows={3}
                        value={contactForm.message}
                        onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        placeholder={t("teacherStorefront.yourMessage", "Type your message...")}
                        className="resize-none rounded-xl border-slate-200 pl-9 text-xs sm:text-sm"
                      />
                    </div>

                    {contactStatus === "success" && (
                      <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 font-medium text-xs text-emerald-700">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{contactMessage}</span>
                      </div>
                    )}

                    {contactStatus === "error" && (
                      <div className="flex items-center gap-2 rounded-lg bg-rose-50 p-2.5 font-medium text-xs text-rose-700">
                        <span>{contactMessage}</span>
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={contactSubmitting}
                      className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 font-semibold text-sm text-white shadow-sm transition-all hover:bg-blue-700"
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
                <h2 className="font-bold text-xl text-slate-900">Courses</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Published courses and modules created by {teacher.displayName}.
                </p>
              </div>

              {courses.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                  No published courses yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {courses.map((course) => (
                    <div
                      key={course.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-xs text-blue-700">
                            {course.modulesCount} {course.modulesCount === 1 ? "Module" : "Modules"}
                          </span>
                          <span className="font-medium text-xs text-slate-500">
                            {course.quizzesCount} Quizzes • {course.classesCount} Classes
                          </span>
                        </div>

                        <h3 className="mt-3 font-bold text-base text-slate-900 leading-snug">
                          {localize(course.title, locale)}
                        </h3>
                        {course.description ? (
                          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                            {localize(course.description, locale)}
                          </p>
                        ) : null}

                        {course.modules && course.modules.length > 0 ? (
                          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                            {course.modules.slice(0, 4).map((m) => (
                              <span
                                key={m.id}
                                className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-[11px] text-slate-700"
                              >
                                {localize(m.title, locale)}
                              </span>
                            ))}
                            {course.modules.length > 4 ? (
                              <span className="px-1 text-[11px] text-slate-500">
                                +{course.modules.length - 4} more
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-5 flex gap-2 pt-2">
                        {course.quizzesCount > 0 ? (
                          <Link href={`/quiz/course/${course.id}`} className="flex-1">
                            <Button className="w-full rounded-xl bg-blue-600 py-2 font-semibold text-xs text-white hover:bg-blue-700">
                              Browse Quizzes
                            </Button>
                          </Link>
                        ) : null}
                        {course.linkedClassId ? (
                          <Link href={`/classes/${course.linkedClassId}`} className="flex-1">
                            <Button
                              variant={course.quizzesCount > 0 ? "outline" : "default"}
                              className={cn(
                                "w-full rounded-xl py-2 font-semibold text-xs",
                                course.quizzesCount > 0
                                  ? "border-blue-200 text-blue-700 hover:bg-blue-50"
                                  : "bg-blue-600 text-white hover:bg-blue-700",
                              )}
                            >
                              View Class
                            </Button>
                          </Link>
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
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-xl text-slate-900">
                    {t("teacherStorefront.tabs.classes", "Classes")}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Active batches and classes led by {teacher.displayName}.
                  </p>
                </div>
                {allClasses.length > 0 ? (
                  <Button
                    onClick={() => handleOpenEnrollModal()}
                    className="rounded-xl bg-blue-600 font-semibold text-xs text-white"
                  >
                    <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                    Request Enrollment
                  </Button>
                ) : null}
              </div>

              {allClasses.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                  {t("teacherStorefront.emptyClasses", "No classes currently scheduled for enrollment.")}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {allClasses.map((cls) => (
                    <div
                      key={cls.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-xs text-blue-700">
                            {[cls.grade, cls.subject].filter(Boolean).join(" • ") ||
                              (cls.courseTitle ? localize(cls.courseTitle, locale) : "Class")}
                          </span>
                          {cls.isLive !== false ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-semibold text-[11px] text-rose-600">
                              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" />
                              <span>Live</span>
                            </span>
                          ) : null}
                        </div>

                        <h3 className="mt-3 font-bold text-base text-slate-900 leading-snug">{cls.title}</h3>
                        {cls.description ? (
                          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">{cls.description}</p>
                        ) : null}

                        <div className="mt-4 flex flex-col gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
                          {cls.scheduleTime ? (
                            <div className="flex items-center gap-1.5">
                              <Clock3 className="h-3.5 w-3.5 text-slate-400" />
                              <span>{cls.scheduleTime}</span>
                            </div>
                          ) : null}
                          {cls.feeLabel ? (
                            <div className="mt-1 font-bold text-slate-900">{cls.feeLabel}</div>
                          ) : null}
                        </div>
                      </div>

                      <div className="mt-5 flex gap-2 pt-2">
                        {cls.isClassroomBatch ? (
                          <Link href={`/classes/${cls.id}`} className="flex-1">
                            <Button variant="outline" className="w-full rounded-xl py-2 font-semibold text-xs">
                              Class Details
                            </Button>
                          </Link>
                        ) : null}
                        <Button
                          onClick={() => handleOpenEnrollModal(cls)}
                          className="flex-1 rounded-xl bg-blue-600 py-2 font-semibold text-xs text-white shadow-sm hover:bg-blue-700"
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
                <h2 className="font-bold text-xl text-slate-900">
                  {t("teacherStorefront.tabs.timetable", "Timetable")}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">Class schedule and upcoming sessions.</p>
              </div>

              {timetableItems.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                  No class schedule posted yet.
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col divide-y divide-slate-100">
                    {timetableItems.map((item) => {
                      const matchedClass = item.classId ? allClasses.find((c) => c.id === item.classId) : undefined;
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-center gap-3">
                            <span className="inline-block min-w-[50px] rounded-lg bg-blue-50 py-1.5 text-center font-extrabold text-sm text-blue-700">
                              {item.weekday}
                            </span>
                            <div>
                              <h3 className="font-bold text-sm text-slate-900 sm:text-base">{item.classTitle}</h3>
                              {item.subtitle ? <span className="text-xs text-slate-500">{item.subtitle}</span> : null}
                            </div>
                          </div>

                          <div className="flex items-center gap-4 self-end sm:self-center">
                            <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-600">
                              <Clock3 className="h-4 w-4 text-blue-600" />
                              <span>{item.timeRange}</span>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => handleOpenEnrollModal(matchedClass)}
                              className="rounded-lg bg-blue-600 font-semibold text-xs text-white"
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
                <h2 className="font-bold text-xl text-slate-900">
                  {t("teacherStorefront.tabs.quizzes", "Quizzes")}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Practice tests and assessments created by {teacher.displayName}.
                </p>
              </div>

              {quizzes.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                  No published quizzes yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {quizzes.map((quiz) => (
                    <div
                      key={quiz.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          {quiz.courseTitle ? (
                            <span className="rounded-full bg-purple-50 px-2.5 py-0.5 font-semibold text-xs text-purple-700">
                              {localize(quiz.courseTitle, locale)}
                            </span>
                          ) : (
                            <span />
                          )}
                          {quiz.durationMinutes > 0 ? (
                            <div className="flex items-center gap-1 text-xs text-slate-400">
                              <Clock3 className="h-3.5 w-3.5" />
                              <span>
                                {quiz.durationMinutes} {t("teacherStorefront.minutes", "min")}
                              </span>
                            </div>
                          ) : null}
                        </div>

                        <h3 className="mt-3 font-bold text-base text-slate-900 leading-snug">
                          {localize(quiz.title, locale)}
                        </h3>
                        {quiz.description ? (
                          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                            {localize(quiz.description, locale)}
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-5 border-t border-slate-100 pt-3">
                        <div className="mb-3 flex items-center justify-between font-medium text-xs text-slate-500">
                          <span>
                            {quiz.questionsCount} {t("teacherStorefront.questions", "Questions")}
                          </span>
                          <span
                            className={cn(
                              "font-semibold",
                              quiz.requiresUnlock ? "text-amber-600" : "text-emerald-600",
                            )}
                          >
                            {quiz.requiresUnlock
                              ? quiz.priceLkr
                                ? `LKR ${quiz.priceLkr.toLocaleString()}`
                                : "Unlock required"
                              : "Free Practice"}
                          </span>
                        </div>
                        <Link href={`/quiz/${quiz.id}`} className="block w-full">
                          <Button className="w-full rounded-xl bg-blue-600 py-2 font-semibold text-xs text-white hover:bg-blue-700">
                            {t("teacherStorefront.startQuiz", "Start Quiz")}
                          </Button>
                        </Link>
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
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
                <h2 className="font-bold text-xl text-slate-900">About {teacher.displayName}</h2>
                <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">
                  {teacher.aboutText ? (
                    <p className="whitespace-pre-wrap">{teacher.aboutText}</p>
                  ) : teacher.description ? (
                    <p className="whitespace-pre-wrap">{teacher.description}</p>
                  ) : (
                    <p className="text-slate-500">No detailed bio added yet.</p>
                  )}

                  {teacher.contactText ? (
                    <div className="border-t border-slate-100 pt-4">
                      <h3 className="font-bold text-base text-slate-900">Contact Note</h3>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{teacher.contactText}</p>
                    </div>
                  ) : null}

                  {(teacher.contactPhone || teacher.contactWhatsappUrl || teacher.contactAddress) ? (
                    <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4">
                      {teacher.contactPhone ? (
                        <div className="flex items-center gap-2 font-semibold text-xs text-slate-700">
                          <Phone className="h-4 w-4 text-blue-600" />
                          <span>{teacher.contactPhone}</span>
                        </div>
                      ) : null}
                      {teacher.contactAddress ? (
                        <div className="flex items-center gap-2 font-semibold text-xs text-slate-700">
                          <MapPin className="h-4 w-4 text-blue-600" />
                          <span>{teacher.contactAddress}</span>
                        </div>
                      ) : null}
                      {teacher.contactWhatsappUrl ? (
                        <a
                          href={teacher.contactWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-1.5 font-semibold text-xs text-emerald-700 hover:bg-emerald-100"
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
        {enrollModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
            <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl duration-150 animate-in fade-in zoom-in-95">
              <button
                onClick={() => setEnrollModalOpen(false)}
                className="absolute right-4 top-4 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-2.5 pb-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    {t("teacherStorefront.enrollmentModal.title", "Request Class Enrollment")}
                  </h3>
                  <p className="text-xs text-slate-500">{teacher.displayName}</p>
                </div>
              </div>

              {enrollSuccessMessage ? (
                <div className="py-6 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h4 className="mt-3 font-bold text-base text-slate-900">
                    {t("teacherStorefront.enrollmentModal.successTitle", "Enrollment Request Sent!")}
                  </h4>
                  <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-slate-600">
                    {enrollSuccessMessage}
                  </p>
                  <Button
                    onClick={() => setEnrollModalOpen(false)}
                    className="mt-6 w-full rounded-xl bg-blue-600 py-2 font-semibold text-xs text-white"
                  >
                    {t("teacherStorefront.enrollmentModal.close", "Close")}
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleEnrollSubmit} className="mt-4 flex flex-col gap-3.5">
                  {allClasses.length > 0 ? (
                    <div>
                      <label className="mb-1 block font-semibold text-xs text-slate-700">
                        {t("teacherStorefront.enrollmentModal.selectedClass", "Selected Class")}
                      </label>
                      <select
                        value={selectedClassForEnroll?.id || ""}
                        onChange={(e) => {
                          const found = allClasses.find((c) => c.id === e.target.value);
                          setSelectedClassForEnroll(found || null);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-xs text-slate-800 focus:border-blue-500 focus:outline-none sm:text-sm"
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
                    <label className="mb-1 block font-semibold text-xs text-slate-700">
                      {t("teacherStorefront.enrollmentModal.studentName", "Student Full Name")} *
                    </label>
                    <Input
                      required
                      value={enrollForm.studentName}
                      onChange={(e) => setEnrollForm({ ...enrollForm, studentName: e.target.value })}
                      placeholder="e.g. Kasun Perera"
                      className="rounded-xl border-slate-200 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-xs text-slate-700">
                      {t("teacherStorefront.enrollmentModal.mobileNumber", "Mobile Number (07XXXXXXXX)")} *
                    </label>
                    <Input
                      required
                      type="tel"
                      value={enrollForm.mobileNumber}
                      onChange={(e) => setEnrollForm({ ...enrollForm, mobileNumber: e.target.value })}
                      placeholder="0771234567"
                      className="rounded-xl border-slate-200 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-xs text-slate-700">
                      {t("teacherStorefront.enrollmentModal.email", "Email Address (Optional)")}
                    </label>
                    <Input
                      type="email"
                      value={enrollForm.email}
                      onChange={(e) => setEnrollForm({ ...enrollForm, email: e.target.value })}
                      placeholder="kasun@example.com"
                      className="rounded-xl border-slate-200 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-xs text-slate-700">
                      {t("teacherStorefront.enrollmentModal.note", "Message or Note (Optional)")}
                    </label>
                    <Textarea
                      rows={2}
                      value={enrollForm.note}
                      onChange={(e) => setEnrollForm({ ...enrollForm, note: e.target.value })}
                      placeholder="Any specific questions about batch schedule or materials..."
                      className="resize-none rounded-xl border-slate-200 text-xs sm:text-sm"
                    />
                  </div>

                  {enrollErrorMessage && (
                    <div className="rounded-lg bg-rose-50 p-2 font-medium text-xs text-rose-700">
                      {enrollErrorMessage}
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={enrollSubmitting}
                    className="mt-2 w-full rounded-xl bg-blue-600 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-blue-700"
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
            </div>
          </div>
        )}
      </main>
    </PublicQuizShell>
  );
}
