"use client";

import { useState } from "react";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Code2,
  Cpu,
  GraduationCap,
  Heart,
  Layers,
  Users,
} from "lucide-react";

import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import type { Locale } from "@/lib/i18n";
import { plainFromHtml } from "@/lib/public-catalog";
import type { HomepageFeaturedCourse } from "@/lib/public-quizzes";
import { cn } from "@/lib/utils";
import { localize, mediaUrl, type LocalizedText } from "@/types/quiz";

const courseThumbnails: Partial<Record<string, string>> = {
  "6df67981-e4bb-588c-a226-da327ce32a95": "aat-sri-lanka-financial-accounting",
  "fad9024c-5487-524b-8a23-0e7cc8235a42": "aat-sri-lanka-management-accounting",
  "65c8675f-430f-5200-a86e-72d069f8d080": "cima-ba2-management-accounting",
  "ab8034fb-f949-545c-8615-1caed5d70c97": "cima-ba3-financial-accounting",
  "568b4874-3442-5fcf-bb7c-963650cf3270": "jlpt-n5-complete-guide",
  "dc3e48a5-2b13-597f-8850-9025900f88c0": "jlpt-n5-grammar-listening",
  "b7f07837-26fa-59db-a2f9-431e19f153ce": "jlpt-n5-kana-vocabulary",
  "6139db4b-2158-553d-a548-1b5a938197b6": "topik-i-korean-foundations",
  "83830305-02d5-5ac5-a4b7-92e6023acdcd": "topik-i-mini-mock-exam",
  "1db37b9d-7583-5a76-96c7-c2d7c4fa0827": "topik-i-reading-listening",
};

function formatStartDate(iso: string | null | undefined, locale: Locale): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(`${locale}-LK`, {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Colombo",
  });
}

function getSubjectArtworkPalette(title: string, subject?: string | null) {
  const text = `${title} ${subject || ""}`.toLowerCase();
  if (text.includes("python") || text.includes("ai")) {
    return {
      bgClass: "from-[#16364F] via-[#1B4B6B] to-[#0E2638]",
      accentHex: "#FFD43B",
      tag: null,
      icon: Cpu,
    };
  }
  if (text.includes("web") || text.includes("react") || text.includes("full-stack") || text.includes("javascript")) {
    return {
      bgClass: "from-[#143546] via-[#175676] to-[#0E2532]",
      accentHex: "#61DAFB",
      tag: "courseUi.fullStack",
      icon: Code2,
    };
  }
  return {
    bgClass: "from-[#183342] via-[#1C4D63] to-[#112530]",
    accentHex: "#63C5E7",
    tag: "courseUi.structuredCourse",
    icon: GraduationCap,
  };
}

function resolveAvatarUrl(raw?: string | null): string | null {
  if (!raw) return null;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("/uploads/")) return mediaUrl(raw, APP_CONFIG.apiUrl);
  return raw;
}

export interface CourseMarketplaceCardProps {
  course: HomepageFeaturedCourse;
  isEnrolledActive?: boolean;
  isWishlisted?: boolean;
  onToggleWishlist?: (courseId: string) => void;
  priorityThumbnail?: boolean;
}

/**
 * Kadaima Course Card — implements Sections 2, 3, 4, 5, 6, 7 & 13 of the UI/UX Guidelines.
 * Order:
 * 1. 16:9 Thumbnail + Learning Type badge + Wishlist toggle
 * 2. Level / Category · Modules (and Lessons)
 * 3. Course Title (2-line clamp)
 * 4. Short Description (2-3 line clamp)
 * 5. Teacher name & profile avatar
 * 6. Starting date, class schedule, and dynamic enrolled student count
 * 7. Course price & payment frequency
 * 8. Bottom-aligned View Details + Enroll Now / Continue Learning / Enrollment Closed buttons (44-48px height, 8px radius)
 */
