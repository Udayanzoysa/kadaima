import Link from "next/link";

import { AccountRegisterForm } from "../../../_components/account-register-form";
import { UiText } from "@/components/i18n/ui-text";

import { AuthShell } from "../../../_components/auth-shell";
import { GoogleButton } from "../../../_components/social-auth/google-button";

export default function RegisterTeacherV1() {
  return (
    <AuthShell
      title="customerAuth.teacherRegistration"
      description="customerAuth.teacherDescription"
      backHref="/login"
      backLabel="customerAuth.backToLogin"
    >
      <div className="space-y-4">
        <AccountRegisterForm accountType="teacher" />
        <div className="relative text-center text-xs text-kd-text-muted after:absolute after:inset-0 after:top-1/2 after:border-t after:border-kd-border">
          <span className="relative z-10 bg-kd-surface px-2"><UiText id="customerAuth.or" /></span>
        </div>
        <GoogleButton accountType="teacher" />
        <p className="text-center text-xs text-kd-text-muted">
          <UiText id="customerAuth.learningInstead" />{" "}
          <Link prefetch={false} href="/student/register" className="font-medium text-kd-primary hover:underline">
            <UiText id="customerAuth.registerStudent" />
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
