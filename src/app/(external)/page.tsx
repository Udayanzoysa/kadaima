import type { Metadata } from "next";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { JsonLd } from "@/components/site/json-ld";
import { APP_CONFIG } from "@/config/app-config";
import { buildPageMetadata, jsonLdWebSiteAndOrganization } from "@/lib/page-seo";
import { plainFromHtml } from "@/lib/public-catalog";
import { fetchPublicHomepage, type HomepageFeaturedCourse } from "@/lib/public-quizzes";
import { DEFAULT_SITE_SEO, getSiteSeo } from "@/lib/site-seo";
import { getSiteUrl } from "@/lib/site-url";
import { localize, type LocalizedText } from "@/types/quiz";

import { PublicHomeCourses } from "./_components/public-home-courses";
import { PublicHomeHero } from "./_components/public-home-hero";
import { PublicHomeMiddleBanner } from "./_components/public-home-middle-banner";
import { PublicHomePromo } from "./_components/public-home-promo";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSiteSeo();
  return buildPageMetadata({
    title: seo.metaTitle?.trim() || DEFAULT_SITE_SEO.metaTitle,
    description: seo.metaDescription?.trim() || DEFAULT_SITE_SEO.metaDescription,
    path: "/",
    image: seo.ogImageUrl,
    keywords: seo.keywords,
    siteName: seo.siteName || APP_CONFIG.name,
    absoluteTitle: true,
  });
}

function buildHomepageCoursesJsonLd(courses: HomepageFeaturedCourse[], siteUrl: string) {
  if (!courses || courses.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Latest Courses on Kadaima",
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
          description: desc || `${title} structured course on Kadaima`,
          url,
          provider: {
            "@type": "Organization",
            name: "Kadaima",
            sameAs: siteUrl,
          },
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
  };
}

export default async function HomePage() {
  const [seo, homepage] = await Promise.all([getSiteSeo(), fetchPublicHomepage()]);
  const siteUrl = getSiteUrl();
  const siteName = seo.siteName || APP_CONFIG.name;
  const description = seo.metaDescription || DEFAULT_SITE_SEO.metaDescription;
  const featuredCourses = homepage?.featuredCourses ?? [];
  const coursesJsonLd = buildHomepageCoursesJsonLd(featuredCourses, siteUrl);

  return (
    <>
      <JsonLd
        data={jsonLdWebSiteAndOrganization({
          siteName,
          description,
          siteUrl,
        })}
      />
      {coursesJsonLd ? <JsonLd data={coursesJsonLd} /> : null}
      <PublicQuizShell
        activeNav="courses"
        drivingExamLinks={homepage?.seoQuickLinks?.filter((link) => link.kind === "driving")}
      >
        <main className="public-container flex-1 space-y-6 py-5 sm:space-y-8 sm:py-7">
          <PublicHomeHero hero={homepage?.hero} />
          <PublicHomeCourses courses={featuredCourses} />
          {homepage?.middleBanner ? <PublicHomeMiddleBanner banner={homepage.middleBanner} /> : null}
          {homepage?.promoSection ? <PublicHomePromo promo={homepage.promoSection} /> : null}
        </main>
      </PublicQuizShell>
    </>
  );
}
