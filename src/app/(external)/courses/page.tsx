import type { Metadata } from "next";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { JsonLd } from "@/components/site/json-ld";
import { APP_CONFIG } from "@/config/app-config";
import { buildPageMetadata } from "@/lib/page-seo";
import { plainFromHtml } from "@/lib/public-catalog";
import { fetchPublicCourseCatalog } from "@/lib/public-quizzes";
import { getSiteSeo } from "@/lib/site-seo";
import { getSiteUrl } from "@/lib/site-url";
import { localize, type LocalizedText } from "@/types/quiz";

import { CoursesDirectoryView } from "./_components/courses-directory-view";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSiteSeo();
  return buildPageMetadata({
    title: "Online Courses & Live Classes",
    description:
      "Browse expert-led online courses on Kadaima. Compare syllabus modules, class schedules, Sri Lankan LKR pricing, and enroll in live or recorded classes.",
    path: "/courses",
    siteName: seo.siteName || APP_CONFIG.name,
  });
}

export default async function CoursesPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const [courses, resolvedParams] = await Promise.all([
    fetchPublicCourseCatalog(),
    searchParams ? searchParams : Promise.resolve({} as { q?: string }),
  ]);
  const initialQuery = typeof resolvedParams?.q === "string" ? resolvedParams.q : "";
  const siteUrl = getSiteUrl();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Courses", item: `${siteUrl}/courses` },
        ],
      },
      {
        "@type": "CollectionPage",
        name: "Online Courses & Live Classes — Kadaima",
        url: `${siteUrl}/courses`,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: courses.length,
          itemListElement: courses.map((course, idx) => {
            const title =
              typeof course.title === "string"
                ? course.title
                : localize(course.title as LocalizedText, "en");
            const desc = plainFromHtml(
              course.description
                ? typeof course.description === "string"
                  ? course.description
                  : localize(course.description as LocalizedText, "en")
                : "",
            );
            const classId = course.targetClass?.id;
            const url = classId ? `${siteUrl}/classes/${classId}` : `${siteUrl}/courses`;
            const plan = course.targetClass?.feePlan;

            return {
              "@type": "ListItem",
              position: idx + 1,
              item: {
                "@type": "Course",
                name: title,
                description: desc || `${title} on Kadaima`,
                url,
                provider: {
                  "@type": "Organization",
                  name: "Kadaima",
                  sameAs: siteUrl,
                },
                ...(course.teacherName
                  ? {
                      instructor: {
                        "@type": "Person",
                        name: course.teacherName,
                      },
                    }
                  : {}),
                ...(plan
                  ? {
                      offers: {
                        "@type": "Offer",
                        price: (plan.amountMinor / 100).toFixed(2),
                        priceCurrency: plan.currency,
                        availability: "https://schema.org/InStock",
                      },
                    }
                  : {}),
              },
            };
          }),
        },
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <PublicQuizShell activeNav="courses">
        <main className="public-container flex-1 py-5 sm:py-7">
          <CoursesDirectoryView courses={courses} initialQuery={initialQuery} />
        </main>
      </PublicQuizShell>
    </>
  );
}
