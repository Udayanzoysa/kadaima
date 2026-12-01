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
  const { locale } = useI18n();
  if (!banner.enabled) return null;

  const image = resolveBannerImage(banner.imageUrl);
  const badge = pickLocalized(banner.badge, locale);
  const title = pickLocalized(banner.title, locale);
  const description = pickLocalized(banner.description, locale);
  const ctaLabel = pickLocalized(banner.ctaLabel, locale);
  const href = banner.ctaHref?.trim() || "/classes";

  if (!image && !title && !description) return null;

  return (
    <section
      aria-label={title || "Featured announcement"}
      className="mb-6 overflow-hidden rounded-3xl border border-[#D8E6F8] bg-gradient-to-r from-[#12243E] via-[#153562] to-[#1769D2] text-white shadow-sm sm:mb-8"
    >
      {image && !title && !description ? (
        <Link href={href} className="block w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={badge || "Kadaima Announcement"}
            loading="lazy"
            className="h-auto max-h-[260px] w-full object-cover"
          />
        </Link>
      ) : (
        <div className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-12">
          <div className={image ? "space-y-3 md:col-span-7" : "space-y-3 md:col-span-12"}>
            {badge ? (
              <span className="inline-flex rounded-full bg-white/15 px-3 py-1 font-semibold text-[11px] tracking-wide text-sky-100 ring-1 ring-white/20">
                {badge}
              </span>
            ) : null}
            {title ? (
              <h2 className="font-[family-name:var(--font-outfit)] font-bold text-xl tracking-tight sm:text-2xl">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="max-w-2xl text-sm leading-relaxed text-blue-100/90">{description}</p>
            ) : null}
            {ctaLabel ? (
              <Link
                href={href}
                className="mt-1 inline-flex h-10 items-center gap-2 rounded-xl bg-white px-5 font-semibold text-sm text-[#12243E] shadow-xs transition hover:bg-blue-50"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="size-4 text-[#1769D2]" />
              </Link>
            ) : null}
          </div>
          {image ? (
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/10 md:col-span-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                alt={title || "Kadaima Highlight"}
                loading="lazy"
                className="h-44 w-full object-cover sm:h-52"
              />
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
