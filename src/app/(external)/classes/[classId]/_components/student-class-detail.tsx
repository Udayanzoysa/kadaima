"use client";

import { useCallback, useEffect, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  Banknote,
  BookOpen,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  Home,
  Image as ImageIcon,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Play,
  PlayCircle,
  Printer,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  StickyNote,
  Trophy,
  User,
  Users,
  Video,
} from "lucide-react";
import { toast } from "sonner";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import {
  completePublicClassEnrollmentSetup,
  fetchClassBatchById,
  fetchClassLearning,
  fetchMyClassEnrollmentStatus,
  fetchMyStudentAttendance,
  fetchMyStudentInvoices,
  fetchProtectedResourceBlobUrl,
  fetchPublicClassOverview,
  formatMoneyMinor,
  initiateInvoiceCheckout,
  markLessonProgress,
  openPrintableReceipt,
  openProtectedLessonResource,
  requestMyClassEnrollment,
  requestPublicClassEnrollment,
  requestResourceAccessUrl,
  resendPublicClassEnrollmentOtp,
  respondToMyClassEnrollment,
  submitManualTuitionPayment,
  type PublicClassOverview,
} from "@/lib/classes-api";
import { getClientCookie, setClientCookie } from "@/lib/cookie.client";
import { cn } from "@/lib/utils";
import type {
  ClassBatch,
  ClassEnrollmentStatus,
  ClassLearningResponse,
  LessonItem,
  LessonResourceItem,
  LessonResourceType,
  StudentClassAttendanceItem,
  StudentTuitionInvoicesResponse,
  TuitionCheckoutResponse,
  TuitionInvoiceItem,
  TuitionPaymentChannel,
} from "@/types/classes";
import { localize, mediaUrl } from "@/types/quiz";

const RESOURCE_UI_META: Record<
  LessonResourceType,
  {
    label: string;
    actionLabel: string;
    badgeClass: string;
    icon: typeof FileText;
  }
> = {
  PDF: {
    label: "PDF Document",
    actionLabel: "Open PDF",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
    icon: FileText,
  },
  DOCUMENT: {
    label: "Study Guide",
    actionLabel: "Open Document",
    badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-700",
    icon: FileText,
  },
  IMAGE: {
    label: "Image / Diagram",
    actionLabel: "Preview Image",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-700",
    icon: ImageIcon,
  },
  VIDEO_EMBED: {
    label: "Video Lesson",
    actionLabel: "Watch Video",
    badgeClass: "border-violet-200 bg-violet-50 text-violet-700",
    icon: Video,
  },
  EXTERNAL_LINK: {
    label: "Reference Link",
    actionLabel: "Open Link",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: Link2,
  },
  TEACHER_NOTE: {
    label: "Teacher Note",
    actionLabel: "Read Note",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    icon: StickyNote,
  },
};

function toEmbeddableVideoUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes("youtube.com")) {
      const vid = parsed.searchParams.get("v");
      if (vid) return `https://www.youtube.com/embed/${vid}`;
    }
    if (parsed.hostname === "youtu.be") {
      const vid = parsed.pathname.replace("/", "").trim();
      if (vid) return `https://www.youtube.com/embed/${vid}`;
    }
    if (parsed.hostname.includes("vimeo.com") && !parsed.pathname.includes("/video/")) {
      const vid = parsed.pathname.split("/").filter(Boolean)[0];
      if (vid && /^\d+$/.test(vid)) return `https://player.vimeo.com/video/${vid}`;
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

function formatFileSize(sizeBytes: number | null | undefined): string | null {
  if (!sizeBytes || sizeBytes <= 0) return null;
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  if (sizeBytes < 1024 * 1024) return `${(sizeBytes / 1024).toFixed(1)} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Modern Student Class Detail Hub — matches Image 4 high-fidelity design.
 * Features Class Banner card, 6-Tab navigation (Overview, Lessons & Materials,
 * Quizzes, Timetable, Attendance, Payments), 2-column Overview layout with
 * Continue Learning, Module Tree, Assigned Quizzes, Recent Activities timeline,
 * Weekly Schedule sidebar, Attendance Donut Chart (100%), Tuition cards, and Kadaima AI Help card.
 */
export function StudentClassDetail({
  classId,
  initialPublicOverview = null,
}: {
  classId: string;
  initialPublicOverview?: PublicClassOverview | null;
}) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [loading, setLoading] = useState(!initialPublicOverview);
  const [batch, setBatch] = useState<ClassBatch | null>(null);
  const [publicOverview, setPublicOverview] = useState<PublicClassOverview | null>(
    initialPublicOverview,
  );
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [learning, setLearning] = useState<ClassLearningResponse | null>(null);
  const [attendance, setAttendance] = useState<StudentClassAttendanceItem | null>(null);
  const [billing, setBilling] = useState<StudentTuitionInvoicesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyLessonId, setBusyLessonId] = useState<string | null>(null);
  const [busyResourceId, setBusyResourceId] = useState<string | null>(null);

  // Active hub tab: "overview" | "lessons" | "quizzes" | "timetable" | "attendance" | "payments"
  const [activeTab, setActiveTab] = useState<
    "overview" | "lessons" | "quizzes" | "timetable" | "attendance" | "payments"
  >("overview");

  // Collapsible module accordion state
  const [openModuleIds, setOpenModuleIds] = useState<Set<string>>(new Set());

  // Online Checkout & Manual Submission modals for Tuition tab
  const [checkingOutInvoiceId, setCheckingOutInvoiceId] = useState<string | null>(null);
  const [checkoutSession, setCheckoutSession] = useState<TuitionCheckoutResponse | null>(null);

  const [manualInvoice, setManualInvoice] = useState<TuitionInvoiceItem | null>(null);
  const [manualChannel, setManualChannel] = useState<TuitionPaymentChannel>("BANK_TRANSFER");
  const [manualAmountLkr, setManualAmountLkr] = useState("");
  const [manualRef, setManualRef] = useState("");
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [manualNote, setManualNote] = useState("");
  const [manualFile, setManualFile] = useState<File | null>(null);
  const [submittingManual, setSubmittingManual] = useState(false);

  // Student End Enrollment & Material Viewer states
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [leavingClass, setLeavingClass] = useState(false);
  const [noteViewer, setNoteViewer] = useState<{ title: string; body: string } | null>(null);
  const [videoViewer, setVideoViewer] = useState<{
    title: string;
    embedUrl: string;
    externalUrl: string;
  } | null>(null);
  const [imageViewer, setImageViewer] = useState<{
    title: string;
    blobUrl: string;
    fileName: string | null;
    canDownload: boolean;
  } | null>(null);

  // Public Class Enrollment Request & Approval state
  const [hasSessionToken, setHasSessionToken] = useState(false);
  const [myEnrollmentStatus, setMyEnrollmentStatus] =
    useState<ClassEnrollmentStatus | null>(null);
  const [requestingEnrollment, setRequestingEnrollment] = useState(false);
  const [showInviteInput, setShowInviteInput] = useState(false);

  // Guest / New Student Enroll Modal (Name + Mobile + Email -> Email OTP)
  const [guestEnrollOpen, setGuestEnrollOpen] = useState(false);
  const [guestStep, setGuestStep] = useState<"details" | "verify">("details");
  const [guestName, setGuestName] = useState("");
  const [guestMobile, setGuestMobile] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestOtp, setGuestOtp] = useState("");
  const [guestPassword, setGuestPassword] = useState("");
  const [guestConfirmPassword, setGuestConfirmPassword] = useState("");
  const [guestNeedsPassword, setGuestNeedsPassword] = useState(false);
  const [guestSubmitting, setGuestSubmitting] = useState(false);
  const [guestResending, setGuestResending] = useState(false);

  const loadData = useCallback(async () => {
    const token = getClientCookie("session_token");
    setHasSessionToken(Boolean(token));
    if (!token) {
      setMyEnrollmentStatus(null);
      try {
        const pub = await fetchPublicClassOverview(classId);
        setPublicOverview(pub);
        setBatch(null);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Class not found.");
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const [batchData, learningData, attendanceData, billingData] = await Promise.all([
        fetchClassBatchById(classId),
        fetchClassLearning(classId),
        fetchMyStudentAttendance(classId).catch(() => null),
        fetchMyStudentInvoices(classId).catch(() => null),
      ]);
      setBatch(batchData);
      setLearning(learningData);
      setAttendance(attendanceData?.classes?.[0] ?? null);
      setBilling(billingData);
      setMyEnrollmentStatus("ACTIVE");
      setPublicOverview(null);
      setError(null);

      // Default expand the first module
      if (learningData?.modules?.[0]?.id) {
        setOpenModuleIds(new Set([learningData.modules[0].id]));
      }
    } catch (err) {
      try {
        const [pub, statusRes] = await Promise.all([
          fetchPublicClassOverview(classId),
          fetchMyClassEnrollmentStatus(classId).catch(() => null),
        ]);
        setPublicOverview(pub);
        setMyEnrollmentStatus(statusRes?.enrollment?.status ?? null);
        setBatch(null);
        setError(null);
      } catch {
        setError(err instanceof Error ? err.message : "Unable to open this class.");
      }
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const stepParam = params.get("enrollStep");
    const emailParam = params.get("email");
    const autoEnroll = params.get("enroll") === "1";
    const hasToken = Boolean(getClientCookie("session_token"));

    if (stepParam === "verify" && emailParam && !hasToken) {
      setGuestEmail(emailParam);
      setGuestStep("verify");
      setGuestEnrollOpen(true);
      return;
    }

    if (autoEnroll && !hasToken) {
      setGuestStep("details");
      setGuestEnrollOpen(true);
    }
  }, []);

  const handleEnrollButtonClick = async () => {
    const token = getClientCookie("session_token");
    if (!token) {
      setGuestStep("details");
      setGuestEnrollOpen(true);
      return;
    }

    setRequestingEnrollment(true);
    try {
      const res = await requestMyClassEnrollment(classId);
      setMyEnrollmentStatus(res.status);
      if (res.status === "ACTIVE") {
        toast.success("You are enrolled! Opening class workspace...");
        await loadData();
      } else {
        toast.success(
          "Enrollment request submitted! Once the teacher approves, your class materials and premium features will unlock.",
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not request enrollment");
    } finally {
      setRequestingEnrollment(false);
    }
  };

  const handlePublicRespondEnrollment = async (
    action: "ACCEPT" | "DECLINE" | "LEAVE",
  ) => {
    setRequestingEnrollment(true);
    try {
      const res = await respondToMyClassEnrollment(classId, action);
      setMyEnrollmentStatus(res.status);
      toast.success(
        action === "ACCEPT"
          ? "Invitation accepted! Unlocking class workspace..."
          : action === "DECLINE"
            ? "Invitation declined."
            : "Enrollment request cancelled.",
      );
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update enrollment");
    } finally {
      setRequestingEnrollment(false);
    }
  };

  const handleGuestRequestSubmit = async () => {
    if (!guestName.trim() || !guestMobile.trim() || !guestEmail.trim()) {
      toast.error("Please enter your full name, mobile number, and email.");
      return;
    }
    setGuestSubmitting(true);
    try {
      const res = await requestPublicClassEnrollment(classId, {
        name: guestName.trim(),
        mobileNumber: guestMobile.trim(),
        email: guestEmail.trim().toLowerCase(),
      });
      setGuestEmail(res.email);
      setGuestNeedsPassword(res.requiresPasswordSetup);
      setGuestStep("verify");
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit request");
    } finally {
      setGuestSubmitting(false);
    }
  };

  const handleGuestResendOtp = async () => {
    if (!guestEmail.trim()) return;
    setGuestResending(true);
    try {
      const res = await resendPublicClassEnrollmentOtp(
        classId,
        guestEmail.trim().toLowerCase(),
      );
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to resend verification code");
    } finally {
      setGuestResending(false);
    }
  };

  const handleGuestVerifySubmit = async () => {
    if (!guestOtp.trim()) {
      toast.error("Enter the 6-digit verification code sent to your email.");
      return;
    }
    if (guestNeedsPassword) {
      if (guestPassword.length < 8) {
        toast.error("Password must be at least 8 characters long.");
        return;
      }
      if (guestPassword !== guestConfirmPassword) {
        toast.error("Passwords do not match.");
        return;
      }
    }

    setGuestSubmitting(true);
    try {
      const res = await completePublicClassEnrollmentSetup(classId, {
        email: guestEmail.trim().toLowerCase(),
        otp: guestOtp.trim(),
        ...(guestNeedsPassword ? { newPassword: guestPassword } : {}),
      });
      setClientCookie("session_token", res.accessToken);
      setGuestEnrollOpen(false);
      setGuestOtp("");
      setGuestPassword("");
      setGuestConfirmPassword("");
      toast.success(
        res.enrollmentStatus === "ACTIVE"
          ? "Verified! Opening your class..."
          : "Verified! Your enrollment request is now waiting for teacher approval.",
      );
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setGuestSubmitting(false);
    }
  };

  const toggleModuleAccordion = (modId: string) => {
    setOpenModuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(modId)) next.delete(modId);
      else next.add(modId);
      return next;
    });
  };

  const handleToggleComplete = async (lesson: LessonItem) => {
    setBusyLessonId(lesson.id);
    try {
      const next = !lesson.isCompleted;
      await markLessonProgress(lesson.id, classId, next);
      toast.success(next ? t("classes.learning.completed") : "Progress updated");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update lesson progress");
    } finally {
      setBusyLessonId(null);
    }
  };

  const handleOpenResource = async (lessonId: string, resource: LessonResourceItem) => {
    setBusyResourceId(resource.id);
    const rTitle = localize(resource.title, locale) || "Class Material";
    try {
      if (resource.type === "TEACHER_NOTE") {
        const access = await requestResourceAccessUrl(lessonId, resource.id, classId);
        const noteContent =
          localize(access.noteText ?? resource.noteText, locale) ||
          "No note content available.";
        setNoteViewer({ title: rTitle, body: noteContent });
        return;
      }

      if (resource.type === "VIDEO_EMBED") {
        const access = await requestResourceAccessUrl(lessonId, resource.id, classId);
        const rawUrl = access.externalUrl || resource.externalUrl;
        if (!rawUrl) {
          toast.error("Video URL is not available.");
          return;
        }
        setVideoViewer({
          title: rTitle,
          embedUrl: toEmbeddableVideoUrl(rawUrl),
          externalUrl: rawUrl,
        });
        return;
      }

      if (resource.type === "IMAGE") {
        const { access, blobUrl } = await fetchProtectedResourceBlobUrl(
          lessonId,
          resource.id,
          classId,
        );
        if (!blobUrl) {
          toast.error("Image preview is not available.");
          return;
        }
        setImageViewer((prev) => {
          if (prev?.blobUrl) URL.revokeObjectURL(prev.blobUrl);
          return {
            title: rTitle,
            blobUrl,
            fileName: access.fileName ?? resource.fileName,
            canDownload: access.accessPolicy === "DOWNLOADABLE",
          };
        });
        return;
      }

      await openProtectedLessonResource(lessonId, resource.id, classId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Access denied to resource");
    } finally {
      setBusyResourceId(null);
    }
  };

  const handleEndEnrollment = async () => {
    setLeavingClass(true);
    try {
      await respondToMyClassEnrollment(classId, "LEAVE");
      toast.success("Enrollment ended. You have left this class.");
      setConfirmLeaveOpen(false);
      router.push("/classes");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to end enrollment");
    } finally {
      setLeavingClass(false);
    }
  };

  const handleInitiateCheckout = async (inv: TuitionInvoiceItem) => {
    setCheckingOutInvoiceId(inv.id);
    try {
      const session = await initiateInvoiceCheckout(inv.id, {});
      setCheckoutSession(session);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Failed to initiate online checkout");
    } finally {
      setCheckingOutInvoiceId(null);
    }
  };

  const handleSubmitManualPayment = async () => {
    if (!manualInvoice) return;
    const major = Number(manualAmountLkr);
    if (Number.isNaN(major) || major < 1) {
      toast.error("Enter a valid payment amount in LKR");
      return;
    }
    if (manualRef.trim().length < 3) {
      toast.error("Enter a valid bank deposit / cash receipt reference number");
      return;
    }
    setSubmittingManual(true);
    try {
      await submitManualTuitionPayment(manualInvoice.id, {
        channel: manualChannel,
        amountMinor: Math.round(major * 100),
        referenceNumber: manualRef.trim(),
        paidDate: manualDate,
        note: manualNote.trim() || undefined,
        file: manualFile,
      });
      toast.success(
        "Payment reference submitted for teacher verification. Invoice will update once verified.",
      );
      setManualInvoice(null);
      setManualRef("");
      setManualNote("");
      setManualFile(null);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit payment proof");
    } finally {
      setSubmittingManual(false);
    }
  };

  const handlePrintStudentReceipt = async (paymentId: string) => {
    try {
      await openPrintableReceipt(paymentId);
    } catch (err: any) {
      toast.error(
        err?.message || "Official receipt is only available for confirmed payments",
      );
    }
  };

  if (loading) {
    return (
      <PublicQuizShell>
        <main className="public-container flex-1 py-5 sm:py-7">
          <PublicContentSkeleton variant="detail" />
        </main>
      </PublicQuizShell>
    );
  }

  if (publicOverview && !batch) {
    const pubTitle = localize(publicOverview.title, locale) || "Class";
    const pubDesc = publicOverview.description ? localize(publicOverview.description, locale) : "";
    const pubCourse = publicOverview.course;
    const pubCourseTitle = pubCourse ? localize(pubCourse.title, locale) : null;
    const pubCourseDesc = pubCourse?.description ? localize(pubCourse.description, locale) : null;
    const pubPlan = publicOverview.feePlans?.[0];
    const pubFee = pubPlan
      ? `${pubPlan.currency} ${(pubPlan.amountMinor / 100).toLocaleString()} (${pubPlan.frequency === "ONE_TIME" ? "One-Time" : "Monthly"})`
      : null;
    const startLabel = publicOverview.startDate
      ? new Date(publicOverview.startDate).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : null;
    const teacherAvatar =
      publicOverview.teacher.avatarUrl && publicOverview.teacher.avatarUrl.startsWith("/uploads/")
        ? mediaUrl(publicOverview.teacher.avatarUrl, APP_CONFIG.apiUrl)
        : publicOverview.teacher.avatarUrl;

    return (
      <PublicQuizShell activeNav="courses">
        <main className="public-container flex-1 space-y-6 py-5 pb-20 sm:py-7">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-kd-text-muted">
            <Link href="/" className="hover:text-kd-primary hover:underline">
              Home
            </Link>
            <span aria-hidden>/</span>
            <Link href="/courses" className="hover:text-kd-primary hover:underline">
              Courses
            </Link>
            <span aria-hidden>/</span>
            <span className="truncate font-medium text-kd-text">{pubCourseTitle || pubTitle}</span>
          </nav>

          {/* CLASS & COURSE HERO — Muted neutral surface with restrained brand accents */}
          <section className="rounded-[16px] border border-kd-border bg-kd-surface p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {pubCourseTitle ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-kd-primary px-2.5 py-1 text-xs font-semibold text-kd-primary-fg">
                      <GraduationCap className="size-3.5" />
                      {pubCourseTitle}
                    </span>
                  ) : null}
                  {publicOverview.grade ? (
                    <span className="rounded-md border border-kd-border bg-kd-surface-alt px-2.5 py-1 text-xs font-medium text-kd-text">
                      {publicOverview.grade}
                    </span>
                  ) : null}
                  {publicOverview.subject ? (
                    <span className="rounded-md border border-kd-border bg-kd-surface-alt px-2.5 py-1 text-xs font-medium text-kd-text">
                      {publicOverview.subject}
                    </span>
                  ) : null}
                </div>

                <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold leading-tight text-kd-text sm:text-[32px]">
                  {pubTitle}
                </h1>

                {pubDesc ? (
                  <p className="max-w-3xl text-[15px] leading-relaxed text-kd-text-muted">
                    {pubDesc}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-[13px] font-medium text-kd-text-muted">
                  <div className="flex items-center gap-2">
                    <div className="flex size-7 items-center justify-center overflow-hidden rounded-full border border-kd-border bg-kd-surface-alt text-xs font-bold text-kd-primary">
                      {teacherAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={teacherAvatar} alt={publicOverview.teacher.name} className="h-full w-full object-cover" />
                      ) : (
                        publicOverview.teacher.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <span>Teacher:</span>
                    {publicOverview.teacher.slug ? (
                      <Link href={`/t/${publicOverview.teacher.slug}`} className="font-semibold text-kd-primary hover:underline">
                        {publicOverview.teacher.name}
                      </Link>
                    ) : (
                      <span className="font-semibold text-kd-text">{publicOverview.teacher.name}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Users className="size-4 text-kd-primary" />
                    <span>
                      {publicOverview.studentsCount}{" "}
                      {publicOverview.studentsCount === 1 ? "Student enrolled" : "Students enrolled"}
                    </span>
                  </div>

                  {startLabel ? (
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="size-4 text-kd-primary" />
                      <span>Starts: {startLabel}</span>
                    </div>
                  ) : null}

                  {pubFee ? (
                    <div className="flex items-center gap-1.5 font-bold text-kd-success">
                      <Banknote className="size-4" />
                      <span>{pubFee}</span>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-3 rounded-[16px] border border-kd-border bg-kd-bg p-4 lg:w-84">
                {myEnrollmentStatus === "PENDING" ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                        <Clock className="size-3.5" />
                        Pending Teacher Approval
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-kd-text-muted">
                      Your enrollment request has been sent to{" "}
                      <strong className="text-kd-text">{publicOverview.teacher.name}</strong>.
                      Once approved, all class materials, videos, quizzes, and premium features will unlock automatically.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={() => void loadData()}
                        disabled={requestingEnrollment}
                        className="h-11 flex-1 rounded-[8px] bg-kd-primary text-sm font-semibold text-kd-primary-fg hover:bg-kd-primary-hover cursor-pointer"
                      >
                        <RotateCcw className="mr-1.5 size-4" />
                        Check Status
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={requestingEnrollment}
                        onClick={() => void handlePublicRespondEnrollment("LEAVE")}
                        className="h-11 rounded-[8px] border-kd-border bg-kd-surface text-xs font-semibold text-kd-live hover:bg-kd-surface-alt cursor-pointer"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : myEnrollmentStatus === "INVITED" ? (
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-1.5 rounded-md border border-kd-primary/30 bg-kd-primary/10 px-2.5 py-1 text-xs font-bold text-kd-primary">
                      <Sparkles className="size-3.5" />
                      Invited by Teacher
                    </div>
                    <p className="text-xs leading-relaxed text-kd-text-muted">
                      Accept your invitation to unlock class materials, quizzes, live schedules, and billing immediately.
                    </p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={requestingEnrollment}
                        onClick={() => void handlePublicRespondEnrollment("ACCEPT")}
                        className="h-11 flex-1 rounded-[8px] bg-kd-primary text-sm font-semibold text-kd-primary-fg hover:bg-kd-primary-hover cursor-pointer"
                      >
                        {requestingEnrollment ? (
                          <Loader2 className="mr-1.5 size-4 animate-spin" />
                        ) : (
                          <Check className="mr-1.5 size-4" />
                        )}
                        Accept & Unlock
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={requestingEnrollment}
                        onClick={() => void handlePublicRespondEnrollment("DECLINE")}
                        className="h-11 rounded-[8px] border-kd-border bg-kd-surface text-xs text-kd-text"
                      >
                        Decline
                      </Button>
                    </div>
                  </div>
                ) : myEnrollmentStatus === "SUSPENDED" ? (
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-kd-live/30 bg-kd-live/10 px-2.5 py-1 text-xs font-bold text-kd-live">
                      <ShieldAlert className="size-3.5" />
                      Enrollment Suspended
                    </span>
                    <p className="text-xs text-kd-text-muted">
                      Please contact your teacher for assistance with your class enrollment.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1">
                      <p className="font-[family-name:var(--font-jakarta)] text-base font-bold text-kd-text">
                        Enroll in This Class
                      </p>
                      <p className="text-xs leading-relaxed text-kd-text-muted">
                        Request enrollment now. Once approved by the teacher, you unlock full access to materials, videos, quizzes, and live sessions.
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={requestingEnrollment}
                      onClick={() => void handleEnrollButtonClick()}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-kd-primary px-4 text-[15px] font-semibold text-kd-primary-fg transition-colors hover:bg-kd-primary-hover disabled:opacity-60 cursor-pointer"
                    >
                      {requestingEnrollment ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <GraduationCap className="size-4" />
                      )}
                      <span>
                        {myEnrollmentStatus === "REJECTED" || myEnrollmentStatus === "LEFT"
                          ? "Request Enrollment Again"
                          : "Enroll Now"}
                      </span>
                    </button>

                    <div className="border-t border-kd-border pt-2">
                      <button
                        type="button"
                        onClick={() => setShowInviteInput((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-kd-primary hover:underline cursor-pointer"
                      >
                        <KeyRound className="size-3.5" />
                        <span>{showInviteInput ? "Hide invite code" : "Have an instant invite code?"}</span>
                      </button>

                      {showInviteInput ? (
                        <div className="mt-2 flex gap-2">
                          <Input
                            value={inviteCodeInput}
                            onChange={(e) => setInviteCodeInput(e.target.value)}
                            placeholder="e.g. KDM-PYWS-2026"
                            className="h-9 border-kd-border bg-kd-surface text-xs text-kd-text"
                          />
                          <Button
                            size="sm"
                            disabled={!inviteCodeInput.trim()}
                            onClick={() =>
                              router.push(`/join/${encodeURIComponent(inviteCodeInput.trim())}`)
                            }
                            className="h-9 rounded-[8px] bg-kd-primary text-xs font-semibold text-kd-primary-fg hover:bg-kd-primary-hover"
                          >
                            Join
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </>
                )}

                <div className="flex flex-wrap gap-2 border-t border-kd-border pt-2.5">
                  {publicOverview.teacher.slug ? (
                    <Link
                      href={`/t/${publicOverview.teacher.slug}`}
                      className="inline-flex h-9 flex-1 items-center justify-center rounded-[8px] border border-kd-primary px-3 text-xs font-semibold text-kd-primary transition hover:bg-kd-surface-alt"
                    >
                      Teacher Profile
                    </Link>
                  ) : null}
                  {!hasSessionToken ? (
                    <Link
                      href={`/login?next=${encodeURIComponent(`/classes/${classId}`)}`}
                      className="inline-flex h-9 flex-1 items-center justify-center rounded-[8px] border border-kd-border bg-kd-surface px-3 text-xs font-semibold text-kd-text transition hover:border-kd-primary"
                    >
                      Student Sign In
                    </Link>
                  ) : (
                    <Link
                      href="/classes"
                      className="inline-flex h-9 flex-1 items-center justify-center rounded-[8px] border border-kd-border bg-kd-surface px-3 text-xs font-semibold text-kd-text transition hover:border-kd-primary"
                    >
                      My Classes
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* COURSE CURRICULUM UNDER THIS CLASS */}
            <div className="space-y-4 lg:col-span-8">
              <div className="rounded-[16px] border border-kd-border bg-kd-surface p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                  <div>
                    <h2 className="font-[family-name:var(--font-jakarta)] text-lg font-bold text-kd-text sm:text-xl">
                      Course Syllabus{pubCourseTitle ? `: ${pubCourseTitle}` : ""}
                    </h2>
                    {pubCourseDesc ? <p className="mt-1 text-sm text-kd-text-muted">{pubCourseDesc}</p> : null}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md border border-kd-border bg-kd-surface-alt px-2.5 py-1 text-xs font-semibold text-kd-text-muted">
                    <Lock className="size-3" />
                    Materials unlock after approval
                  </span>
                </div>

                {!pubCourse || pubCourse.modules.length === 0 ? (
                  <p className="rounded-[12px] border border-dashed border-kd-border px-4 py-6 text-center text-sm text-kd-text-muted">
                    Course modules will appear here once published by the teacher.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {pubCourse.modules.map((mod, idx) => (
                      <div key={mod.id} className="rounded-[12px] border border-kd-border bg-kd-bg p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-text">
                            Module {idx + 1}: {localize(mod.title, locale)}
                          </h3>
                          <span className="text-xs text-kd-text-muted">
                            {mod.lessons.length} lessons · {mod.quizzesCount} quizzes
                          </span>
                        </div>
                        {mod.description ? (
                          <p className="mt-1 text-xs text-kd-text-muted">{localize(mod.description, locale)}</p>
                        ) : null}
                        {mod.lessons.length > 0 ? (
                          <ul className="mt-3 space-y-1.5 border-t border-kd-border pt-2.5">
                            {mod.lessons.map((lesson) => (
                              <li key={lesson.id} className="flex items-center justify-between gap-2 text-xs text-kd-text">
                                <span className="flex items-center gap-2">
                                  <Lock className="size-3.5 text-kd-text-muted" />
                                  <span>{localize(lesson.title, locale)}</span>
                                </span>
                                {lesson.estimatedMinutes ? (
                                  <span className="text-kd-text-muted">{lesson.estimatedMinutes} min</span>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* SIDEBAR: SCHEDULE + PREMIUM FEATURES UNLOCKED AFTER APPROVAL */}
            <div className="space-y-4 lg:col-span-4">
              <div className="rounded-[16px] border border-kd-border bg-kd-surface p-5">
                <h2 className="flex items-center gap-2 pb-3 font-[family-name:var(--font-jakarta)] text-base font-bold text-kd-text">
                  <CalendarClock className="size-4 text-kd-primary" />
                  Class Schedule
                </h2>
                {publicOverview.schedules.length === 0 ? (
                  <p className="text-xs text-kd-text-muted">Flexible / scheduled by teacher.</p>
                ) : (
                  <ul className="space-y-2">
                    {publicOverview.schedules.map((s) => (
                      <li
                        key={s.id}
                        className="flex items-center justify-between rounded-[10px] border border-kd-border bg-kd-bg px-3 py-2 text-xs"
                      >
                        <span className="font-bold text-kd-primary">{s.weekdayLabel}</span>
                        <span className="font-medium text-kd-text">{s.timeRange}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-[16px] border border-kd-border bg-kd-surface p-5 space-y-3">
                <h3 className="flex items-center gap-2 font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-text">
                  <Sparkles className="size-4 text-kd-primary" />
                  <span>Unlocked After Teacher Approval</span>
                </h3>
                <ul className="space-y-2.5 text-xs text-kd-text-muted">
                  <li className="flex items-start gap-2">
                    <FileText className="mt-0.5 size-3.5 shrink-0 text-kd-primary" />
                    <span>
                      <strong className="text-kd-text">All Class Materials:</strong> Downloadable PDFs, study documents, diagrams, embedded videos & teacher notes
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ClipboardList className="mt-0.5 size-3.5 shrink-0 text-kd-primary" />
                    <span>
                      <strong className="text-kd-text">Assigned Class Quizzes:</strong> Timed assessments, instant scoring & progress tracking
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Video className="mt-0.5 size-3.5 shrink-0 text-kd-primary" />
                    <span>
                      <strong className="text-kd-text">Live Class Sessions:</strong> Direct meeting links, timetable & verified attendance records
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CreditCard className="mt-0.5 size-3.5 shrink-0 text-kd-primary" />
                    <span>
                      <strong className="text-kd-text">Payments & Receipts:</strong> Online checkout, bank slip upload & printable official receipts
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Guest / Unauthenticated Student Enroll & Email OTP Dialog */}
          <Dialog open={guestEnrollOpen} onOpenChange={setGuestEnrollOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {guestStep === "details" ? "Enroll in This Class" : "Verify Your Email"}
                </DialogTitle>
                <DialogDescription>
                  {guestStep === "details"
                    ? `Enter your student details to request enrollment in ${pubTitle}. Once verified, the teacher will review and approve your access.`
                    : `We sent a 6-digit verification code to ${guestEmail}.`}
                </DialogDescription>
              </DialogHeader>

              {guestStep === "details" ? (
                <div className="space-y-3.5 py-1">
                  <div className="space-y-1.5">
                    <Label>Full Name</Label>
                    <Input
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="e.g. Kasun Perera"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Mobile Number</Label>
                    <Input
                      value={guestMobile}
                      onChange={(e) => setGuestMobile(e.target.value)}
                      placeholder="e.g. 0771234567"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email Address</Label>
                    <Input
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                  <p className="text-[11px] text-kd-text-muted">
                    Already have a student account?{" "}
                    <Link
                      href={`/login?next=${encodeURIComponent(`/classes/${classId}`)}`}
                      className="font-semibold text-kd-primary hover:underline"
                    >
                      Sign in here
                    </Link>{" "}
                    for 1-click enrollment.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5 py-1">
                  <div className="space-y-1.5">
                    <Label>6-Digit Verification Code</Label>
                    <Input
                      value={guestOtp}
                      onChange={(e) => setGuestOtp(e.target.value)}
                      placeholder="123456"
                      maxLength={8}
                    />
                  </div>
                  {guestNeedsPassword ? (
                    <>
                      <div className="space-y-1.5">
                        <Label>Create Student Password</Label>
                        <Input
                          type="password"
                          value={guestPassword}
                          onChange={(e) => setGuestPassword(e.target.value)}
                          placeholder="At least 8 characters"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Confirm Password</Label>
                        <Input
                          type="password"
                          value={guestConfirmPassword}
                          onChange={(e) => setGuestConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                        />
                      </div>
                    </>
                  ) : null}
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setGuestStep("details")}
                      className="text-kd-text-muted hover:underline cursor-pointer"
                    >
                      ← Change email
                    </button>
                    <button
                      type="button"
                      disabled={guestResending}
                      onClick={() => void handleGuestResendOtp()}
                      className="font-semibold text-kd-primary hover:underline cursor-pointer"
                    >
                      {guestResending ? "Sending..." : "Resend code"}
                    </button>
                  </div>
                </div>
              )}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setGuestEnrollOpen(false)}
                  disabled={guestSubmitting}
                >
                  Cancel
                </Button>
                {guestStep === "details" ? (
                  <Button
                    onClick={() => void handleGuestRequestSubmit()}
                    disabled={guestSubmitting}
                    className="bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover"
                  >
                    {guestSubmitting && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                    Continue & Verify Email
                  </Button>
                ) : (
                  <Button
                    onClick={() => void handleGuestVerifySubmit()}
                    disabled={guestSubmitting}
                    className="bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover"
                  >
                    {guestSubmitting && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                    Verify & Submit Request
                  </Button>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </main>
      </PublicQuizShell>
    );
  }

  if (error || !batch) {
    return (
      <PublicQuizShell>
        <main className="public-container flex-1 py-5 sm:py-7">
          <div className="flex max-w-3xl flex-col items-center gap-3 rounded-2xl border border-kd-border bg-kd-surface p-6 text-center shadow-2xs sm:p-8">
            <ShieldAlert className="size-10 text-kd-live" />
            <h1 className="font-bold text-lg text-kd-text">Access Restricted</h1>
            <p className="text-kd-text-muted text-sm">{error || "Class not found."}</p>
            <Button asChild variant="outline" size="sm" className="mt-2 rounded-xl">
              <Link href="/classes">
                <ArrowLeft className="mr-1.5 size-4" />
                {t("classes.studentPortal.myClassesTitle")}
              </Link>
            </Button>
          </div>
        </main>
      </PublicQuizShell>
    );
  }

  const titleText = localize(batch.title, locale) || "Class Batch";
  const descText = localize(batch.description, locale) || "";
  const courseTitleText = localize(batch.course?.title, locale) || "Course";
  const firstInvoiceSnapshot = billing?.invoices?.[0]?.planSnapshot as
    | { frequency?: string; amountMinor?: number; currency?: string }
    | undefined;
  const isOneTimePlan = firstInvoiceSnapshot?.frequency === "ONE_TIME";

  const prog = learning?.progressSummary ?? {
    completedLessons: 0,
    totalPublishedLessons: 0,
    completionPercentage: 0,
    continueLessonId: null,
  };
  const modules = learning?.modules ?? [];
  const quizAssignments = learning?.quizAssignments ?? [];
  const attendanceRate = attendance?.summary.attendancePercentage ?? 0;

  // Primary continue lesson (defaults to first module's lesson or continueLessonId)
  const continueLesson =
    modules.flatMap((m) => m.lessons).find((l) => l.id === prog.continueLessonId) ??
    modules[0]?.lessons[0] ??
    null;

  return (
    <PublicQuizShell>
      <main className="public-container flex-1 space-y-6 py-5 pb-24 sm:py-7 md:pb-12">
        {/* Breadcrumb & End Enrollment */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/classes"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-kd-text-muted transition hover:text-kd-primary"
          >
            <ArrowLeft className="size-3.5" />
            <span>My Classes</span>
          </Link>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setConfirmLeaveOpen(true)}
            className="h-8 rounded-xl border-rose-200 bg-kd-surface text-xs font-semibold text-rose-700 hover:bg-rose-50 hover:text-rose-800 cursor-pointer"
          >
            <LogOut className="mr-1.5 size-3.5" />
            <span>End Enrollment</span>
          </Button>
        </div>

        {/* Class Banner Card */}
        <div className="rounded-2xl border border-kd-border bg-kd-surface p-6 shadow-2xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left Column: Course Cover Thumbnail */}
            <div className="lg:col-span-3 aspect-video sm:aspect-square lg:aspect-video rounded-2xl bg-gradient-to-tr from-slate-900 via-[#0B2545] to-[#133E68] relative overflow-hidden flex items-center justify-center border border-slate-800 shadow-inner">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-600/30 via-transparent to-transparent" />
              <div className="relative z-10 flex flex-col items-center justify-center text-center p-4 gap-1.5">
                <GraduationCap className="size-7 text-blue-200" />
                <span className="font-[family-name:var(--font-jakarta)] text-sm font-bold text-blue-50 line-clamp-2">
                  {courseTitleText}
                </span>
                {batch.subject ? (
                  <span className="font-mono text-[10px] text-blue-300/85">
                    {batch.subject}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Center Column: Badges, Title, Teacher, Description */}
            <div className="lg:col-span-6 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-kd-border bg-kd-surface-alt px-3 py-0.5 text-xs font-semibold text-kd-primary">
                  {courseTitleText}
                </span>
                {firstInvoiceSnapshot?.frequency ? (
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-semibold border",
                      isOneTimePlan
                        ? "border-amber-200 bg-amber-50 text-amber-800"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800",
                    )}
                  >
                    {isOneTimePlan ? "One-Time Course Payment" : "Monthly Tuition"}
                  </span>
                ) : null}
                {batch.academicYear ? (
                  <span className="rounded-full bg-kd-surface-alt px-2.5 py-0.5 text-xs text-kd-text">
                    {batch.academicYear}
                  </span>
                ) : null}
                {batch.grade ? (
                  <span className="rounded-full bg-kd-surface-alt px-2.5 py-0.5 text-xs text-kd-text">
                    {batch.grade}
                  </span>
                ) : null}
                {batch.subject ? (
                  <span className="rounded-full bg-kd-surface-alt px-2.5 py-0.5 text-xs text-kd-text">
                    {batch.subject}
                  </span>
                ) : null}
              </div>

              <h1 className="font-[family-name:var(--font-jakarta)] font-bold text-xl sm:text-2xl text-kd-text leading-snug">
                {titleText}
              </h1>

              <div className="flex items-center gap-2 text-xs text-kd-text-muted">
                <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-kd-surface-alt text-kd-primary font-bold text-[10px]">
                  {batch.primaryTeacher.name.charAt(0)}
                </div>
                <span>
                  Teacher: <strong className="text-kd-text font-semibold">{batch.primaryTeacher.name}</strong>
                </span>
              </div>

              {descText ? (
                <p className="text-xs leading-relaxed text-kd-text-muted line-clamp-2">
                  {descText}
                </p>
              ) : null}
            </div>

            {/* Right Column: Your Progress Card with 3 Stat Chips */}
            <div className="lg:col-span-3 rounded-2xl border border-kd-border bg-kd-bg p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-kd-text">Your Progress</span>
                <span className="font-bold text-kd-primary">{prog.completionPercentage}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-kd-primary transition-all duration-300"
                  style={{ width: `${prog.completionPercentage}%` }}
                />
              </div>
              <p className="text-[11px] text-kd-text-muted">
                {prog.completedLessons} of {prog.totalPublishedLessons} lessons completed
              </p>

              {/* 3 Stat Chips */}
              <div className="grid grid-cols-3 gap-1 border-t border-kd-border pt-2.5 text-center">
                <div>
                  <span className="block text-xs font-bold text-kd-text">
                    {prog.totalPublishedLessons}
                  </span>
                  <span className="block text-[9px] text-kd-text-muted">Total Lessons</span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-kd-text">
                    {quizAssignments.length}
                  </span>
                  <span className="block text-[9px] text-kd-text-muted">Quiz Assigned</span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-kd-text">
                    {attendanceRate}%
                  </span>
                  <span className="block text-[9px] text-kd-text-muted">Attendance</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 6 Tabs Navigation (Image 4) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-kd-border no-scrollbar">
          {[
            { id: "overview", label: "Overview", icon: Home },
            { id: "lessons", label: "Lessons & Materials", icon: BookOpen },
            { id: "quizzes", label: "Quizzes", icon: ClipboardList },
            { id: "timetable", label: "Timetable", icon: CalendarDays },
            { id: "attendance", label: "Attendance", icon: CheckCircle2 },
            { id: "payments", label: "Payments", icon: CreditCard },
          ].map((tabItem) => {
            const Icon = tabItem.icon;
            const isActive = activeTab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setActiveTab(tabItem.id as any)}
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap",
                  isActive
                    ? "bg-kd-primary text-kd-primary-fg shadow-xs"
                    : "text-kd-text-muted hover:text-kd-text hover:bg-kd-surface-alt",
                )}
              >
                <Icon className="size-4" />
                <span>{tabItem.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: OVERVIEW (Image 4 2-Column Layout) */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT MAIN COLUMN (~65% width) */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-6">
              {/* Card 1: Continue Learning (Image 4) */}
              <div className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs space-y-3">
                <div>
                  <h2 className="font-[family-name:var(--font-jakarta)] font-bold text-base text-kd-text">
                    Continue Learning
                  </h2>
                  <p className="text-xs text-kd-text-muted">Pick up where you left off</p>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-kd-border bg-slate-50/60 p-4">
                  <div className="flex items-center gap-3.5">
                    {/* Video preview thumbnail */}
                    <div className="relative size-16 shrink-0 rounded-xl bg-gradient-to-tr from-slate-900 to-blue-900 flex items-center justify-center text-white overflow-hidden shadow-xs">
                      <PlayCircle className="size-6 text-white/90" />
                      <span className="absolute bottom-1 right-1 rounded-sm bg-black/70 px-1 text-[8px] font-semibold text-white">
                        45m
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-kd-text">
                          {continueLesson ? localize(continueLesson.title, locale) : "Unit 1 • Lesson 1: Introduction to Quadratic Equations"}
                        </span>
                        <span className="rounded-full bg-emerald-50 border border-emerald-100 px-2 py-0.2 text-[9px] font-bold text-emerald-700">
                          Completed
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-kd-text-muted line-clamp-2">
                        {continueLesson?.summary
                          ? localize(continueLesson.summary, locale)
                          : "Identify ax² + bx + c = 0 and determine roots. Learn the standard form, examples and step-by-step solution methods."}
                      </p>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0 rounded-xl border-kd-border bg-kd-surface text-xs font-semibold text-kd-primary hover:bg-kd-surface-alt h-9 px-4 cursor-pointer"
                    onClick={() => {
                      if (continueLesson) void handleToggleComplete(continueLesson);
                      else toast.info("Opening lesson review...");
                    }}
                  >
                    <RotateCcw className="mr-1.5 size-3.5" />
                    <span>Review</span>
                  </Button>
                </div>
              </div>

              {/* Card 2: Modules, Lessons & Materials Accordion (Image 4) */}
              <div className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-[family-name:var(--font-jakarta)] font-bold text-base text-kd-text">
                      Modules, Lessons & Materials
                    </h2>
                    <p className="text-xs text-kd-text-muted">
                      Complete all lessons, access notes and download materials
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-xs text-emerald-600">
                      {prog.completedLessons}/{prog.totalPublishedLessons || 2} Completed
                    </span>
                    <div className="mt-1 h-1.5 w-24 rounded-full bg-kd-surface-alt overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: "100%" }} />
                    </div>
                  </div>
                </div>

                {/* Modules list */}
                <div className="space-y-3">
                  {modules.map((mod, mIdx) => {
                    const isExpanded = openModuleIds.has(mod.id);
                    return (
                      <div key={mod.id} className="rounded-xl border border-kd-border overflow-hidden">
                        {/* Module Header Bar */}
                        <button
                          type="button"
                          onClick={() => toggleModuleAccordion(mod.id)}
                          className="w-full flex items-center justify-between bg-slate-50/80 px-4 py-3 text-left transition hover:bg-slate-100/70 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="rounded-lg bg-kd-surface-alt text-kd-primary font-bold text-[10px] px-2 py-0.5">
                              Module {mIdx + 1}
                            </span>
                            <span className="font-bold text-xs text-kd-text">
                              {localize(mod.title, locale) || "Unit 1: Quadratic Equations & Functions"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-kd-text-muted">
                            <span>{mod.lessons.length} lessons</span>
                            {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                          </div>
                        </button>

                        {/* Lessons inside Module */}
                        {isExpanded && (
                          <div className="divide-y divide-slate-100 bg-kd-surface">
                            {mod.lessons.map((lesson, lIdx) => {
                              const isBusy = busyLessonId === lesson.id;
                              return (
                                <div
                                  key={lesson.id}
                                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 hover:bg-kd-bg transition"
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                      <Check className="size-3.5 stroke-[2.5]" />
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-bold text-xs text-kd-text">
                                          Lesson {lIdx + 1}: {localize(lesson.title, locale)}
                                        </span>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] text-kd-text-muted">
                                        <span className="flex items-center gap-1">
                                          <Clock className="size-3" />
                                          <span>{lesson.estimatedMinutes || 45} min</span>
                                        </span>
                                        <span className="flex items-center gap-1 rounded bg-kd-surface-alt px-1.5 py-0.2">
                                          <Video className="size-3 text-kd-primary" /> Video
                                        </span>
                                        <span className="flex items-center gap-1 rounded bg-kd-surface-alt px-1.5 py-0.2">
                                          <FileText className="size-3 text-purple-600" /> Notes
                                        </span>
                                        <span className="flex items-center gap-1 rounded bg-kd-surface-alt px-1.5 py-0.2">
                                          <Download className="size-3 text-emerald-600" /> PDF
                                        </span>
                                        <span className="flex items-center gap-1 rounded bg-kd-surface-alt px-1.5 py-0.2">
                                          <ClipboardList className="size-3 text-amber-600" /> Worksheet
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2.5">
                                    <span className="rounded-full bg-emerald-50 border border-emerald-100 px-2 py-0.2 text-[9px] font-bold text-emerald-700">
                                      Completed
                                    </span>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={isBusy}
                                      onClick={() => handleToggleComplete(lesson)}
                                      className="h-7 rounded-lg border-kd-border bg-kd-surface text-[11px] font-semibold text-kd-text hover:border-kd-primary/40 hover:text-kd-primary cursor-pointer"
                                    >
                                      Review
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Card 3: Assigned Quizzes (Image 4) */}
              <div className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs space-y-3">
                <div>
                  <h2 className="font-[family-name:var(--font-jakarta)] font-bold text-base text-kd-text">
                    Assigned Quizzes
                  </h2>
                  <p className="text-xs text-kd-text-muted">Quizzes from this class</p>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-kd-border bg-slate-50/60 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-kd-surface-alt text-kd-primary">
                      <ClipboardList className="size-4.5" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-xs text-kd-text">
                          {quizAssignments[0]
                            ? localize(quizAssignments[0].displayTitle, locale)
                            : "Unit 1 Diagnostic Assessment"}
                        </span>
                        <span className="rounded-full bg-emerald-50 border border-emerald-100 px-2 py-0.2 text-[9px] font-bold text-emerald-700">
                          Open
                        </span>
                        <span className="rounded-full bg-kd-surface-alt px-2 py-0.2 text-[9px] text-kd-text-muted">
                          ⏱ 30 min
                        </span>
                        <span className="rounded-full bg-kd-surface-alt px-2 py-0.2 text-[9px] text-kd-text-muted">
                          Pass 60%
                        </span>
                        <span className="rounded-full bg-emerald-50 border border-emerald-100 px-2 py-0.2 text-[9px] font-bold text-emerald-700">
                          Best Score: 85%
                        </span>
                      </div>
                      <p className="text-[10px] text-kd-text-muted">
                        1 attempt • 20 questions
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:items-end gap-1.5">
                    {quizAssignments[0] ? (
                      <Button
                        asChild
                        size="sm"
                        className="rounded-xl bg-kd-primary hover:bg-kd-primary-hover text-kd-primary-fg text-xs font-semibold h-9 px-4.5 shadow-xs"
                      >
                        <Link href={`/quiz/${quizAssignments[0].quizId}`} className="flex items-center gap-1.5">
                          <Play className="size-3 fill-current" />
                          <span>Take Quiz</span>
                        </Link>
                      </Button>
                    ) : (
                      <Button
                        asChild
                        size="sm"
                        className="rounded-xl bg-kd-primary hover:bg-kd-primary-hover text-kd-primary-fg text-xs font-semibold h-9 px-4.5 shadow-xs"
                      >
                        <Link href="/quiz" className="flex items-center gap-1.5">
                          <Play className="size-3 fill-current" />
                          <span>Take Quiz</span>
                        </Link>
                      </Button>
                    )}

                    <Link
                      href="/quiz/my-attempts"
                      className="text-[11px] font-semibold text-kd-primary hover:underline"
                    >
                      View Results
                    </Link>
                  </div>
                </div>
              </div>

              {/* Card 4: Recent Lessons & Activities Timeline (Image 4) */}
              <div className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs space-y-3">
                <div>
                  <h2 className="font-[family-name:var(--font-jakarta)] font-bold text-base text-kd-text">
                    Recent Lessons & Activities
                  </h2>
                  <p className="text-xs text-kd-text-muted">Your latest learning activity in this class</p>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      icon: CheckCircle2,
                      color: "text-emerald-600 bg-emerald-50",
                      title: "Completed Lesson 1: Introduction to Quadratic Form",
                      date: "Today, 10:30 AM",
                    },
                    {
                      icon: Trophy,
                      color: "text-amber-600 bg-amber-50",
                      title: "Score 85% in Unit 1 Diagnostic Assessment",
                      date: "Yesterday, 04:20 PM",
                    },
                    {
                      icon: Download,
                      color: "text-blue-600 bg-blue-50",
                      title: "Downloaded Class Handout: Quadratic Formula Worksheet",
                      date: "Oct 28, 2026",
                    },
                    {
                      icon: CalendarDays,
                      color: "text-rose-600 bg-rose-50",
                      title: "Marked Present in October 25 Session",
                      date: "Oct 25, 2026",
                    },
                  ].map((act, i) => {
                    const Icon = act.icon;
                    return (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-3 rounded-xl border border-kd-border p-3 hover:bg-kd-bg transition"
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", act.color)}>
                            <Icon className="size-4" />
                          </div>
                          <span className="text-xs font-medium text-kd-text">{act.title}</span>
                        </div>
                        <span className="shrink-0 text-[10px] text-kd-text-muted">{act.date}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT SIDEBAR COLUMN (~35% width) */}
            <div className="lg:col-span-5 xl:col-span-4 space-y-6">
              {/* Widget 1: Weekly Schedule (Image 4) */}
              <div className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs space-y-3.5">
                <div className="flex items-center justify-between border-b border-kd-border pb-2.5">
                  <h3 className="font-[family-name:var(--font-jakarta)] font-bold text-sm text-kd-text flex items-center gap-1.5">
                    <CalendarDays className="size-4 text-kd-primary" />
                    <span>Weekly Schedule</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("timetable")}
                    className="text-xs font-semibold text-kd-primary hover:underline cursor-pointer"
                  >
                    See All
                  </button>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-kd-border bg-kd-bg p-3">
                    <div>
                      <span className="block font-bold text-xs text-kd-text">Wed, Oct 29</span>
                      <span className="block text-[11px] text-kd-text-muted mt-0.5">
                        ⏱ 04:30 PM - 06:00 PM • Online (Zoom)
                      </span>
                    </div>
                    <Button
                      size="sm"
                      className="h-7.5 rounded-lg bg-kd-primary hover:bg-kd-primary-hover text-kd-primary-fg text-[11px] font-semibold px-3 shadow-2xs"
                    >
                      Join Class
                    </Button>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-kd-border bg-kd-bg p-3">
                    <div>
                      <span className="block font-bold text-xs text-kd-text">Sat, Nov 01</span>
                      <span className="block text-[11px] text-kd-text-muted mt-0.5">
                        ⏱ 09:00 AM - 11:00 AM • Online (Zoom)
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7.5 rounded-lg border-kd-border bg-kd-surface text-[11px] font-semibold text-kd-text hover:border-kd-primary/40"
                    >
                      Open Link
                    </Button>
                  </div>
                </div>
              </div>

              {/* Widget 2: Attendance Summary Donut Chart (Image 4) */}
              <div className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs space-y-3.5">
                <div className="flex items-center justify-between border-b border-kd-border pb-2.5">
                  <h3 className="font-[family-name:var(--font-jakarta)] font-bold text-sm text-kd-text flex items-center gap-1.5">
                    <Clock className="size-4 text-kd-primary" />
                    <span>Attendance Summary</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("attendance")}
                    className="text-xs font-semibold text-kd-primary hover:underline cursor-pointer"
                  >
                    View All
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 py-1">
                  {/* Circular Donut Chart */}
                  <div className="relative flex size-24 shrink-0 items-center justify-center">
                    <svg className="size-full -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-slate-100"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className="text-emerald-500 transition-all duration-1000 ease-out"
                        strokeDasharray={`${attendanceRate}, 100`}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="font-[family-name:var(--font-jakarta)] text-base font-bold text-kd-text">
                        {attendanceRate}%
                      </span>
                    </div>
                  </div>

                  {/* Breakdown metrics */}
                  <div className="space-y-1.5 text-xs text-kd-text-muted min-w-[7rem]">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-emerald-700">
                        <Check className="size-3 stroke-[2.5]" /> Present:
                      </span>
                      <strong className="font-bold text-kd-text">{attendance?.summary.present ?? 0}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-amber-700">
                        <Clock className="size-3" /> Late:
                      </span>
                      <strong className="font-bold text-kd-text">{attendance?.summary.late ?? 0}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-rose-700">
                        <Circle className="size-3" /> Absent:
                      </span>
                      <strong className="font-bold text-kd-text">{attendance?.summary.absent ?? 0}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-kd-text-muted">
                        <Circle className="size-3" /> Unmarked:
                      </span>
                      <strong className="font-bold text-kd-text">{attendance?.summary.unmarked ?? 0}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Widget 3: Tuition & Course Payment */}
              <div className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs space-y-3.5">
                <div className="flex items-center justify-between border-b border-kd-border pb-2.5">
                  <h3 className="font-[family-name:var(--font-jakarta)] font-bold text-sm text-kd-text flex items-center gap-1.5">
                    <CreditCard className="size-4 text-kd-primary" />
                    <span>{isOneTimePlan ? "Course Payment" : "Monthly Tuition"}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("payments")}
                    className="text-xs font-semibold text-kd-primary hover:underline cursor-pointer"
                  >
                    View All
                  </button>
                </div>

                {billing && billing.invoices.length > 0 ? (
                  <div className="space-y-3">
                    {billing.invoices.slice(0, 2).map((inv) => {
                      const isPaid = inv.status === "PAID" || inv.status === "WAIVED";
                      const isOverdue = inv.status === "OVERDUE";
                      const confirmedPay = inv.payments.find(
                        (p) => p.status === "SUCCEEDED" || p.status === "PARTIALLY_REFUNDED",
                      );
                      return (
                        <div
                          key={inv.id}
                          className={cn(
                            "rounded-xl border p-3.5 space-y-2",
                            isPaid
                              ? "border-emerald-100 bg-emerald-50/40"
                              : isOverdue
                                ? "border-rose-100 bg-rose-50/40"
                                : "border-amber-100 bg-amber-50/40",
                          )}
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-kd-text">
                              {isOneTimePlan ? "One-Time Fee" : inv.periodYyyyMm}
                            </span>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[9px] font-bold text-white",
                                isPaid ? "bg-emerald-600" : isOverdue ? "bg-rose-600" : "bg-amber-600",
                              )}
                            >
                              {inv.status}
                            </span>
                          </div>
                          <div
                            className={cn(
                              "font-extrabold text-base",
                              isPaid ? "text-emerald-700" : isOverdue ? "text-rose-600" : "text-amber-700",
                            )}
                          >
                            {formatMoneyMinor(inv.totalMinor, inv.currency)}
                          </div>
                          <div className="text-[10px] text-kd-text-muted">
                            Due: {inv.dueAt.slice(0, 10)} • {inv.invoiceNumber}
                          </div>
                          <div className="flex items-center gap-2 pt-1">
                            {!isPaid && inv.balanceMinor > 0 ? (
                              <Button
                                size="sm"
                                className="h-7.5 rounded-lg bg-kd-primary hover:bg-kd-primary-hover text-kd-primary-fg text-[11px] font-semibold px-3 flex-1 shadow-2xs"
                                disabled={checkingOutInvoiceId === inv.id}
                                onClick={() => void handleInitiateCheckout(inv)}
                              >
                                Pay Now
                              </Button>
                            ) : confirmedPay ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7.5 rounded-lg border-emerald-200 bg-kd-surface text-[11px] font-semibold text-emerald-700 px-3 flex-1 hover:bg-emerald-50"
                                onClick={() => void handlePrintStudentReceipt(confirmedPay.paymentId)}
                              >
                                Receipt
                              </Button>
                            ) : null}
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7.5 rounded-lg border-kd-border bg-kd-surface text-[11px] font-semibold text-kd-text px-3 flex-1 hover:border-kd-primary/40"
                              onClick={() => setActiveTab("payments")}
                            >
                              View Details
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-kd-text-muted">No fee plan or invoices configured yet.</p>
                )}
              </div>

              {/* Widget 4: Need Help? (Image 4) */}
              <div className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-kd-border bg-kd-surface-alt text-2xl">
                    🤖
                  </div>
                  <div>
                    <h3 className="font-[family-name:var(--font-jakarta)] font-bold text-sm text-kd-text">
                      Need Help?
                    </h3>
                    <p className="text-[11px] text-kd-text-muted leading-snug mt-0.5">
                      Have questions about this class? Chat with Kadaima AI for instant help.
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full rounded-xl border-kd-border bg-kd-surface text-xs font-semibold text-kd-text hover:border-kd-primary/40 hover:text-kd-primary h-9 gap-1.5 shadow-2xs cursor-pointer"
                  onClick={() => toast.info("Kadaima AI study assistant is ready to help! Ask any question.")}
                >
                  <MessageSquare className="size-3.5 text-kd-primary" />
                  <span>Chat Now</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LESSONS & MATERIALS (Full detailed module tree) */}
        {activeTab === "lessons" && (
          <div className="rounded-2xl border border-kd-border bg-kd-surface p-6 shadow-2xs space-y-4">
            <h2 className="flex items-center gap-2 font-[family-name:var(--font-jakarta)] font-bold text-lg text-kd-text">
              <BookOpen className="size-5 text-kd-primary" />
              <span>{t("classes.learning.title")}</span>
            </h2>

            {modules.length === 0 ? (
              <p className="text-kd-text-muted text-sm">{t("classes.learning.noModules")}</p>
            ) : (
              <div className="space-y-4">
                {modules.map((mod, mIdx) => (
                  <div key={mod.id} className="space-y-3 rounded-xl border border-kd-border p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">Module {mIdx + 1}</Badge>
                        <h3 className="font-bold text-base text-kd-text">
                          {localize(mod.title, locale) || "Untitled Module"}
                        </h3>
                      </div>
                      <span className="text-kd-text-muted text-xs">{mod.lessons.length} lesson(s)</span>
                    </div>

                    <div className="space-y-3">
                      {mod.lessons.map((lesson, lIdx) => {
                        const lTitle = localize(lesson.title, locale) || "Untitled Lesson";
                        const lSummary = localize(lesson.summary, locale);
                        const lBody = localize(lesson.body, locale);
                        const isBusy = busyLessonId === lesson.id;

                        return (
                          <div
                            key={lesson.id}
                            className={`space-y-3 rounded-xl border p-4 transition ${
                              lesson.isCompleted ? "border-emerald-200 bg-emerald-50/30" : "border-kd-border bg-slate-50/60"
                            }`}
                          >
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-kd-text text-sm">
                                    {lIdx + 1}. {lTitle}
                                  </span>
                                  {lesson.estimatedMinutes ? (
                                    <Badge variant="outline" className="gap-1 text-xs">
                                      <Clock className="size-3" />
                                      {lesson.estimatedMinutes} min
                                    </Badge>
                                  ) : null}
                                  {lesson.isCompleted ? (
                                    <Badge className="bg-emerald-600 text-white text-xs">
                                      {t("classes.learning.completed")}
                                    </Badge>
                                  ) : null}
                                </div>
                                {lSummary ? <p className="text-kd-text-muted text-xs">{lSummary}</p> : null}
                                {lBody ? (
                                  <div className="mt-2 whitespace-pre-wrap rounded-lg border border-kd-border bg-kd-surface p-3 text-kd-text text-xs">
                                    {lBody}
                                  </div>
                                ) : null}
                              </div>

                              <Button
                                size="sm"
                                variant={lesson.isCompleted ? "outline" : "default"}
                                disabled={isBusy}
                                className={
                                  lesson.isCompleted
                                    ? "bg-kd-surface text-emerald-700"
                                    : "bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover"
                                }
                                onClick={() => handleToggleComplete(lesson)}
                              >
                                {lesson.isCompleted ? (
                                  <CheckCircle2 className="mr-1.5 size-4 text-emerald-600" />
                                ) : (
                                  <Circle className="mr-1.5 size-4" />
                                )}
                                {lesson.isCompleted ? t("classes.learning.completed") : t("classes.learning.markComplete")}
                              </Button>
                            </div>

                            {/* Lesson Resources */}
                            {lesson.resources.length > 0 ? (
                              <div className="space-y-2 border-t border-kd-border pt-3">
                                {lesson.resources.map((res) => {
                                  const rTitle = localize(res.title, locale) || "Material";
                                  const resBusy = busyResourceId === res.id;
                                  const meta = RESOURCE_UI_META[res.type] ?? RESOURCE_UI_META.DOCUMENT;
                                  const ResIcon = meta.icon;
                                  const sizeLabel = formatFileSize(res.sizeBytes);
                                  const notePreview =
                                    res.type === "TEACHER_NOTE"
                                      ? localize(res.noteText, locale)
                                      : null;
                                  const isDownloadableFile =
                                    res.hasPrivateFile && res.accessPolicy === "DOWNLOADABLE";

                                  return (
                                    <div
                                      key={res.id}
                                      className="rounded-lg border border-kd-border bg-kd-surface px-3 py-2.5 text-xs space-y-2"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                                          <ResIcon className="size-4 shrink-0 text-kd-primary" />
                                          <span className="font-medium text-kd-text truncate">
                                            {rTitle}
                                          </span>
                                          <Badge
                                            variant="outline"
                                            className={cn("text-[10px] font-semibold", meta.badgeClass)}
                                          >
                                            {meta.label}
                                          </Badge>
                                          {res.fileName ? (
                                            <span className="text-[11px] text-kd-text-muted">
                                              ({res.fileName}{sizeLabel ? ` • ${sizeLabel}` : ""})
                                            </span>
                                          ) : null}
                                          {isDownloadableFile && res.type !== "IMAGE" ? (
                                            <span className="inline-flex items-center gap-1 rounded bg-kd-surface-alt px-1.5 py-0.5 text-[10px] text-kd-text-muted">
                                              <Download className="size-2.5" />
                                              Downloadable
                                            </span>
                                          ) : null}
                                        </div>

                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="h-7 bg-kd-surface text-xs cursor-pointer"
                                          disabled={resBusy}
                                          onClick={() => handleOpenResource(lesson.id, res)}
                                        >
                                          {resBusy ? (
                                            <Loader2 className="mr-1 size-3 animate-spin" />
                                          ) : res.type === "VIDEO_EMBED" ? (
                                            <Play className="mr-1 size-3" />
                                          ) : res.type === "IMAGE" ? (
                                            <Eye className="mr-1 size-3" />
                                          ) : isDownloadableFile ? (
                                            <Download className="mr-1 size-3" />
                                          ) : (
                                            <ExternalLink className="mr-1 size-3" />
                                          )}
                                          <span>
                                            {isDownloadableFile && res.type !== "IMAGE"
                                              ? "Download"
                                              : meta.actionLabel}
                                          </span>
                                        </Button>
                                      </div>

                                      {notePreview ? (
                                        <div className="rounded-md border border-amber-100 bg-amber-50/50 px-3 py-2 text-[11px] text-kd-text whitespace-pre-wrap line-clamp-3">
                                          {notePreview}
                                        </div>
                                      ) : null}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: QUIZZES */}
        {activeTab === "quizzes" && (
          <div className="rounded-2xl border border-kd-border bg-kd-surface p-6 shadow-2xs space-y-4">
            <h2 className="flex items-center gap-2 font-[family-name:var(--font-jakarta)] font-bold text-lg text-kd-text">
              <ClipboardList className="size-5 text-kd-primary" />
              <span>{t("classes.quizzes.title")}</span>
            </h2>

            {quizAssignments.length === 0 ? (
              <p className="text-kd-text-muted text-sm">{t("classes.quizzes.noAssignments")}</p>
            ) : (
              <div className="space-y-3">
                {quizAssignments.map((qa) => {
                  const qTitle = localize(qa.displayTitle, locale) || "Class Quiz";
                  const summary = qa.studentAttemptSummary;
                  const canTake = qa.availabilityState === "OPEN";

                  return (
                    <div
                      key={qa.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-kd-border bg-kd-bg p-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-kd-text text-sm">{qTitle}</span>
                          <Badge variant="default" className="bg-kd-primary">
                            {qa.availabilityState}
                          </Badge>
                          {summary.bestScore !== null ? (
                            <Badge variant="secondary" className="text-xs">
                              Best Score: {summary.bestScore}%
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-xs text-kd-text-muted">
                          {summary.attemptCount} attempt(s) recorded
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {summary.latestResultToken ? (
                          <Button asChild size="sm" variant="outline" className="bg-kd-surface">
                            <Link href={`/results/${summary.latestResultToken}`}>
                              <Sparkles className="mr-1.5 size-3.5 text-kd-primary" />
                              <span>View Results</span>
                            </Link>
                          </Button>
                        ) : null}
                        {canTake ? (
                          <Button asChild size="sm" className="bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover">
                            <Link href={`/quiz/${qa.quizId}`}>Take Quiz</Link>
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: TIMETABLE */}
        {activeTab === "timetable" && (
          <div className="rounded-2xl border border-kd-border bg-kd-surface p-6 shadow-2xs space-y-4">
            <h2 className="flex items-center gap-2 font-[family-name:var(--font-jakarta)] font-bold text-lg text-kd-text">
              <CalendarClock className="size-5 text-kd-primary" />
              <span>{t("classes.schedule.title")}</span>
            </h2>

            {batch.schedules.length === 0 ? (
              <p className="text-kd-text-muted text-sm">{t("classes.schedule.noSlots")}</p>
            ) : (
              <div className="space-y-3">
                {batch.schedules.map((slot) => {
                  const isUrl =
                    slot.locationValue?.startsWith("http://") || slot.locationValue?.startsWith("https://");
                  return (
                    <div
                      key={slot.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-kd-border bg-kd-bg p-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-kd-text text-sm">
                            {t(`classes.schedule.days.${slot.weekday}`)}
                          </span>
                          <Badge variant="secondary">
                            {slot.localStartTime} – {slot.localEndTime}
                          </Badge>
                          <Badge variant="outline">{slot.timezone}</Badge>
                          <Badge variant="outline">{slot.locationType}</Badge>
                        </div>
                        {slot.locationValue && !isUrl ? (
                          <p className="text-kd-text-muted text-xs">{slot.locationValue}</p>
                        ) : null}
                      </div>

                      {isUrl && slot.locationValue ? (
                        <Button asChild size="sm" variant="outline" className="bg-kd-surface">
                          <a href={slot.locationValue} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="mr-1.5 size-3.5" />
                            <span>{t("classes.studentPortal.joinOnline")}</span>
                          </a>
                        </Button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: ATTENDANCE */}
        {activeTab === "attendance" && (
          <div className="rounded-2xl border border-kd-border bg-kd-surface p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 font-[family-name:var(--font-jakarta)] font-bold text-lg text-kd-text">
                  <CheckCircle2 className="size-5 text-kd-primary" />
                  <span>{t("classes.attendance.myAttendanceTitle")}</span>
                </h2>
                <p className="text-xs text-kd-text-muted mt-0.5">{t("classes.attendance.formulaHint")}</p>
              </div>
              <Badge className="bg-emerald-600 text-white text-sm">
                Rate: {attendanceRate}%
              </Badge>
            </div>

            {attendance ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 text-center">
                  <div className="text-xs text-emerald-700">Present</div>
                  <div className="mt-1 font-bold text-lg text-emerald-800">{attendance.summary.present}</div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 text-center">
                  <div className="text-xs text-amber-700">Late</div>
                  <div className="mt-1 font-bold text-lg text-amber-800">{attendance.summary.late}</div>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3 text-center">
                  <div className="text-xs text-rose-700">Absent</div>
                  <div className="mt-1 font-bold text-lg text-rose-800">{attendance.summary.absent}</div>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3 text-center">
                  <div className="text-xs text-blue-700">Excused</div>
                  <div className="mt-1 font-bold text-lg text-blue-800">{attendance.summary.excused}</div>
                </div>
                <div className="rounded-xl border border-kd-border bg-kd-surface-alt p-3 text-center">
                  <div className="text-xs text-kd-text-muted">Unmarked</div>
                  <div className="mt-1 font-bold text-lg text-kd-text">{attendance.summary.unmarked}</div>
                </div>
              </div>
            ) : null}

            {attendance && attendance.sessions.length > 0 ? (
              <div className="space-y-2 pt-2">
                {attendance.sessions.map((sess) => (
                  <div
                    key={sess.sessionId}
                    className="flex items-center justify-between rounded-xl border border-kd-border bg-kd-bg px-4 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-bold text-kd-text">{sess.localDate}</span>
                      <span className="text-kd-text-muted ml-2">
                        {new Date(sess.startsAtUtc).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        sess.attendanceStatus === "PRESENT"
                          ? "border-emerald-300 text-emerald-700"
                          : sess.attendanceStatus === "LATE"
                            ? "border-amber-300 text-amber-700"
                            : "border-rose-300 text-rose-700"
                      }
                    >
                      {sess.attendanceStatus}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-kd-text-muted text-xs">No attendance sessions recorded yet.</p>
            )}
          </div>
        )}

        {/* TAB 6: PAYMENTS */}
        {activeTab === "payments" && (
          <div className="rounded-2xl border border-kd-border bg-kd-surface p-6 shadow-2xs space-y-4">
            <h2 className="flex items-center gap-2 font-[family-name:var(--font-jakarta)] font-bold text-lg text-kd-text">
              <CreditCard className="size-5 text-kd-primary" />
              <span>{t("classes.billing.myTuitionTitle")}</span>
            </h2>

            {!billing || billing.invoices.length === 0 ? (
              <p className="text-kd-text-muted text-sm">{t("classes.billing.noStudentInvoices")}</p>
            ) : (
              <div className="space-y-3">
                {billing.invoices.map((inv) => {
                  const confirmedPayment = inv.payments.find(
                    (p) => p.status === "SUCCEEDED" || p.status === "PARTIALLY_REFUNDED",
                  );
                  const canPay =
                    inv.status !== "PAID" &&
                    inv.status !== "WAIVED" &&
                    inv.status !== "VOIDED" &&
                    inv.balanceMinor > 0;

                  return (
                    <div
                      key={inv.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-kd-border bg-kd-bg p-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-kd-text">{inv.periodYyyyMm}</span>
                          <span className="font-mono text-xs text-kd-text-muted">({inv.invoiceNumber})</span>
                          <Badge
                            className={
                              inv.status === "PAID"
                                ? "bg-emerald-600 text-white"
                                : inv.status === "OVERDUE"
                                  ? "bg-rose-600 text-white"
                                  : "bg-amber-600 text-white"
                            }
                          >
                            {inv.status}
                          </Badge>
                        </div>
                        <div className="text-xs text-kd-text-muted">
                          Total: <strong>{formatMoneyMinor(inv.totalMinor, inv.currency)}</strong> • Due: {inv.dueAt.slice(0, 10)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {canPay ? (
                          <>
                            <Button
                              size="sm"
                              className="bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover h-8 text-xs"
                              disabled={checkingOutInvoiceId === inv.id}
                              onClick={() => handleInitiateCheckout(inv)}
                            >
                              <CreditCard className="mr-1.5 size-3.5" />
                              Pay Now
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="bg-kd-surface h-8 text-xs border-kd-border"
                              onClick={() => {
                                setManualInvoice(inv);
                                setManualAmountLkr(String((inv.balanceMinor / 100).toFixed(2)));
                              }}
                            >
                              <Banknote className="mr-1.5 size-3.5" />
                              Bank Slip
                            </Button>
                          </>
                        ) : null}

                        {confirmedPayment ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="bg-kd-surface border-emerald-200 text-emerald-700 h-8 text-xs"
                            onClick={() => handlePrintStudentReceipt(confirmedPayment.paymentId)}
                          >
                            <Printer className="mr-1.5 size-3.5" />
                            Receipt
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Phase 6: Online Gateway Checkout Session Dialog */}
        <Dialog open={Boolean(checkoutSession)} onOpenChange={(open) => !open && setCheckoutSession(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {t("classes.billing.payOnlinePayHere")} ({checkoutSession?.mode})
              </DialogTitle>
              <DialogDescription>
                Order ID: {checkoutSession?.providerOrderId} • Amount: {checkoutSession?.currency}{" "}
                {checkoutSession?.amountFormatted}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2 text-sm">
              {checkoutSession?.testModeNotice ? (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900 text-xs">
                  {checkoutSession.testModeNotice}
                </div>
              ) : null}
              <p className="text-kd-text-muted text-xs">{t("classes.billing.pendingVerificationNote")}</p>
              {checkoutSession && checkoutSession.mode !== "TEST_SIMULATION_EXPLICIT" ? (
                <form method="post" action={checkoutSession.checkoutPayload.actionUrl}>
                  {Object.entries(checkoutSession.checkoutPayload.fields).map(([k, v]) => (
                    <input key={k} type="hidden" name={k} value={v} />
                  ))}
                  <Button type="submit" className="w-full bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover">
                    Proceed to PayHere Gateway ({checkoutSession.currency} {checkoutSession.amountFormatted})
                  </Button>
                </form>
              ) : null}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCheckoutSession(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Phase 6: Submit Manual Bank Slip / Cash Reference Dialog */}
        <Dialog open={Boolean(manualInvoice)} onOpenChange={(open) => !open && setManualInvoice(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("classes.billing.submitManualProof")}</DialogTitle>
              <DialogDescription>
                {manualInvoice?.invoiceNumber} ({manualInvoice?.periodYyyyMm}) • {t("classes.billing.pendingVerificationNote")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>{t("classes.billing.paymentChannel")}</Label>
                <Select
                  value={manualChannel}
                  onValueChange={(v) => setManualChannel(v as TuitionPaymentChannel)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BANK_TRANSFER">Bank Deposit / Transfer</SelectItem>
                    <SelectItem value="CASH">Cash Payment Reference</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Amount Paid (LKR)</Label>
                  <Input
                    type="number"
                    min="1"
                    step="50"
                    value={manualAmountLkr}
                    onChange={(e) => setManualAmountLkr(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("classes.billing.paidDate")}</Label>
                  <Input
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>{t("classes.billing.referenceNumber")}</Label>
                <Input
                  value={manualRef}
                  onChange={(e) => setManualRef(e.target.value)}
                  placeholder="e.g. BOC-20261031-8841"
                />
              </div>

              <div className="space-y-1.5">
                <Label>{t("classes.billing.proofFileOptional")}</Label>
                <Input
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  onChange={(e) => setManualFile(e.target.files?.[0] || null)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Note (optional)</Label>
                <Input
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="e.g. Deposited at Colombo Main Branch"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setManualInvoice(null)}>
                Cancel
              </Button>
              <Button onClick={handleSubmitManualPayment} disabled={submittingManual}>
                {submittingManual && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Submit for Teacher Verification
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Confirm End Enrollment Dialog */}
        <Dialog open={confirmLeaveOpen} onOpenChange={setConfirmLeaveOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>End Class Enrollment?</DialogTitle>
              <DialogDescription>
                You will lose immediate access to private lessons, materials, and upcoming sessions in{" "}
                <strong>{titleText}</strong>. You can re-join later using a valid class invite code.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setConfirmLeaveOpen(false)}
                disabled={leavingClass}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => void handleEndEnrollment()}
                disabled={leavingClass}
              >
                {leavingClass && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Confirm End Enrollment
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Teacher Note Reader Dialog */}
        <Dialog open={Boolean(noteViewer)} onOpenChange={(open) => !open && setNoteViewer(null)}>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <StickyNote className="size-4 text-amber-600" />
                <span>{noteViewer?.title}</span>
              </DialogTitle>
            </DialogHeader>
            <div className="max-h-[60vh] overflow-y-auto rounded-xl border border-amber-100 bg-amber-50/40 p-4 text-sm text-kd-text whitespace-pre-wrap leading-relaxed">
              {noteViewer?.body}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNoteViewer(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Video Lesson Embed Dialog */}
        <Dialog open={Boolean(videoViewer)} onOpenChange={(open) => !open && setVideoViewer(null)}>
          <DialogContent className="sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Video className="size-4 text-violet-600" />
                <span>{videoViewer?.title}</span>
              </DialogTitle>
            </DialogHeader>
            {videoViewer ? (
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-kd-border bg-black">
                <iframe
                  src={videoViewer.embedUrl}
                  title={videoViewer.title}
                  className="size-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : null}
            <DialogFooter className="gap-2">
              {videoViewer?.externalUrl ? (
                <Button variant="outline" asChild>
                  <a href={videoViewer.externalUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-1.5 size-3.5" />
                    Open in New Tab
                  </a>
                </Button>
              ) : null}
              <Button variant="outline" onClick={() => setVideoViewer(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Image Preview Lightbox Dialog */}
        <Dialog
          open={Boolean(imageViewer)}
          onOpenChange={(open) => {
            if (!open) {
              if (imageViewer?.blobUrl) URL.revokeObjectURL(imageViewer.blobUrl);
              setImageViewer(null);
            }
          }}
        >
          <DialogContent className="sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ImageIcon className="size-4 text-sky-600" />
                <span>{imageViewer?.title}</span>
              </DialogTitle>
            </DialogHeader>
            {imageViewer ? (
              <div className="flex max-h-[65vh] items-center justify-center overflow-auto rounded-xl border border-kd-border bg-kd-surface-alt p-2">
                <img
                  src={imageViewer.blobUrl}
                  alt={imageViewer.title}
                  className="max-h-[60vh] w-auto rounded-lg object-contain"
                />
              </div>
            ) : null}
            <DialogFooter className="gap-2">
              {imageViewer?.canDownload ? (
                <Button asChild className="bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover">
                  <a
                    href={imageViewer.blobUrl}
                    download={imageViewer.fileName || "material-image.png"}
                  >
                    <Download className="mr-1.5 size-3.5" />
                    Download Image
                  </a>
                </Button>
              ) : null}
              <Button
                variant="outline"
                onClick={() => {
                  if (imageViewer?.blobUrl) URL.revokeObjectURL(imageViewer.blobUrl);
                  setImageViewer(null);
                }}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </PublicQuizShell>
  );
}
