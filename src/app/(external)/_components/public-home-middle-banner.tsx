"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import type { HomepageLocalized } from "@/lib/public-quizzes";
import { mediaUrl } from "@/types/quiz";

function pickLocalized(value: HomepageLocalized | null | undefined, locale: string): string {
  if (!value) return "";
  const loc = locale === "si" || locale === "ta" ? locale : "en";
  return (value[loc] || value.en || value.si || value.ta || "").trim();
}

function resolveBannerImage(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/uploads/")) return mediaUrl(path, APP_CONFIG.apiUrl);
  return path;
}

export function PublicHomeMiddleBanner({
  banner,
}: {
  banner: {
    enabled: boolean;
    imageUrl?: string | null;
    badge: HomepageLocalized;
    title: HomepageLocalized;
    description: HomepageLocalized;
    ctaLabel: HomepageLocalized;
    ctaHref: string;
  };
}) {
  const { locale, t } = useI18n();
  if (!banner.enabled) return null;

  const image = resolveBannerImage(banner.imageUrl);
  const badge = pickLocalized(banner.badge, locale);
  const title = pickLocalized(banner.title, locale);
  const description = pickLocalized(banner.description, locale);
  const ctaLabel = pickLocalized(banner.ctaLabel, locale);
  const href = banner.ctaHref?.trim() || "/courses";

  if (!image && !title && !description) return null;

  return (
    <section
      aria-label={title || t("publicHomeUi.announcement")}
      className="overflow-hidden rounded-[16px] border border-kd-border bg-kd-surface-alt text-kd-text"
    >
      {image && !title && !description ? (
        <Link href={href} className="block w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={badge || t("publicHomeUi.announcement")}
            loading="lazy"
            className="h-auto max-h-[240px] w-full object-cover"
          />
        </Link>
      ) : (
        <div className="grid items-center gap-6 p-5 sm:p-7 md:grid-cols-12">
          <div className={image ? "space-y-2.5 md:col-span-7" : "space-y-2.5 md:col-span-12"}>
            {badge ? (
              <span className="inline-flex rounded-md border border-kd-border bg-kd-surface px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-kd-primary uppercase">
                {badge}
              </span>
            ) : null}
            {title ? (
              <h2 className="font-[family-name:var(--font-jakarta)] text-xl font-bold tracking-tight text-kd-text sm:text-2xl">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="max-w-2xl text-sm leading-relaxed text-kd-text-muted">{description}</p>
            ) : null}
            {ctaLabel ? (
              <Link
                href={href}
                className="mt-1 inline-flex h-11 items-center gap-2 rounded-[8px] bg-kd-primary px-5 text-sm font-semibold text-kd-primary-fg transition hover:bg-kd-primary-hover"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : null}
          </div>
          {image ? (
            <div className="flex justify-center md:col-span-5 md:justify-end">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                alt={title || t("publicHomeUi.banner")}
                loading="lazy"
                className="max-h-44 w-auto rounded-[12px] object-contain"
              />
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
