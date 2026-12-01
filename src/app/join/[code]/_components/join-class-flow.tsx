"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Mail,
  Phone,
  RefreshCw,
  ShieldAlert,
  User,
} from "lucide-react";
import { toast } from "sonner";

import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useI18n } from "@/hooks/use-i18n";
import {
  acceptClassInvitation,
  completeClassInviteSetup,
  fetchClassInvitationPreview,
  resendClassInviteOtp,
  type ClassInvitationPreview,
} from "@/lib/classes-api";
import { setClientCookie } from "@/lib/cookie.client";
import { localize } from "@/types/quiz";

export function JoinClassFlow({ code }: { code: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale } = useI18n();

  const [loading, setLoading] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ClassInvitationPreview | null>(null);

  const [step, setStep] = useState<"details" | "verify">(() =>
    searchParams.get("step") === "verify" && searchParams.get("email") ? "verify" : "details",
  );
  const [name, setName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState(() => searchParams.get("email") || "");
  const [submittingDetails, setSubmittingDetails] = useState(false);

  const [hasExistingPassword, setHasExistingPassword] = useState(false);
  const [enrollmentStatus, setEnrollmentStatus] = useState<string>("ACTIVE");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submittingVerify, setSubmittingVerify] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPreviewError(null);

    fetchClassInvitationPreview(code)
      .then((data) => {
        if (!active) return;
        setPreview(data);
      })
      .catch((err) => {
        if (!active) return;
        setPreviewError(err instanceof Error ? err.message : "Invalid or expired invitation link.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [code]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleAcceptSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !mobileNumber.trim() || !email.trim()) {
      toast.error("Please enter your name, mobile number, and email address.");
      return;
    }

    setSubmittingDetails(true);
    try {
      const res = await acceptClassInvitation(code, {
        name: name.trim(),
        mobileNumber: mobileNumber.trim(),
        email: email.trim().toLowerCase(),
      });
      setEmail(res.email);
      setHasExistingPassword(res.hasExistingPassword);
      setEnrollmentStatus(res.enrollmentStatus);
      setStep("verify");
      setResendCooldown(30);
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not join class");
    } finally {
      setSubmittingDetails(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim() || resendCooldown > 0) return;
    setResending(true);
    try {
      const res = await resendClassInviteOtp(code, email.trim().toLowerCase());
      setResendCooldown(30);
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to resend code");
    } finally {
      setResending(false);
    }
  };

  const handleVerifySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) {
      toast.error("Enter the verification code sent to your email.");
      return;
    }
    if (!hasExistingPassword) {
      if (newPassword.length < 8) {
        toast.error("Password must be at least 8 characters long.");
        return;
      }
      if (newPassword !== confirmPassword) {
        toast.error("Passwords do not match.");
        return;
      }
    } else if (newPassword && newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long.");
      return;
    } else if (newPassword && newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setSubmittingVerify(true);
    try {
      const res = await completeClassInviteSetup(code, {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        ...(newPassword ? { newPassword } : {}),
      });

      setClientCookie("session_token", res.accessToken, 1);
      toast.success("Email verified! Opening your class materials and quizzes…");
      router.push(`/classes/${res.classId}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setSubmittingVerify(false);
    }
  };

  if (loading) {
    return <PublicContentSkeleton variant="detail" />;
  }

  if (previewError || !preview) {
    return (
      <Card className="border-rose-200 bg-white shadow-sm">
        <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
          <ShieldAlert className="size-10 text-rose-500" />
          <h1 className="font-bold text-xl text-slate-900">Invitation Unavailable</h1>
          <p className="text-sm text-slate-600">{previewError || "This class invitation link is not valid."}</p>
          <Button asChild variant="outline" className="mt-2 rounded-xl">
            <Link href="/">Return Home</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const classTitle = localize(preview.classTitle, locale) || "Class";
  const courseTitle = preview.courseTitle ? localize(preview.courseTitle, locale) : null;

  return (
    <div className="space-y-6">
      {/* CLASS INVITATION SUMMARY */}
      <Card className="overflow-hidden border-[#D8E6F8] bg-gradient-to-br from-[#EBF3FE] via-[#F5F9FF] to-white shadow-sm">
        <CardHeader className="space-y-2 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-semibold text-xs text-[#1769D2] ring-1 ring-[#1769D2]/20">
              <GraduationCap className="size-3.5" />
              Class Invitation
            </span>
            {courseTitle ? (
              <span className="rounded-full bg-blue-100/80 px-2.5 py-0.5 font-semibold text-xs text-blue-800">
                {courseTitle}
              </span>
            ) : null}
            {[preview.grade, preview.subject].filter(Boolean).length > 0 ? (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700">
                {[preview.grade, preview.subject].filter(Boolean).join(" • ")}
              </span>
            ) : null}
          </div>

          <CardTitle className="font-[family-name:var(--font-outfit)] font-extrabold text-2xl text-[#12243E]">
            {classTitle}
          </CardTitle>
          <CardDescription className="text-slate-600">
            Invited by{" "}
            {preview.teacherSlug ? (
              <Link href={`/t/${preview.teacherSlug}`} className="font-semibold text-[#1769D2] hover:underline">
                {preview.teacherName}
              </Link>
            ) : (
              <strong className="text-slate-800">{preview.teacherName}</strong>
            )}
          </CardDescription>
        </CardHeader>
      </Card>

      {step === "details" ? (
        <Card className="border-slate-200/90 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Accept Invite &amp; Join Class</CardTitle>
            <CardDescription>
              Enter your details below. We will enroll you and send a 6-digit verification code to your email so you can
              set a password and open your class materials &amp; quizzes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAcceptSubmit} className="space-y-4">
              <Field className="gap-1.5">
                <FieldLabel htmlFor="invite-name">Full Name</FieldLabel>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 size-4 text-slate-400" />
                  <Input
                    id="invite-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Kasun Perera"
                    className="pl-9"
                  />
                </div>
              </Field>

              <Field className="gap-1.5">
                <FieldLabel htmlFor="invite-phone">Mobile Number</FieldLabel>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 size-4 text-slate-400" />
                  <Input
                    id="invite-phone"
                    type="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="0771234567"
                    className="pl-9"
                  />
                </div>
                <FieldDescription>Your teacher receives your name, mobile number, and email.</FieldDescription>
              </Field>

              <Field className="gap-1.5">
                <FieldLabel htmlFor="invite-email">Email Address</FieldLabel>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 size-4 text-slate-400" />
                  <Input
                    id="invite-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="pl-9"
                  />
                </div>
                <FieldDescription>We will send your verification code to this email address.</FieldDescription>
              </Field>

              <Button
                type="submit"
                disabled={submittingDetails}
                className="w-full rounded-xl bg-[#1769D2] py-5 font-semibold text-white hover:bg-[#1152AA]"
              >
                {submittingDetails ? (
                  <>
                    <Spinner className="mr-2 size-4" />
                    Enrolling &amp; Sending Code…
                  </>
                ) : (
                  <>
                    <span>Accept Invite &amp; Continue</span>
                    <ArrowRight className="ml-2 size-4" />
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-slate-200/90 bg-white shadow-sm">
          <CardHeader>
            <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-xs text-emerald-700">
              <CheckCircle2 className="size-3.5" />
              {enrollmentStatus === "PENDING" ? "Enrollment Request Submitted" : "Enrolled in Class"}
            </div>
            <CardTitle className="text-lg">Verify Email &amp; Set Password</CardTitle>
            <CardDescription>
              Enter the 6-digit verification code sent to <strong className="text-slate-800">{email}</strong>
              {hasExistingPassword
                ? " to confirm your email and open your class."
                : " and choose a password to unlock your class materials and quizzes."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleVerifySubmit} className="space-y-4">
              <Field className="gap-1.5">
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="invite-otp">Verification Code</FieldLabel>
                  <button
                    type="button"
                    disabled={resending || resendCooldown > 0}
                    onClick={() => void handleResend()}
                    className="inline-flex items-center gap-1 font-semibold text-xs text-[#1769D2] hover:underline disabled:opacity-50"
                  >
                    <RefreshCw className="size-3" />
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-2.5 size-4 text-slate-400" />
                  <Input
                    id="invite-otp"
                    required
                    inputMode="numeric"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="6-digit code"
                    className="pl-9 font-mono tracking-widest"
                  />
                </div>
              </Field>

              <Field className="gap-1.5">
                <FieldLabel htmlFor="invite-password">
                  {hasExistingPassword ? "New Password (Optional)" : "Create Password"}
                </FieldLabel>
                <div className="relative">
                  <Input
                    id="invite-password"
                    type={showPass ? "text" : "password"}
                    required={!hasExistingPassword}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </Field>

              {(!hasExistingPassword || newPassword.length > 0) ? (
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="invite-confirm-password">Confirm Password</FieldLabel>
                  <Input
                    id="invite-confirm-password"
                    type={showPass ? "text" : "password"}
                    required={!hasExistingPassword || newPassword.length > 0}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                  />
                </Field>
              ) : null}

              <Button
                type="submit"
                disabled={submittingVerify}
                className="w-full rounded-xl bg-[#1769D2] py-5 font-semibold text-white hover:bg-[#1152AA]"
              >
                {submittingVerify ? (
                  <>
                    <Spinner className="mr-2 size-4" />
                    Verifying…
                  </>
                ) : (
                  <>
                    <BookOpen className="mr-2 size-4" />
                    <span>Verify &amp; Open Class Materials</span>
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={() => setStep("details")}
                className="w-full text-center text-xs text-slate-500 hover:text-slate-700 hover:underline"
              >
                Use a different email or mobile number
              </button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
