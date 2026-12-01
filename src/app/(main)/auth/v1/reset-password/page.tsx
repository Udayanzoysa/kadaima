import { Suspense } from "react";

import { Spinner } from "@/components/ui/spinner";

import { AuthShell } from "../../_components/auth-shell";
import { ResetPasswordForm } from "../../_components/reset-password-form";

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
