import Link from "next/link";

import { AccountRegisterForm } from "../../../_components/account-register-form";
import { UiText } from "@/components/i18n/ui-text";

import { AuthShell } from "../../../_components/auth-shell";
import { GoogleButton } from "../../../_components/social-auth/google-button";

export default function RegisterStudentV1() {
  return (
    <AuthShell
      title="customerAuth.studentRegistration"
      description="customerAuth.studentDescription"
      backHref="/login"
      backLabel="customerAuth.backToLogin"
    >
      <div className="space-y-4">
        <AccountRegisterForm accountType="student" />
        <div className="relative text-center text-xs text-kd-text-muted after:absolute after:inset-0 after:top-1/2 after:border-t after:border-kd-border">
          <span className="relative z-10 bg-kd-surface px-2"><UiText id="customerAuth.or" /></span>
        </div>
        <GoogleButton accountType="student" redirectTo="/" />
        <p className="text-center text-xs text-kd-text-muted">
          <UiText id="customerAuth.teachingInstead" />{" "}
          <Link prefetch={false} href="/teacher/register" className="font-medium text-kd-primary hover:underline">
            <UiText id="customerAuth.registerTeacher" />
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
