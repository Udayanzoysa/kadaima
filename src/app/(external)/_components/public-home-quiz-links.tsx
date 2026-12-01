"use client";

import Link from "next/link";
import { ArrowRight, Car, FileCheck2 } from "lucide-react";

import { useI18n } from "@/hooks/use-i18n";
import type { HomepageSeoQuickLink } from "@/lib/public-quizzes";
import { localize, type LocalizedText } from "@/types/quiz";

/**
 * Lightweight, crawlable SEO link bar preserving direct internal PageRank flow
 * from / to Driving Licence Examination (Sri Lanka) and all public quiz portals.
 */
export function PublicHomeQuizLinks({ links }: { links: HomepageSeoQuickLink[] }) {
  const { locale } = useI18n();
  if (!links || links.length === 0) return null;

  return (
    <section
      aria-label="Practice Exam Portals and Quizzes"
      className="mb-8 rounded-2xl border border-[#DFE7F1] bg-white p-5 shadow-2xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <FileCheck2 className="size-4 text-[#1769D2]" />
          <h2 className="font-[family-name:var(--font-outfit)] font-bold text-base text-[#12243E] sm:text-lg">
            Popular Practice Quizzes &amp; Exam Portals
          </h2>
        </div>
        <Link href="/quiz" className="inline-flex items-center gap-1 font-semibold text-xs text-[#1769D2] hover:underline">
          <span>All Practice Quizzes</span>
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {links.map((item) => {
          const title = localize(item.title as LocalizedText, locale);
          const isDriving = item.kind === "driving";
          return (
            <Link
              key={item.id}
              href={`/quiz/course/${item.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 font-medium text-xs text-slate-700 transition hover:border-[#1769D2]/40 hover:bg-blue-50/70 hover:text-[#1769D2]"
            >
              {isDriving ? <Car className="size-3.5 text-[#1769D2]" /> : null}
              <span>{title}</span>
              <span className="text-[11px] text-slate-400">({item.publishedQuizCount})</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
