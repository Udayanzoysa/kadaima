"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, Clock3, GraduationCap, Users } from "lucide-react";

import { useI18n } from "@/hooks/use-i18n";
import { plainFromHtml } from "@/lib/public-catalog";
import type { HomepageFeaturedCourse } from "@/lib/public-quizzes";
import { localize, type LocalizedText } from "@/types/quiz";

function formatEnrollmentDate(iso?: string | null): string {
  if (!iso) return "Open for enrollment";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Open for enrollment";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function PublicHomeCourses({ courses }: { courses: HomepageFeaturedCourse[] }) {
  const { locale } = useI18n();

  if (!courses || courses.length === 0) {
    return null;
  }

  return (
    <section id="featured-courses" aria-labelledby="featured-courses-heading" className="mb-8 scroll-mt-20">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-bold text-xs tracking-wider text-[#1769D2] uppercase">Structured Learning</span>
          <h2
            id="featured-courses-heading"
            className="font-[family-name:var(--font-outfit)] font-extrabold text-2xl tracking-tight text-[#12243E] sm:text-3xl"
          >
            Latest Courses
          </h2>
          <p className="mt-1 text-sm text-[#5A6D88]">
            Choose a course below to open its live class batch, syllabus modules, and enrollment details.
          </p>
        </div>
        <Link
          href="/classes"
          className="inline-flex items-center gap-1.5 font-semibold text-sm text-[#1769D2] hover:underline"
        >
          <span>Browse All Classes</span>
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => {
          const title = localize(course.title as LocalizedText, locale) || "Course";
          const description = plainFromHtml(
            course.description ? localize(course.description as LocalizedText, locale) : "",
          );
          const targetHref = course.targetClass?.id
            ? `/classes/${course.targetClass.id}`
            : `/quiz/course/${course.id}`;
          const enrollmentLabel = formatEnrollmentDate(course.enrollmentDate);
          const classTitle = course.targetClass?.title
            ? localize(course.targetClass.title as LocalizedText, locale)
            : null;

          return (
            <Link
              key={course.id}
              href={targetHref}
              className="group flex flex-col justify-between rounded-2xl border border-[#DFE7F1] bg-white p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#1769D2]/40 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 font-semibold text-xs text-[#1769D2]">
                    <GraduationCap className="size-3.5" />
                    <span>{course.modulesCount} Modules</span>
                  </span>
                  {course.targetClass?.feeLabel ? (
                    <span className="font-bold text-xs text-emerald-700">{course.targetClass.feeLabel}</span>
                  ) : null}
                </div>

                <h3 className="mt-3.5 line-clamp-2 font-[family-name:var(--font-outfit)] font-bold text-lg text-[#12243E] leading-snug transition-colors group-hover:text-[#1769D2]">
                  {title}
                </h3>

                {description ? (
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#5A6D88] sm:text-sm">
                    {description}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-[#5A6D88]">
                    Structured course curriculum, live class sessions, and practice quizzes.
                  </p>
                )}

                {classTitle ? (
                  <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <BookOpen className="size-3.5 shrink-0 text-[#1769D2]" />
                    <span className="truncate font-medium">Class: {classTitle}</span>
                  </div>
                ) : null}
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Users className="size-3.5 text-[#1769D2]" />
                    <span>{course.studentsCount.toLocaleString()} Students</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CalendarDays className="size-3.5 text-[#1769D2]" />
                    <span>{enrollmentLabel}</span>
                  </span>
                </div>

                {course.targetClass?.scheduleSummary ? (
                  <div className="flex items-center gap-1.5 truncate text-[11px] text-slate-500">
                    <Clock3 className="size-3 shrink-0" />
                    <span className="truncate">{course.targetClass.scheduleSummary}</span>
                  </div>
                ) : null}

                <div className="flex items-center justify-between pt-1 font-semibold text-xs text-[#1769D2]">
                  <span>
                    {course.targetClass?.id ? "View Class & Course Details" : "Explore Course Quizzes"}
                  </span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