export function CourseMarketplaceCard({
  course,
  isEnrolledActive = false,
  isWishlisted = false,
  onToggleWishlist,
}: CourseMarketplaceCardProps) {
  const { locale, t } = useI18n();
  const [failedThumbnail, setFailedThumbnail] = useState<string | null>(null);
  const thumbnail = courseThumbnails[course.id];
  const showThumbnail = thumbnail && thumbnail !== failedThumbnail;

  const title = localize(course.title as LocalizedText, locale) || t("courseUi.course");
  const rawDesc = plainFromHtml(
    course.description ? localize(course.description as LocalizedText, locale) : "",
  );
  const description = rawDesc.length > 155 ? `${rawDesc.slice(0, 152).trimEnd()}…` : rawDesc;

  const targetClass = course.targetClass ?? null;
  const classId = targetClass?.id ?? null;
  const detailsHref = classId ? `/classes/${classId}` : `/courses?course=${encodeURIComponent(course.id)}`;
  const enrollHref = classId ? `/classes/${classId}?enroll=1` : detailsHref;

  const learningType = targetClass?.learningType ?? course.learningType ?? (classId ? "LIVE" : "RECORDED");
  const learningBadgeLabel =
    learningType === "LIVE"
      ? t("courseUi.live")
      : learningType === "HYBRID"
        ? t("courseUi.hybridClass")
        : t("courseUi.recordedCourse");

  const levelOrCategory =
    targetClass?.grade?.trim() || targetClass?.subject?.trim() || course.category?.trim() || null;

  const teacherName = targetClass?.teacherName || course.teacherName || t("courseUi.instructor");
  const teacherSlug = targetClass?.teacherSlug || course.teacherSlug || null;
  const teacherAvatar = resolveAvatarUrl(
    targetClass?.teacherAvatarUrl ?? course.teacherAvatarUrl,
  );

  const startDateLabel = formatStartDate(targetClass?.startDate ?? course.enrollmentDate, locale);
  const scheduleSummary = targetClass?.scheduleSummary ?? null;
  const studentsCount = targetClass?.studentsCount ?? course.studentsCount ?? 0;

  const isSeatFull =
    typeof targetClass?.capacity === "number" &&
    targetClass.capacity > 0 &&
    studentsCount >= targetClass.capacity &&
    !isEnrolledActive;

  const feePlan = targetClass?.feePlan ?? null;
  const hasPaidPlan = feePlan && feePlan.amountMinor > 0;
  const priceMain = hasPaidPlan
    ? `${feePlan.currency} ${(feePlan.amountMinor / 100).toLocaleString(`${locale}-LK`)}`
    : targetClass?.feeLabel
      ? targetClass.feeLabel.replace(/\s*\([^)]*\)\s*$/, "")
      : t("courseUi.free");
  const priceFrequency = hasPaidPlan
    ? feePlan.frequency === "ONE_TIME"
      ? t("courseUi.once")
      : t("courseUi.perMonth")
    : targetClass?.feeLabel?.toLowerCase().includes("one-time")
      ? t("courseUi.once")
      : targetClass?.feeLabel?.toLowerCase().includes("month")
        ? t("courseUi.perMonth")
        : null;

  const languages = (targetClass?.languages ?? course.languages ?? ["en"])
    .map((code) =>
      code === "en" || code === "si" || code === "ta" ? t(`courseUi.language.${code}`) : code.toUpperCase(),
    );

  const artwork = getSubjectArtworkPalette(localize(course.title, "en"), targetClass?.subject);
  const ArtworkIcon = artwork.icon;

  return (
    <article className="group flex h-full flex-col rounded-[16px] border border-kd-border bg-kd-surface p-4 text-kd-text shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-kd-primary/50 hover:shadow-md">
      {/* 1. 16:9 Course Thumbnail with Learning Type Badge & Wishlist */}
      <div className="relative aspect-video w-full overflow-hidden rounded-[12px] bg-slate-900">
        <Link
          href={detailsHref}
          aria-label={t("courseUi.detailsFor").replace("{title}", () => title)}
          className={cn(
            "relative flex size-full flex-col justify-between bg-gradient-to-br p-4 text-white transition-transform duration-300 group-hover:scale-[1.02]",
            artwork.bgClass,
          )}
        >
          {showThumbnail ? (
            <Image
              src={`/media/course-thumbnails/${thumbnail}.webp`}
              alt=""
              fill
              sizes="(min-width: 1280px) 353px, (min-width: 1024px) calc(33.33vw - 74px), (min-width: 768px) calc(50vw - 66px), (min-width: 640px) calc(100vw - 82px), calc(100vw - 66px)"
              className="object-cover"
              onError={() => setFailedThumbnail(thumbnail)}
            />
          ) : null}

          <div className="relative flex items-center justify-between gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase backdrop-blur-xs",
                learningType === "LIVE" || showThumbnail
                  ? "bg-black/55 text-white"
                  : "bg-white/15 text-slate-100",
              )}
            >
              {learningType === "LIVE" ? (
                <span className="size-2 rounded-full bg-[#FF6B6B]" aria-hidden />
              ) : null}
              <span>{learningBadgeLabel}</span>
            </span>
          </div>

          {!showThumbnail && (
            <div className="my-auto flex items-center gap-3 py-1">
              <div
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20"
                style={{ color: artwork.accentHex }}
              >
                <ArtworkIcon className="size-6" aria-hidden />
              </div>
              <div className="min-w-0">
                <span
                  className="block font-mono text-[10px] font-semibold tracking-wider uppercase"
                  style={{ color: artwork.accentHex }}
                >
                  {artwork.tag === null
                    ? "Python · AI"
                    : artwork.tag === "courseUi.structuredCourse" && targetClass?.subject
                      ? targetClass.subject
                      : t(artwork.tag)}
                </span>
                <span className="line-clamp-2 font-[family-name:var(--font-jakarta)] text-sm font-bold leading-snug text-white">
                  {title}
                </span>
              </div>
            </div>
          )}

          <div
            className={cn(
              "flex items-center justify-between text-[11px]",
              showThumbnail
                ? "relative -mx-4 -mb-4 bg-gradient-to-t from-black/70 to-transparent px-4 pb-4 pt-6 text-white"
                : "text-slate-200/90",
            )}
          >
            <span>{languages.join(" · ")}</span>
            {course.lessonsCount && course.lessonsCount > 0 ? (
              <span>{course.lessonsCount} {t(course.lessonsCount === 1 ? "courseUi.lesson" : "courseUi.lessons")}</span>
            ) : null}
          </div>
        </Link>

        {onToggleWishlist ? (
          <button
            type="button"
            onClick={() => onToggleWishlist(course.id)}
            aria-label={t(isWishlisted ? "courseUi.removeWishlist" : "courseUi.saveWishlist").replace("{title}", () => title)}
            aria-pressed={isWishlisted}
            className="absolute top-3 right-3 z-10 inline-flex size-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition hover:bg-black/65 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
          >
            <Heart
              className={cn(
                "size-4 transition-colors",
                isWishlisted ? "fill-[#FF6B6B] text-[#FF6B6B]" : "text-white",
              )}
            />
          </button>
        ) : null}
      </div>

      {/* Card Body */}
      <div className="mt-3.5 flex flex-1 flex-col">
        {/* 2. Difficulty / Category & Module Count */}
        <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium text-kd-text-muted">
          {levelOrCategory ? (
            <>
              <span className="truncate max-w-[180px] text-kd-primary font-semibold">
                {levelOrCategory}
              </span>
              <span aria-hidden>·</span>
            </>
          ) : null}
          <span className="inline-flex items-center gap-1">
            <Layers className="size-3.5 shrink-0" aria-hidden />
            <span>
              {course.modulesCount} {t(course.modulesCount === 1 ? "courseUi.module" : "courseUi.modules")}
            </span>
          </span>
        </div>

        {/* 3. Course Title */}
        <h3 className="mt-1.5 line-clamp-2 font-[family-name:var(--font-jakarta)] text-[18px] font-bold leading-snug text-kd-text sm:text-[19px]">
          <Link href={detailsHref} className="transition-colors hover:text-kd-primary">
            {title}
          </Link>
        </h3>

        {/* 4. Short Description */}
        {description ? (
          <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-kd-text-muted">
            {description}
          </p>
        ) : null}

        {/* 5. Teacher Name & Profile Image */}
        <div className="mt-3 flex items-center gap-2.5">
          <div className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-kd-border bg-kd-surface-alt text-xs font-bold text-kd-primary">
            {teacherAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={teacherAvatar}
                alt={teacherName}
                loading="lazy"
                className="size-full object-cover"
              />
            ) : (
              teacherName.charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0 text-[14px] text-kd-text-muted">
            <span>{t("courseUi.teacher")}: </span>
            {teacherSlug ? (
              <Link
                href={`/t/${teacherSlug}`}
                className="font-medium text-kd-text hover:text-kd-primary hover:underline"
              >
                {teacherName}
              </Link>
            ) : (
              <span className="font-medium text-kd-text">{teacherName}</span>
            )}
          </div>
        </div>

        {/* 6. Starting Date, Schedule & Enrolled Student Count */}
        <div className="mt-3 space-y-1.5 border-t border-kd-border pt-3 text-[13px] text-kd-text-muted">
          {startDateLabel ? (
            <div className="flex items-center gap-2">
              <CalendarDays className="size-3.5 shrink-0 text-kd-primary" aria-hidden />
              <span>{t("courseUi.starts").replace("{date}", startDateLabel)}</span>
            </div>
          ) : null}

          {scheduleSummary ? (
            <div className="flex items-center gap-2">
              <Clock3 className="size-3.5 shrink-0 text-kd-primary" aria-hidden />
              <span className="truncate">{scheduleSummary}</span>
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <Users className="size-3.5 shrink-0 text-kd-primary" aria-hidden />
            <span>
              {t(studentsCount === 1 ? "courseUi.enrolledOne" : "courseUi.enrolled")
                .replace("{count}", studentsCount.toLocaleString(`${locale}-LK`))}
            </span>
          </div>
        </div>

        {/* 7 & 8. Course Price + Bottom-Aligned Buttons */}
        <div className="mt-auto space-y-3 border-t border-kd-border pt-3">
          <div className="flex items-baseline gap-1.5">
            <span className="font-[family-name:var(--font-jakarta)] text-[21px] font-bold tracking-tight text-kd-success">
              {priceMain}
            </span>
            {priceFrequency ? (
              <span className="text-[13px] font-medium text-kd-text-muted">
                {priceFrequency}
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              href={detailsHref}
              className="inline-flex h-11 items-center justify-center rounded-[8px] border border-kd-primary bg-transparent px-3 text-[14px] font-semibold text-kd-primary transition-colors hover:bg-kd-surface-alt focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-kd-primary/40"
            >
              {t("courseUi.details")}
            </Link>

            {isEnrolledActive ? (
              <Link
                href={detailsHref}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[8px] bg-kd-primary px-3 text-[14px] font-semibold text-kd-primary-fg transition-colors hover:bg-kd-primary-hover focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-kd-primary/40"
              >
                <span>{t("courseUi.continue")}</span>
              </Link>
            ) : isSeatFull ? (
              <button
                type="button"
                disabled
                className="inline-flex h-11 cursor-not-allowed items-center justify-center rounded-[8px] bg-kd-surface-alt px-3 text-[14px] font-semibold text-kd-text-muted opacity-70"
              >
                {t("courseUi.closed")}
              </button>
            ) : (
              <Link
                href={enrollHref}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[8px] bg-kd-primary px-3 text-[14px] font-semibold text-kd-primary-fg transition-colors hover:bg-kd-primary-hover focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-kd-primary/40"
              >
                <span>{t("courseUi.enroll")}</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function CourseMarketplaceCardSkeleton() {
  return (
    <div
      aria-hidden
      className="flex h-full flex-col rounded-[16px] border border-kd-border bg-kd-surface p-4"
    >
      <div className="aspect-video w-full animate-pulse rounded-[12px] bg-kd-surface-alt" />
      <div className="mt-3.5 h-4 w-1/2 animate-pulse rounded bg-kd-surface-alt" />
      <div className="mt-2 h-6 w-4/5 animate-pulse rounded bg-kd-surface-alt" />
      <div className="mt-2 h-10 w-full animate-pulse rounded bg-kd-surface-alt" />
      <div className="mt-3 flex items-center gap-2">
        <div className="size-7 animate-pulse rounded-full bg-kd-surface-alt" />
        <div className="h-4 w-32 animate-pulse rounded bg-kd-surface-alt" />
      </div>
      <div className="mt-3 space-y-2 border-t border-kd-border pt-3">
        <div className="h-3.5 w-3/4 animate-pulse rounded bg-kd-surface-alt" />
        <div className="h-3.5 w-2/3 animate-pulse rounded bg-kd-surface-alt" />
      </div>
      <div className="mt-auto space-y-3 border-t border-kd-border pt-3">
        <div className="h-6 w-28 animate-pulse rounded bg-kd-surface-alt" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-11 animate-pulse rounded-[8px] bg-kd-surface-alt" />
          <div className="h-11 animate-pulse rounded-[8px] bg-kd-surface-alt" />
        </div>
      </div>
    </div>
  );
}
