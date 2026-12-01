"use client";

import type { ReactNode } from "react";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { useI18n } from "@/hooks/use-i18n";

export function SiteStaticPage({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { t } = useI18n();

  return (
    <PublicQuizShell>
      <main className="public-container flex-1 py-5 sm:py-7">
        <div className="max-w-3xl space-y-5">
          <header className="space-y-2">
            <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight break-words text-kd-text sm:text-[34px]">
              {t(title)}
            </h1>
            {subtitle ? <p className="text-sm text-kd-text-muted sm:text-base">{t(subtitle)}</p> : null}
          </header>
          <div className="space-y-5 rounded-2xl border border-kd-border bg-kd-surface p-4 text-sm leading-relaxed text-kd-text-muted sm:p-6 sm:text-[15px] [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:font-[family-name:var(--font-jakarta)] [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-kd-text [&_h2:first-child]:mt-0 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
            {children}
          </div>
        </div>
      </main>
    </PublicQuizShell>
  );
}
