"use client";

import Link from "next/link";

import { ArrowRight, GraduationCap } from "lucide-react";

import { TeacherCard } from "@/components/home/teacher-card";
import { useI18n } from "@/hooks/use-i18n";
import type { FeaturedTeacher } from "@/types/featured-teacher";

export function TeachersDirectory({ teachers }: { teachers: FeaturedTeacher[] }) {
  const { t } = useI18n();

  return (
    <main className="public-container flex-1 py-5 sm:py-7">
      <header className="mb-6 flex flex-col gap-4 rounded-[16px] border border-kd-border bg-kd-surface p-5 sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="max-w-2xl space-y-1.5">
          <span className="block text-xs font-bold tracking-widest text-kd-primary uppercase">
            {t("teacherDirectory.label")}
          </span>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-kd-text sm:text-[34px]">
            {t("teacherDirectory.title")}
          </h1>
          <p className="text-[15px] leading-relaxed text-kd-text-muted sm:text-base">
            {t("teacherDirectory.description")}
          </p>
        </div>
        <Link
          href="/teacher/register"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-kd-primary px-5 text-sm font-semibold text-kd-primary-fg transition hover:bg-kd-primary-hover"
        >
          {t("teacherDirectory.join")}
          <ArrowRight className="size-4 shrink-0" aria-hidden />
        </Link>
      </header>

      {teachers.length > 0 ? (
        <section aria-label={t("teacherDirectory.profiles")} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5 min-[1440px]:grid-cols-4">
          {teachers.map((teacher) => (
            <TeacherCard key={teacher.slug} teacher={teacher} />
          ))}
        </section>
      ) : (
        <div className="rounded-2xl border border-dashed border-kd-border bg-kd-surface p-8 text-center">
          <GraduationCap className="mx-auto size-7 text-kd-primary" aria-hidden />
          <h2 className="mt-3 font-heading text-lg font-bold text-kd-text">{t("teacherDirectory.emptyTitle")}</h2>
          <p className="mt-1 text-sm text-kd-text-muted">{t("teacherDirectory.emptyDescription")}</p>
        </div>
      )}
    </main>
  );
}
