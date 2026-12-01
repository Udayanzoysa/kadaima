"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { useI18n } from "@/hooks/use-i18n";
import type { HomepageLocalized } from "@/lib/public-quizzes";

function pickLocalized(value: HomepageLocalized | null | undefined, locale: string): string {
  if (!value) return "";
  const loc = locale === "si" || locale === "ta" ? locale : "en";
  return (value[loc] || value.en || value.si || value.ta || "").trim();
}

export function PublicHomePromo({
  promo,
}: {
  promo: {
    enabled: boolean;
    badge: HomepageLocalized;
    title: HomepageLocalized;
    description: HomepageLocalized;
    ctaLabel: HomepageLocalized;
    ctaHref: string;
  };
}) {
  const { locale } = useI18n();
  if (!promo.enabled) return null;

  const badge = pickLocalized(promo.badge, locale);
  const title = pickLocalized(promo.title, locale);
  const description = pickLocalized(promo.description, locale);
  const ctaLabel = pickLocalized(promo.ctaLabel, locale);
  const href = promo.ctaHref?.trim() || "/courses";

  if (!title && !description) return null;

  return (
    <section className="overflow-hidden rounded-[16px] border border-kd-border bg-kd-surface p-5 sm:p-7">
      {badge ? (
        <span className="inline-flex rounded-md border border-kd-border bg-kd-surface-alt px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-kd-primary uppercase">
          {badge}
        </span>
      ) : null}
      {title ? (
        <h2 className="mt-2.5 font-[family-name:var(--font-jakarta)] text-xl font-bold tracking-tight text-kd-text sm:text-2xl">
          {title}
        </h2>
      ) : null}
      {description ? (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-kd-text-muted">{description}</p>
      ) : null}
      {ctaLabel ? (
        <Link
          href={href}
          className="mt-4 inline-flex h-11 items-center gap-2 rounded-[8px] bg-kd-primary px-5 text-sm font-semibold text-kd-primary-fg transition hover:bg-kd-primary-hover"
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      ) : null}
    </section>
  );
}
