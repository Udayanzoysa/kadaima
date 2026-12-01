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
  const { locale, t } = useI18n();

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
        setPreviewError(err instanceof Error ? err.message : t("studentClassUi.invalidInvite"));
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
      toast.error(t("studentClassUi.validationDetails"));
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
      toast.error(err instanceof Error ? err.message : t("studentClassUi.joinFailed"));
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
      toast.error(err instanceof Error ? err.message : t("studentClassUi.resendFailed"));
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
        toast.error(t("studentClassUi.passwordTooShort"));
        return;
      }
      if (newPassword !== confirmPassword) {
        toast.error(t("studentClassUi.passwordMismatch"));
        return;
      }
    } else if (newPassword && newPassword.length < 8) {
      toast.error(t("studentClassUi.passwordTooShort"));
      return;
    } else if (newPassword && newPassword !== confirmPassword) {
      toast.error(t("studentClassUi.passwordMismatch"));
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
      toast.success(t("studentClassUi.verifiedOpening"));
      router.push(`/classes/${res.classId}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("studentClassUi.verifyFailed"));
    } finally {
      setSubmittingVerify(false);
    }
  };

  if (loading) {
    return <PublicContentSkeleton variant="detail" />;
  }

  if (previewError || !preview) {
    return (
      <Card className="border-kd-live/30 bg-kd-surface shadow-sm">
        <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
          <ShieldAlert className="size-10 text-kd-live" />
          <h1 className="font-heading text-xl font-bold text-kd-text">{t("studentClassUi.inviteUnavailable")}</h1>
          <p className="text-sm text-kd-text-muted">{previewError || t("studentClassUi.invalidInvite")}</p>
          <Button asChild variant="outline" className="mt-2 rounded-xl">
            <Link href="/">{t("studentClassUi.returnHome")}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const classTitle = localize(preview.classTitle, locale) || t("studentClassUi.class");
  const courseTitle = preview.courseTitle ? localize(preview.courseTitle, locale) : null;

  return (
    <div className="space-y-6">
      {/* CLASS INVITATION SUMMARY */}
      <Card className="overflow-hidden border-kd-border bg-kd-surface shadow-sm">
        <CardHeader className="space-y-2 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-kd-surface px-3 py-1 font-semibold text-xs text-kd-primary ring-1 ring-kd-border">
              <GraduationCap className="size-3.5" />{t("studentClassUi.classInvitation")}
            </span>
            {courseTitle ? (
              <span className="rounded-full bg-kd-surface-alt px-2.5 py-0.5 text-xs font-semibold text-kd-primary">
                {courseTitle}
              </span>
            ) : null}
            {[preview.grade, preview.subject].filter(Boolean).length > 0 ? (
              <span className="rounded-full bg-kd-surface-alt px-2.5 py-0.5 text-xs text-kd-text">
                {[preview.grade, preview.subject].filter(Boolean).join(" • ")}
              </span>
            ) : null}
          </div>

          <h1 className="font-heading text-2xl font-bold text-kd-text">{classTitle}</h1>
          <CardDescription className="text-kd-text-muted">{t("studentClassUi.invitedBy")}{" "}
            {preview.teacherSlug ? (
              <Link href={`/t/${preview.teacherSlug}`} className="font-semibold text-kd-primary hover:underline">
                {preview.teacherName}
              </Link>
            ) : (
              <strong className="text-kd-text">{preview.teacherName}</strong>
            )}
          </CardDescription>
        </CardHeader>
      </Card>

      {step === "details" ? (
        <Card className="border-kd-border bg-kd-surface shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">{t("studentClassUi.acceptAndJoin")}</CardTitle>
            <CardDescription>
              Enter your details below. We will enroll you and send a 6-digit verification code to your email so you can
              set a password and open your class materials &amp; quizzes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAcceptSubmit} className="space-y-4">
              <Field className="gap-1.5">
                <FieldLabel htmlFor="invite-name">{t("studentClassUi.fullName")}</FieldLabel>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 size-4 text-kd-text-muted" />
                  <Input
                    id="invite-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t("studentClassUi.exampleName")}
                    className="pl-9"
                  />
                </div>
              </Field>

              <Field className="gap-1.5">
                <FieldLabel htmlFor="invite-phone">{t("studentClassUi.mobileNumber")}</FieldLabel>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 size-4 text-kd-text-muted" />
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
                <FieldDescription>{t("studentClassUi.teacherContactNotice")}</FieldDescription>
              </Field>

              <Field className="gap-1.5">
                <FieldLabel htmlFor="invite-email">{t("studentClassUi.emailAddress")}</FieldLabel>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 size-4 text-kd-text-muted" />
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
                <FieldDescription>{t("studentClassUi.codeEmailNotice")}</FieldDescription>
              </Field>

              <Button
                type="submit"
                disabled={submittingDetails}
                className="w-full rounded-xl bg-kd-primary py-5 font-semibold text-kd-primary-fg hover:bg-kd-primary-hover"
              >
                {submittingDetails ? (
                  <>
                    <Spinner className="mr-2 size-4" />{t("studentClassUi.enrollingSending")}
                  </>
                ) : (
                  <>
                    <span>{t("studentClassUi.acceptInviteContinue")}</span>
                    <ArrowRight className="ml-2 size-4" />
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-kd-border bg-kd-surface shadow-sm">
          <CardHeader>
            <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-xs text-emerald-700">
              <CheckCircle2 className="size-3.5" />
              {enrollmentStatus === "PENDING" ? t("studentClassUi.requestSubmitted") : t("studentClassUi.enrolledInClass")}
            </div>
            <CardTitle className="text-lg">{t("studentClassUi.verifySetPassword")}</CardTitle>
            <CardDescription>
              Enter the 6-digit verification code sent to <strong className="text-kd-text">{email}</strong>
              {hasExistingPassword
                ? " to confirm your email and open your class."
                : " and choose a password to unlock your class materials and quizzes."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleVerifySubmit} className="space-y-4">
              <Field className="gap-1.5">
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="invite-otp">{t("studentClassUi.verificationCode")}</FieldLabel>
                  <button
                    type="button"
                    disabled={resending || resendCooldown > 0}
                    onClick={() => void handleResend()}
                    className="inline-flex items-center gap-1 font-semibold text-xs text-kd-primary hover:underline disabled:opacity-50"
                  >
                    <RefreshCw className="size-3" />
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : t("studentClassUi.resendCode")}
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-2.5 size-4 text-kd-text-muted" />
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
                  {hasExistingPassword ? t("studentClassUi.newPasswordOptional") : t("studentClassUi.createPassword")}
                </FieldLabel>
                <div className="relative">
                  <Input
                    id="invite-password"
                    type={showPass ? "text" : "password"}
                    required={!hasExistingPassword}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t("studentClassUi.passwordHint")}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-2.5 text-kd-text-muted hover:text-kd-text-muted"
                    aria-label={t("studentClassUi.togglePassword")}
                  >
                    {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </Field>

              {(!hasExistingPassword || newPassword.length > 0) ? (
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="invite-confirm-password">{t("studentClassUi.confirmPassword")}</FieldLabel>
                  <Input
                    id="invite-confirm-password"
                    type={showPass ? "text" : "password"}
                    required={!hasExistingPassword || newPassword.length > 0}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t("studentClassUi.reenterPassword")}
                  />
                </Field>
              ) : null}

              <Button
                type="submit"
                disabled={submittingVerify}
                className="w-full rounded-xl bg-kd-primary py-5 font-semibold text-kd-primary-fg hover:bg-kd-primary-hover"
              >
                {submittingVerify ? (
                  <>
                    <Spinner className="mr-2 size-4" />{t("studentClassUi.verifying")}
                  </>
                ) : (
                  <>
                    <BookOpen className="mr-2 size-4" />
                    <span>{t("studentClassUi.verifyOpenMaterials")}</span>
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={() => setStep("details")}
                className="w-full text-center text-xs text-kd-text-muted hover:text-kd-text hover:underline"
              >{t("studentClassUi.differentContact")}
              </button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
