import type { Metadata } from "next";
import Link from "next/link";

import { GraduationCap, Presentation } from "lucide-react";

import { Button } from "@/components/ui/button";
import { buildPageMetadata } from "@/lib/page-seo";

import { UiText } from "@/components/i18n/ui-text";

import { AuthShell } from "../../_components/auth-shell";

export const metadata: Metadata = buildPageMetadata({
  title: "Create account",
  description: "Register as a student or teacher on Kadaima.",
  path: "/register",
  noIndex: true,
});

export default function RegisterHubV1() {
  return (
    <AuthShell
      title="customerAuth.create"
      description="customerAuth.choose"
      backHref="/login"
      backLabel="customerAuth.backToLogin"
    >
      <div className="grid gap-3">
        <Button asChild variant="outline" className="h-auto border-kd-border bg-kd-bg justify-start gap-4 p-4 text-left">
          <Link prefetch={false} href="/student/register">
            <GraduationCap className="size-6 shrink-0 text-kd-primary" />
            <span>
              <span className="block font-medium text-kd-text"><UiText id="customerAuth.registerStudent" /></span>
              <span className="block text-xs font-normal text-kd-text-muted"><UiText id="customerAuth.studentDescription" /></span>
            </span>
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-auto border-kd-border bg-kd-bg justify-start gap-4 p-4 text-left">
          <Link prefetch={false} href="/teacher/register">
            <Presentation className="size-6 shrink-0 text-kd-primary" />
            <span>
              <span className="block font-medium text-kd-text"><UiText id="customerAuth.registerTeacher" /></span>
              <span className="block text-xs font-normal text-kd-text-muted"><UiText id="customerAuth.teacherDescription" /></span>
            </span>
          </Link>
        </Button>
      </div>
    </AuthShell>
  );
}
