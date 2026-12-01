import Link from "next/link";

import { AccountRegisterForm } from "../../../_components/account-register-form";
import { AuthShell } from "../../../_components/auth-shell";
import { GoogleButton } from "../../../_components/social-auth/google-button";

export default function RegisterStudentV1() {
  return (
    <AuthShell
      title="Student registration"
      description="Create a student account to join classes and access learning materials."
      backHref="/login"
      backLabel="Back to Login"
    >
      <div className="space-y-4">
        <AccountRegisterForm accountType="student" />
        <div className="relative text-center text-xs text-kd-text-muted after:absolute after:inset-0 after:top-1/2 after:border-t after:border-kd-border">
          <span className="relative z-10 bg-kd-surface px-2">or</span>
        </div>
        <GoogleButton accountType="student" redirectTo="/" />
        <p className="text-center text-xs text-kd-text-muted">
          Teaching instead?{" "}
          <Link prefetch={false} href="/teacher/register" className="font-medium text-kd-primary hover:underline">
            Register as a teacher
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
