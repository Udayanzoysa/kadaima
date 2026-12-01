"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, GraduationCap, Play } from "lucide-react";

import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import type { HomepageLocalized } from "@/lib/public-quizzes";
import { mediaUrl } from "@/types/quiz";

function pickLocalized(value: HomepageLocalized | null | undefined, locale: string, fallback: string): string {
  if (!value) return fallback;
  const loc = locale === "si" || locale === "ta" ? locale : "en";
  return value[loc]?.trim() || fallback;
}

function resolveHeroImage(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/uploads/")) return mediaUrl(path, APP_CONFIG.apiUrl);
  return path;
}

/**
 * Compact Kadaima Marketplace Hero — muted neutral surface, restrained logo-derived accents,
 * zero decorative blur blobs, keeping Latest Courses near the first fold (Sections 6 & 13).
 */
export function PublicHomeHero({
  hero,
}: {
  hero?: {
    badge?: HomepageLocalized;
    title?: HomepageLocalized;
    description?: HomepageLocalized;
    showSecondaryCta?: boolean;
    imageUrl?: string | null;
  } | null;
} = {}) {
  const { locale, t } = useI18n();

  const badge = pickLocalized(hero?.badge, locale, t("publicHomeUi.heroBadge"));
  const title = pickLocalized(hero?.title, locale, t("publicHomeUi.heroTitle"));
  const description = pickLocalized(
    hero?.description,
    locale,
    t("publicHomeUi.heroDescription"),
  );
  const showSecondary = hero?.showSecondaryCta !== false;
  const customImage = resolveHeroImage(hero?.imageUrl);

  return (
    <section className="overflow-hidden rounded-[16px] border border-kd-border bg-kd-surface px-4 py-5 sm:px-7 sm:py-7 lg:px-10 lg:py-8">
      <div className="grid items-center gap-6 md:grid-cols-12 md:gap-8">
        <div className="space-y-3.5 md:col-span-7 lg:col-span-8">
          <div className="inline-flex items-center gap-1.5 rounded-md border border-kd-border bg-kd-surface-alt px-3 py-1 text-[11px] font-bold tracking-wider text-kd-primary uppercase">
            <GraduationCap className="size-3.5 shrink-0" aria-hidden />
            <span>{badge}</span>
          </div>

          <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold leading-[1.2] tracking-tight text-kd-text sm:text-3xl lg:text-[36px]">
            {title}
          </h1>

          <p className="max-w-2xl text-[15px] leading-relaxed text-kd-text-muted sm:text-[16px]">
            {description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/courses"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-kd-primary px-5 text-[15px] font-semibold text-kd-primary-fg transition-colors hover:bg-kd-primary-hover focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-kd-primary/40"
            >
              <span>{t("courseUi.browseCourses")}</span>
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            {showSecondary ? (
              <Link
                href="/quiz"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] border border-kd-primary bg-transparent px-5 text-[15px] font-semibold text-kd-primary transition-colors hover:bg-kd-surface-alt focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-kd-primary/40"
              >
                <Play className="size-4" aria-hidden />
                <span>{t("public.hero.browseQuizzes")}</span>
              </Link>
            ) : null}
          </div>
        </div>

        <div className="hidden items-end justify-end md:col-span-5 md:flex lg:col-span-4">
          <div className="relative flex w-full max-w-[260px] items-end justify-center overflow-hidden rounded-[12px] border border-kd-border bg-kd-surface-alt px-3 pt-3">
            {customImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={customImage}
                alt={title}
                width={360}
                height={240}
                fetchPriority="high"
                className="h-auto max-h-[210px] w-full rounded-t-[8px] object-cover"
              />
            ) : (
              <Image
                src="/media/hero/kadaima-student.webp"
                alt={t("publicHomeUi.heroImage")}
                width={454}
                height={504}
                priority
                fetchPriority="high"
                sizes="(max-width: 1024px) 220px, 260px"
                className="h-auto max-h-[210px] w-auto select-none object-contain object-bottom"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
