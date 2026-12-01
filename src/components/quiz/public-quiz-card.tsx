"use client";

import { useState } from "react";

import Image from "next/image";
import Link from "next/link";

import { BarChart2, BookOpen, Clock, HelpCircle, Lock, Play } from "lucide-react";

import { useI18n } from "@/hooks/use-i18n";
import { LOCALES, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { normalizeQuizLanguages, type SupportedLocale } from "@/types/quiz";

function localeLabel(code: SupportedLocale): string {
  return LOCALES.find((l) => l.code === code)?.label ?? code.toUpperCase();
}

/**
 * Modern 4-Column Public Quiz Card — exactly matches Image 3 design.
 * Features 16:9 thumbnail banner, duration badge overlay (top-right),
 * 2-line title and description, questions/score indicators, and full-width Start Quiz CTA.
 */
export function PublicQuizCard({
  title,
  description,
  durationMinutes,
  questionCount,
  viewCount = 0,
  coverImageUrl,
  coverSizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
  prioritizeCover = false,
  locked = false,
  languages,
  language,
  marketplace = false,
  className,
  href,
  onPrimary,
  primaryLabel,
}: {
  title: string;
  description: string;
  durationMinutes: number;
  questionCount: number;
  viewCount?: number;
  coverImageUrl?: string | null;
  coverSizes?: string;
  prioritizeCover?: boolean;
  locked?: boolean;
  languages?: Array<SupportedLocale | string> | null;
  language?: SupportedLocale | string | null;
  marketplace?: boolean;
  className?: string;
  href?: string;
  onPrimary: () => void;
  isNew?: boolean;
  iconIndex?: number;
  primaryLabel?: string;
}) {
  const { t } = useI18n();
  const [imgError, setImgError] = useState(false);
  const availableLanguages = normalizeQuizLanguages(languages, language);
  const actionClass = cn(
    "inline-flex w-full items-center justify-center gap-1.5 px-4 text-xs font-semibold transition active:scale-[0.98] focus-visible:outline-hidden focus-visible:ring-2",
    marketplace
      ? "h-11 rounded-lg bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:ring-kd-primary/50"
      : "h-9 rounded-xl bg-[#1769D2] text-white shadow-xs hover:bg-[#1152AA] focus-visible:ring-[#1769D2]/50",
  );

  return (
    <div
      className={cn(
        "group relative flex flex-col justify-between overflow-hidden rounded-2xl border shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md",
        marketplace
          ? "border-kd-border bg-kd-surface hover:border-kd-primary/40"
          : "border-[#DFE7F1] bg-white hover:border-[#1769D2]/40",
        locked && (marketplace ? "border-kd-primary/30" : "border-[#1769D2]/30 bg-[#F9FBFE]"),
        className,
      )}
    >
      {/* Top Media Banner (16:9) with Duration Overlay */}
      <div
        className={cn(
          "relative aspect-video w-full overflow-hidden",
          marketplace ? "bg-kd-surface-alt" : "bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200",
        )}
      >
        {coverImageUrl && !imgError ? (
          <Image
            src={coverImageUrl}
            alt={title}
            fill
            sizes={coverSizes}
            loading={prioritizeCover ? "eager" : "lazy"}
            fetchPriority={prioritizeCover ? "high" : undefined}
            className="object-cover transition duration-300 group-hover:scale-105"
            onError={() => setImgError(true)}
          />
        ) : (
          <div
            className={cn(
              "flex size-full items-center justify-center",
              marketplace ? "text-kd-primary" : "bg-gradient-to-br from-[#EBF3FE] to-[#D5E4F7] text-[#1769D2]",
            )}
          >
            <BookOpen className="size-10 stroke-[1.5] opacity-75" />
          </div>
        )}

        {/* Duration badge: Top-Right (as in Image 3) */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs backdrop-blur-xs">
          <Clock className="size-3 text-white/90" />
          <span>{durationMinutes}m</span>
        </div>

        {/* Lock indicator: Top-Left (if premium/locked) */}
        {locked ? (
          <div
            className={cn(
              "absolute top-2.5 left-2.5 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-xs",
              marketplace ? "bg-kd-primary text-kd-primary-fg" : "bg-[#1769D2] text-white",
            )}
          >
            <Lock className="size-3" />
            <span>PRO</span>
          </div>
        ) : null}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <h3
          className={cn(
            "font-bold leading-snug transition",
            marketplace
              ? "line-clamp-2 font-[family-name:var(--font-jakarta)] text-base text-kd-text group-hover:text-kd-primary"
              : "line-clamp-1 font-[family-name:var(--font-outfit)] text-sm text-[#12243E] group-hover:text-[#1769D2]",
          )}
        >
          {href ? (
            <Link href={href} prefetch={false} className="hover:underline focus-visible:outline-hidden focus-visible:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        <p
          className={cn(
            "mt-1 min-h-[2rem] line-clamp-2 text-xs leading-relaxed",
            marketplace ? "text-kd-text-muted" : "text-[#475569]",
          )}
        >
          {description}
        </p>

        {/* Language badges (if trilingual/bilingual) */}
        {availableLanguages.length > 1 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {availableLanguages.map((code) => (
              <span
                key={code}
                className={cn(
                  "inline-flex rounded-sm px-1.5 py-0.5 text-[9px] font-medium",
                  marketplace ? "bg-kd-surface-alt text-kd-text-muted" : "bg-slate-100 text-slate-600",
                )}
              >
                {localeLabel(code as Locale)}
              </span>
            ))}
          </div>
        ) : null}

        {/* Metadata info: Questions Count & Score */}
        <div
          className={cn(
            "mt-3 flex items-center justify-between border-t pt-2.5 text-xs",
            marketplace ? "border-kd-border text-kd-text-muted" : "border-slate-100 text-[#607089]",
          )}
        >
          <div className="flex items-center gap-1 font-medium">
            <HelpCircle className={cn("size-3.5", !marketplace && "text-slate-400")} />
            <span>{questionCount} Questions</span>
          </div>
          <div
            className={cn("flex items-center gap-1 font-medium", marketplace ? "text-kd-success" : "text-emerald-600")}
          >
            <BarChart2 className="size-3.5" />
            <span>0%</span>
          </div>
        </div>

        {/* Action Button: Full-width Start CTA */}
        <div className={marketplace ? "mt-auto pt-4" : "mt-3 pt-1"}>
          {(() => {
            const fallbackLabel = t("public.start");
            const ctaLabel =
              primaryLabel && primaryLabel.length > 0
                ? primaryLabel
                : fallbackLabel.length > 0 && fallbackLabel !== "public.start"
                  ? fallbackLabel
                  : "Start";
            return href && !locked ? (
              <Link href={href} prefetch={false} className={actionClass}>
                <Play className="size-3 fill-current" />
                <span>{ctaLabel}</span>
              </Link>
            ) : (
              <button type="button" onClick={onPrimary} className={cn(actionClass, "cursor-pointer")}>
                <Play className="size-3 fill-current" />
                <span>{ctaLabel}</span>
              </button>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
