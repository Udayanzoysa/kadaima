import Link from "next/link";

import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { TeacherCard } from "@/components/home/teacher-card";
import { JsonLd } from "@/components/site/json-ld";
import { APP_CONFIG } from "@/config/app-config";
import { buildPageMetadata, jsonLdCollectionPage } from "@/lib/page-seo";
import { fetchFeaturedTeachers } from "@/lib/public-teachers";

const title = "Verified Teachers & Online Classes";
const description = `Discover experienced Sri Lankan teachers on ${APP_CONFIG.name} LMS for Mathematics, Science, English, Grade 5 Scholarship, G.C.E. O/L, and A/L classes and quizzes.`;

export const metadata: Metadata = buildPageMetadata({
  title,
  description,
  path: "/teachers",
  keywords: ["Sri Lanka online teachers", "O/L teachers Sri Lanka", "A/L tuition teachers", "Kadaima teachers"],
});

export default async function TeachersDirectoryPage() {
  const teachers = await fetchFeaturedTeachers();

  return (
    <>
      <JsonLd
        data={jsonLdCollectionPage({
          name: title,
          description,
          path: "/teachers",
          siteName: APP_CONFIG.name,
          breadcrumbs: [
            { name: "Home", path: "/" },
            { name: "Teachers", path: "/teachers" },
          ],
          items: teachers.map((teacher) => ({
            name: teacher.name,
            path: `/t/${teacher.slug}`,
          })),
        })}
      />
      <PublicQuizShell>
        <main className="public-container flex-1 py-5 sm:py-7">
          <header className="mb-6 flex flex-col gap-4 rounded-[16px] border border-kd-border bg-kd-surface p-5 sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="max-w-2xl space-y-1.5">
              <span className="block text-xs font-bold tracking-widest text-kd-primary uppercase">
                EDUCATOR DIRECTORY
              </span>
              <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight text-kd-text sm:text-[34px]">
                Verified Teachers on Kadaima LMS
              </h1>
              <p className="text-[15px] leading-relaxed text-kd-text-muted sm:text-[16px]">
                Explore educator profiles, published courses, live class schedules, and learning modules across Sri Lanka.
              </p>
            </div>
            <Link
              href="/teacher/register"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[8px] bg-kd-primary px-5 text-sm font-semibold text-kd-primary-fg transition hover:bg-kd-primary-hover"
            >
              <span>Join as a Teacher</span>
              <ArrowRight className="size-4" />
            </Link>
          </header>

          <section aria-label="Teacher profiles">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5 min-[1440px]:grid-cols-4">
              {teachers.map((teacher) => (
                <TeacherCard key={teacher.slug} teacher={teacher} />
              ))}
            </div>
          </section>
        </main>
      </PublicQuizShell>
    </>
  );
}
