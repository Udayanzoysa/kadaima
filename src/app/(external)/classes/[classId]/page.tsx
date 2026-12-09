import type { Metadata } from "next";

import { JsonLd } from "@/components/site/json-ld";
import { APP_CONFIG } from "@/config/app-config";
import type { PublicClassOverview } from "@/lib/classes-api";
import { buildPageMetadata } from "@/lib/page-seo";
import { plainFromHtml } from "@/lib/public-catalog";
import { getSiteSeo } from "@/lib/site-seo";
import { getSiteUrl } from "@/lib/site-url";
import { localize, type LocalizedText } from "@/types/quiz";

import { StudentClassDetail } from "./_components/student-class-detail";

async function fetchServerClassOverview(classId: string): Promise<PublicClassOverview | null> {
  try {
    const res = await fetch(`${APP_CONFIG.apiUrl}/public/classes/${encodeURIComponent(classId)}`, {
      next: { revalidate: 30 },
    });
    if (!res.ok) return null;
    return (await res.json()) as PublicClassOverview;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ classId: string }>;
}): Promise<Metadata> {
  const { classId } = await params;
  const [seo, overview] = await Promise.all([
    getSiteSeo(),
    fetchServerClassOverview(classId),
  ]);

  if (!overview) {
    return buildPageMetadata({
      title: "Class Overview",
      description: "Explore structured courses, live schedules, and study materials on Kadaima.",
      path: `/classes/${classId}`,
      siteName: seo.siteName || APP_CONFIG.name,
      noIndex: true,
    });
  }

  const classTitle = localize(overview.title as LocalizedText, "en") || "Class";
  const courseTitle = overview.course
    ? localize(overview.course.title as LocalizedText, "en")
    : "";
  const title = courseTitle && courseTitle !== classTitle ? `${courseTitle} — ${classTitle}` : classTitle;

  const rawDesc = plainFromHtml(
    overview.description
      ? localize(overview.description as LocalizedText, "en")
      : overview.course?.description
        ? localize(overview.course.description as LocalizedText, "en")
        : "",
  );
  const description =
    rawDesc.slice(0, 160) ||
    `Enroll in ${title} taught by ${overview.teacher.name} on Kadaima. View syllabus modules, class schedule, and LKR pricing.`;

  return buildPageMetadata({
    title,
    description,
    path: `/classes/${classId}`,
    siteName: seo.siteName || APP_CONFIG.name,
  });
}

export default async function StudentClassDetailPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const overview = await fetchServerClassOverview(classId);
  const siteUrl = getSiteUrl();

  const jsonLd = overview
    ? (() => {
        const classTitle = localize(overview.title as LocalizedText, "en") || "Class";
        const courseTitle = overview.course
          ? localize(overview.course.title as LocalizedText, "en")
          : classTitle;
        const desc = plainFromHtml(
          overview.description
            ? localize(overview.description as LocalizedText, "en")
            : overview.course?.description
              ? localize(overview.course.description as LocalizedText, "en")
              : "",
        );
        const plan = overview.feePlans?.[0];
        const deliveryModes = new Set(overview.schedules.map((schedule) => schedule.locationType));
        const isOnsite = deliveryModes.has("PHYSICAL");
        const isBlended = deliveryModes.has("HYBRID") || (isOnsite && deliveryModes.has("ONLINE"));
        const courseMode = isBlended ? "blended" : isOnsite ? "onsite" : "online";

        return {
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
                { "@type": "ListItem", position: 2, name: "Courses", item: `${siteUrl}/courses` },
                {
                  "@type": "ListItem",
                  position: 3,
                  name: courseTitle,
                  item: `${siteUrl}/classes/${classId}`,
                },
              ],
            },
            {
              "@type": "Course",
              name: courseTitle,
              description: desc || `${courseTitle} taught by ${overview.teacher.name}`,
              url: `${siteUrl}/classes/${classId}`,
              provider: {
                "@type": "Organization",
                name: "Kadaima",
                sameAs: siteUrl,
              },
              hasCourseInstance: {
                "@type": "CourseInstance",
                name: classTitle,
                courseMode,
                ...(overview.startDate ? { startDate: overview.startDate } : {}),
                instructor: {
                  "@type": "Person",
                  name: overview.teacher.name,
                  ...(overview.teacher.slug
                    ? { url: `${siteUrl}/t/${overview.teacher.slug}` }
                    : {}),
                },
              },
              ...(plan
                ? {
                    offers: {
                      "@type": "Offer",
                      price: (plan.amountMinor / 100).toFixed(2),
                      priceCurrency: plan.currency,
                      availability: "https://schema.org/InStock",
                      url: `${siteUrl}/classes/${classId}`,
                    },
                  }
                : {}),
            },
          ],
        };
      })()
    : null;

  return (
    <>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <StudentClassDetail classId={classId} initialPublicOverview={overview} />
    </>
  );
}
