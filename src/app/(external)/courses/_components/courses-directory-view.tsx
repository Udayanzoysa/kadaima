"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Filter, Heart, RotateCcw, Search, X } from "lucide-react";

import { CourseMarketplaceCard } from "@/components/courses/course-marketplace-card";
import { useCourseMarketplaceState } from "@/components/courses/use-course-enrollment-state";
import { useI18n } from "@/hooks/use-i18n";
import { plainFromHtml } from "@/lib/public-catalog";
import type { HomepageFeaturedCourse } from "@/lib/public-quizzes";
import { cn } from "@/lib/utils";
import { localize, type LocalizedText } from "@/types/quiz";

export function CoursesDirectoryView({
  courses,
  initialQuery = "",
}: {
  courses: HomepageFeaturedCourse[];
  initialQuery?: string;
}) {
  const { locale, t } = useI18n();
  const { activeClassIds, wishlistIds, toggleWishlist } = useCourseMarketplaceState();

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("ALL");
  const [teacher, setTeacher] = useState("ALL");
  const [language, setLanguage] = useState("ALL");
  const [pricing, setPricing] = useState("ALL");
  const [learningType, setLearningType] = useState("ALL");
  const [savedOnly, setSavedOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const filterOptions = useMemo(() => {
    const categories = new Set<string>();
    const teachers = new Set<string>();
    const languages = new Set<string>();

    for (const c of courses) {
      const cat = c.targetClass?.subject?.trim() || c.category?.trim();
      if (cat) categories.add(cat);
      const tName = (c.targetClass?.teacherName || c.teacherName || "").trim();
      if (tName) teachers.add(tName);
      for (const lang of c.targetClass?.languages ?? c.languages ?? ["en"]) {
        languages.add(lang);
      }
    }

    return {
      categories: [...categories].sort(),
      teachers: [...teachers].sort(),
      languages: [...languages],
    };
  }, [courses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((course) => {
      if (savedOnly && !wishlistIds.has(course.id)) return false;

      const title = localize(course.title as LocalizedText, locale).toLowerCase();
      const desc = plainFromHtml(
        course.description ? localize(course.description as LocalizedText, locale) : "",
      ).toLowerCase();
      const tName = (course.targetClass?.teacherName || course.teacherName || "").trim();
      const cat = course.targetClass?.subject?.trim() || course.category?.trim() || "";
      const lType =
        course.targetClass?.learningType ??
        course.learningType ??
        (course.targetClass ? "LIVE" : "RECORDED");
      const langs = course.targetClass?.languages ?? course.languages ?? ["en"];
      const plan = course.targetClass?.feePlan;
      const priceType =
        !plan || plan.amountMinor <= 0
          ? "FREE"
          : plan.frequency === "ONE_TIME"
            ? "ONE_TIME"
            : "MONTHLY";

      if (
        q &&
        !title.includes(q) &&
        !desc.includes(q) &&
        !tName.toLowerCase().includes(q) &&
        !cat.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (category !== "ALL" && cat !== category) return false;
      if (teacher !== "ALL" && tName !== teacher) return false;
      if (language !== "ALL" && !langs.includes(language)) return false;
      if (pricing !== "ALL" && priceType !== pricing) return false;
      if (learningType !== "ALL" && lType !== learningType) return false;

      return true;
    });
  }, [
    courses,
    locale,
    query,
    category,
    teacher,
    language,
    pricing,
    learningType,
    savedOnly,
    wishlistIds,
  ]);

  const activeFilterCount =
    (category !== "ALL" ? 1 : 0) +
    (teacher !== "ALL" ? 1 : 0) +
    (language !== "ALL" ? 1 : 0) +
    (pricing !== "ALL" ? 1 : 0) +
    (learningType !== "ALL" ? 1 : 0) +
    (savedOnly ? 1 : 0);

  const hasAnyFilter = query.trim().length > 0 || activeFilterCount > 0;

  const resetAll = () => {
    setQuery("");
    setCategory("ALL");
    setTeacher("ALL");
    setLanguage("ALL");
    setPricing("ALL");
    setLearningType("ALL");
    setSavedOnly(false);
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Page Header */}
      <div className="space-y-2">
        <nav aria-label={t("courseUi.breadcrumb")} className="flex items-center gap-2 text-xs text-kd-text-muted">
          <Link href="/" className="hover:text-kd-primary hover:underline">
            {t("courseUi.home")}
          </Link>
          <span aria-hidden>/</span>
          <span className="font-medium text-kd-text">{t("courseUi.courses")}</span>
        </nav>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <span className="block text-xs font-bold tracking-widest text-kd-primary uppercase">
              {t("courseUi.structuredLearning")}
            </span>
            <h1 className="font-[family-name:var(--font-jakarta)] text-[28px] font-bold leading-tight tracking-tight text-kd-text sm:text-[36px]">
              {t("courseUi.allCourses")}
            </h1>
            <p className="text-[16px] text-kd-text-muted">
              {t("courseUi.directoryDescription")}
            </p>
          </div>
        </div>
      </div>

      {/* Compact Search & Filter Controls */}
      <div className="space-y-3 rounded-[16px] border border-kd-border bg-kd-surface p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-kd-text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("courseUi.directorySearch")}
              aria-label={t("courseUi.search")}
              className="h-11 w-full rounded-[8px] border border-kd-border bg-kd-bg pr-3 pl-9 text-sm text-kd-text placeholder:text-kd-text-muted focus:border-kd-primary focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-kd-border bg-kd-bg px-3.5 text-sm font-semibold text-kd-text md:hidden cursor-pointer"
          >
            <Filter className="size-4 text-kd-primary" />
            <span>{t("courseUi.filters")}{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
          </button>

          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((v) => !v)}
            className={cn(
              "inline-flex h-11 items-center gap-1.5 rounded-[8px] border px-3.5 text-sm font-semibold transition cursor-pointer",
              savedOnly
                ? "border-kd-primary bg-kd-primary text-kd-primary-fg"
                : "border-kd-border bg-kd-bg text-kd-text hover:border-kd-primary",
            )}
          >
            <Heart className={cn("size-4", savedOnly && "fill-current")} />
            <span>{t("courseUi.wishlist")}</span>
          </button>

          {hasAnyFilter ? (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex h-11 items-center gap-1.5 rounded-[8px] border border-kd-border bg-kd-surface-alt px-3.5 text-sm font-semibold text-kd-text hover:border-kd-primary cursor-pointer"
            >
              <RotateCcw className="size-4" />
              <span>{t("courseUi.reset")}</span>
            </button>
          ) : null}
        </div>

        <div
          className={cn(
            "grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid md:grid-cols-5",
            mobileFiltersOpen ? "grid" : "hidden md:grid",
          )}
        >
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label={t("courseUi.category")}
            className="h-10 rounded-[8px] border border-kd-border bg-kd-bg px-3 text-sm text-kd-text focus:border-kd-primary focus:outline-none"
          >
            <option value="ALL">{t("courseUi.allCategories")}</option>
            {filterOptions.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={teacher}
            onChange={(e) => setTeacher(e.target.value)}
            aria-label={t("courseUi.teacher")}
            className="h-10 rounded-[8px] border border-kd-border bg-kd-bg px-3 text-sm text-kd-text focus:border-kd-primary focus:outline-none"
          >
            <option value="ALL">{t("courseUi.allTeachers")}</option>
            {filterOptions.teachers.map((tName) => (
              <option key={tName} value={tName}>
                {tName}
              </option>
            ))}
          </select>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label={t("courseUi.language")}
            className="h-10 rounded-[8px] border border-kd-border bg-kd-bg px-3 text-sm text-kd-text focus:border-kd-primary focus:outline-none"
          >
            <option value="ALL">{t("courseUi.allLanguages")}</option>
            {filterOptions.languages.map((code) => (
              <option key={code} value={code}>
                {code === "en" || code === "si" || code === "ta"
                  ? t(`courseUi.language.${code}`)
                  : code.toUpperCase()}
              </option>
            ))}
          </select>

          <select
            value={learningType}
            onChange={(e) => setLearningType(e.target.value)}
            aria-label={t("courseUi.format")}
            className="h-10 rounded-[8px] border border-kd-border bg-kd-bg px-3 text-sm text-kd-text focus:border-kd-primary focus:outline-none"
          >
            <option value="ALL">{t("courseUi.allFormats")}</option>
            <option value="LIVE">{t("courseUi.live")}</option>
            <option value="HYBRID">{t("courseUi.hybrid")}</option>
            <option value="RECORDED">{t("courseUi.recorded")}</option>
          </select>

          <select
            value={pricing}
            onChange={(e) => setPricing(e.target.value)}
            aria-label={t("courseUi.paymentType")}
            className="h-10 rounded-[8px] border border-kd-border bg-kd-bg px-3 text-sm text-kd-text focus:border-kd-primary focus:outline-none"
          >
            <option value="ALL">{t("courseUi.allPricing")}</option>
            <option value="MONTHLY">{t("courseUi.monthlyFee")}</option>
            <option value="ONE_TIME">{t("courseUi.onceFee")}</option>
            <option value="FREE">{t("courseUi.free")}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-kd-border pt-2.5 text-xs text-kd-text-muted">
          <div className="flex flex-wrap items-center gap-1.5">
            <span>
              {t(courses.length === 1 ? "courseUi.courseCountOne" : "courseUi.courseCount")
                .replace("{shown}", String(filtered.length))
                .replace("{total}", String(courses.length))}
            </span>
            {category !== "ALL" ? (
              <button
                type="button"
                onClick={() => setCategory("ALL")}
                className="inline-flex items-center gap-1 rounded-md bg-kd-surface-alt px-2 py-0.5 text-kd-text hover:text-kd-primary cursor-pointer"
              >
                <span>{category}</span>
                <X className="size-3" />
              </button>
            ) : null}
            {teacher !== "ALL" ? (
              <button
                type="button"
                onClick={() => setTeacher("ALL")}
                className="inline-flex items-center gap-1 rounded-md bg-kd-surface-alt px-2 py-0.5 text-kd-text hover:text-kd-primary cursor-pointer"
              >
                <span>{teacher}</span>
                <X className="size-3" />
              </button>
            ) : null}
          </div>
          <span>{t("courseUi.sortedNewest")}</span>
        </div>
      </div>

      {/* Course Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] border border-dashed border-kd-border bg-kd-surface px-6 py-14 text-center">
          <BookOpen className="size-9 text-kd-text-muted" aria-hidden />
          <div className="space-y-1">
            <h2 className="font-[family-name:var(--font-jakarta)] text-lg font-bold text-kd-text">
              {t(courses.length ? "courseUi.noMatches" : "courseUi.noCourses")}
            </h2>
            <p className="max-w-md text-sm text-kd-text-muted">
              {t(courses.length ? "courseUi.adjustFilters" : "courseUi.comingCourses")}
            </p>
          </div>
          {hasAnyFilter ? (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex h-11 items-center gap-1.5 rounded-[8px] bg-kd-primary px-5 text-sm font-semibold text-kd-primary-fg hover:bg-kd-primary-hover cursor-pointer"
            >
              {t("courseUi.resetFilters")}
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
    </div>
  );
}
