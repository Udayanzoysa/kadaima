import { Suspense } from "react";
import type { Metadata } from "next";

import { Spinner } from "@/components/ui/spinner";

import { AuthShell } from "../../_components/auth-shell";
import { ResetPasswordForm } from "../../_components/reset-password-form";

export const metadata: Metadata = {
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="customerAuth.reset"
      description="customerAuth.resetHint"
    >
      <Suspense
        fallback={
          <div className="flex justify-center py-8">
            <Spinner className="size-6 text-kd-primary" />
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
