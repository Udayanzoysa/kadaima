"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, RotateCcw, Search } from "lucide-react";

import { CourseMarketplaceCard } from "@/components/courses/course-marketplace-card";
import { useCourseMarketplaceState } from "@/components/courses/use-course-enrollment-state";
import { useI18n } from "@/hooks/use-i18n";
import { plainFromHtml } from "@/lib/public-catalog";
import type { HomepageFeaturedCourse } from "@/lib/public-quizzes";
import { localize, type LocalizedText } from "@/types/quiz";

/**
 * Latest Courses Section — implements Sections 1, 2, 8, 11 & 13 of the Kadaima UI/UX Guidelines.
 */
export function PublicHomeCourses({ courses }: { courses: HomepageFeaturedCourse[] }) {
  const { locale } = useI18n();
  const { activeClassIds, wishlistIds, toggleWishlist } = useCourseMarketplaceState();

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedType, setSelectedType] = useState("ALL");
  const [selectedPricing, setSelectedPricing] = useState("ALL");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const c of courses) {
      const cat = c.targetClass?.subject?.trim() || c.category?.trim();
      if (cat) set.add(cat);
    }
    return [...set].sort();
  }, [courses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((course) => {
      const title = localize(course.title as LocalizedText, locale).toLowerCase();
      const desc = plainFromHtml(
        course.description ? localize(course.description as LocalizedText, locale) : "",
      ).toLowerCase();
      const teacher = (course.targetClass?.teacherName || course.teacherName || "").toLowerCase();
      const category = course.targetClass?.subject?.trim() || course.category?.trim() || "";
      const lType =
        course.targetClass?.learningType ??
        course.learningType ??
        (course.targetClass ? "LIVE" : "RECORDED");
      const plan = course.targetClass?.feePlan;
      const pricingType =
        !plan || plan.amountMinor <= 0
          ? "FREE"
          : plan.frequency === "ONE_TIME"
            ? "ONE_TIME"
            : "MONTHLY";

      if (q && !title.includes(q) && !desc.includes(q) && !teacher.includes(q) && !category.toLowerCase().includes(q)) {
        return false;
      }
      if (selectedCategory !== "ALL" && category !== selectedCategory) {
        return false;
      }
      if (selectedType !== "ALL" && lType !== selectedType) {
        return false;
      }
      if (selectedPricing !== "ALL" && pricingType !== selectedPricing) {
        return false;
      }
      return true;
    });
  }, [courses, locale, query, selectedCategory, selectedType, selectedPricing]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    selectedCategory !== "ALL" ||
    selectedType !== "ALL" ||
    selectedPricing !== "ALL";

  const resetFilters = () => {
    setQuery("");
    setSelectedCategory("ALL");
    setSelectedType("ALL");
    setSelectedPricing("ALL");
  };

  return (
    <section id="featured-courses" aria-labelledby="featured-courses-heading" className="scroll-mt-20 space-y-5">
      {/* 1. Section Header (Section 1 exact spec) */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <span className="block text-xs font-bold tracking-widest text-kd-primary uppercase">
            STRUCTURED LEARNING
          </span>
          <h2
            id="featured-courses-heading"
            className="font-[family-name:var(--font-jakarta)] text-[28px] font-bold leading-tight tracking-tight text-kd-text sm:text-[34px]"
          >
            Latest Courses
          </h2>
          <p className="text-[16px] leading-relaxed text-kd-text-muted">
            Discover expert-led courses, explore learning modules, and enroll in live classes.
          </p>
        </div>

        <Link
          href="/courses"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-[8px] border border-kd-primary bg-transparent px-4 text-[14px] font-semibold text-kd-primary transition-colors hover:bg-kd-surface-alt sm:self-auto"
        >
          <span>Browse All Courses</span>
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      {/* Compact Course Search & Filter Bar (Section 13) */}
      {courses.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-[12px] border border-kd-border bg-kd-surface p-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-kd-text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by course, subject, or teacher..."
              aria-label="Search courses"
              className="h-10 w-full rounded-[8px] border border-kd-border bg-kd-bg pr-3 pl-9 text-sm text-kd-text placeholder:text-kd-text-muted focus:border-kd-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.length > 0 ? (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filter by category"
                className="h-10 rounded-[8px] border border-kd-border bg-kd-bg px-3 text-sm text-kd-text focus:border-kd-primary focus:outline-none"
              >
                <option value="ALL">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            ) : null}

            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              aria-label="Filter by learning type"
              className="h-10 rounded-[8px] border border-kd-border bg-kd-bg px-3 text-sm text-kd-text focus:border-kd-primary focus:outline-none"
            >
              <option value="ALL">All Formats</option>
              <option value="LIVE">Live Class</option>
              <option value="HYBRID">Hybrid</option>
              <option value="RECORDED">Recorded</option>
            </select>

            <select
              value={selectedPricing}
              onChange={(e) => setSelectedPricing(e.target.value)}
              aria-label="Filter by payment type"
              className="h-10 rounded-[8px] border border-kd-border bg-kd-bg px-3 text-sm text-kd-text focus:border-kd-primary focus:outline-none"
            >
              <option value="ALL">All Pricing</option>
              <option value="MONTHLY">Monthly</option>
              <option value="ONE_TIME">One-Time</option>
              <option value="FREE">Free</option>
            </select>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 items-center gap-1.5 rounded-[8px] border border-kd-border bg-kd-surface-alt px-3 text-xs font-semibold text-kd-text transition hover:border-kd-primary cursor-pointer"
              >
                <RotateCcw className="size-3.5" aria-hidden />
                <span>Reset</span>
              </button>
            ) : null}
          </div>

          <div className="text-xs font-medium text-kd-text-muted sm:ml-auto">
            Showing {filtered.length} of {courses.length}{" "}
            {courses.length === 1 ? "course" : "courses"}
          </div>
        </div>
      ) : null}

      {/* Responsive 1 / 2 / 3 / 4 Column Grid (Section 8) */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] border border-dashed border-kd-border bg-kd-surface px-6 py-12 text-center">
          <BookOpen className="size-8 text-kd-text-muted" aria-hidden />
          <div className="space-y-1">
            <h3 className="font-[family-name:var(--font-jakarta)] text-base font-bold text-kd-text">
              {courses.length === 0 ? "No published courses yet" : "No matching courses found"}
            </h3>
            <p className="text-sm text-kd-text-muted">
              {courses.length === 0
                ? "New teacher-led courses will appear here as soon as they are published."
                : "Try clearing one or more filters to view all available courses."}
            </p>
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-10 items-center gap-1.5 rounded-[8px] bg-kd-primary px-4 text-sm font-semibold text-kd-primary-fg hover:bg-kd-primary-hover cursor-pointer"
            >
              Reset Filters
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5 min-[1440px]:grid-cols-4">
          {filtered.map((course) => {
            const classId = course.targetClass?.id;
            const isEnrolledActive = Boolean(classId && activeClassIds.has(classId));
            return (
              <CourseMarketplaceCard
                key={course.id}
                course={course}
                isEnrolledActive={isEnrolledActive}
                isWishlisted={wishlistIds.has(course.id)}
                onToggleWishlist={toggleWishlist}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
