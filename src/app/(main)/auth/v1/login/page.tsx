import type { Metadata } from "next";
import Link from "next/link";

import { buildPageMetadata } from "@/lib/page-seo";

import { UiText } from "@/components/i18n/ui-text";

import { AuthShell } from "../../_components/auth-shell";
import { LoginForm } from "../../_components/login-form";
import { GoogleButton } from "../../_components/social-auth/google-button";

export const metadata: Metadata = buildPageMetadata({
  title: "Log in",
  description: "Sign in to your Kadaima account to continue practice quizzes and track progress.",
  path: "/login",
  noIndex: true,
});

export default async function LoginV1({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const redirectTo = typeof next === "string" && /^\/classes\/[\da-f-]{36}$/i.test(next) ? next : undefined;

  return (
    <AuthShell
      title="customerAuth.welcome"
      description="customerAuth.loginDescription"
      backHref="/"
      backLabel="customerAuth.home"
    >
      <div className="space-y-4">
        <LoginForm redirectTo={redirectTo} />
        <div className="relative text-center text-xs text-kd-text-muted after:absolute after:inset-0 after:top-1/2 after:border-t after:border-kd-border">
          <span className="relative z-10 bg-kd-surface px-2"><UiText id="customerAuth.or" /></span>
        </div>
        <GoogleButton accountType="student" redirectTo={redirectTo} />
        <p className="text-center text-xs text-kd-text-muted">
          <UiText id="customerAuth.newHere" />{" "}
          <Link prefetch={false} href="/student/register" className="font-medium text-kd-primary hover:underline">
            <UiText id="customerAuth.student" />
          </Link>
          {" · "}
          <Link prefetch={false} href="/teacher/register" className="font-medium text-kd-primary hover:underline">
            <UiText id="customerAuth.teacher" />
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
