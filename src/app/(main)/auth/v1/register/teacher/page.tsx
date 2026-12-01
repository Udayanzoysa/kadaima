import Link from "next/link";

import { AccountRegisterForm } from "../../../_components/account-register-form";
import { AuthShell } from "../../../_components/auth-shell";
import { GoogleButton } from "../../../_components/social-auth/google-button";

export default function RegisterTeacherV1() {
  return (
    <AuthShell
      title="Teacher registration"
      description="Create a teacher account to manage your courses and classes."
      backHref="/login"
      backLabel="Back to Login"
    >
      <div className="space-y-4">
        <AccountRegisterForm accountType="teacher" />
        <div className="relative text-center text-xs text-kd-text-muted after:absolute after:inset-0 after:top-1/2 after:border-t after:border-kd-border">
          <span className="relative z-10 bg-kd-surface px-2">or</span>
        </div>
        <GoogleButton accountType="teacher" />
        <p className="text-center text-xs text-kd-text-muted">
          Learning instead?{" "}
          <Link prefetch={false} href="/student/register" className="font-medium text-kd-primary hover:underline">
            Register as a student
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
