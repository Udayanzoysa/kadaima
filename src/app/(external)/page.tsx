import type { Metadata } from "next";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { TeacherShowcaseSection } from "@/components/home/teacher-showcase-section";
import { JsonLd } from "@/components/site/json-ld";
import { APP_CONFIG } from "@/config/app-config";
import { buildPageMetadata, jsonLdWebSiteAndOrganization } from "@/lib/page-seo";
import { fetchPublicHomepage } from "@/lib/public-quizzes";
import { fetchFeaturedTeachers } from "@/lib/public-teachers";
import { DEFAULT_SITE_SEO, getSiteSeo } from "@/lib/site-seo";
import { getSiteUrl } from "@/lib/site-url";

import { PublicHomeCourses } from "./_components/public-home-courses";
import { PublicHomeHero } from "./_components/public-home-hero";
import { PublicHomeMiddleBanner } from "./_components/public-home-middle-banner";
import { PublicHomePromo } from "./_components/public-home-promo";
import { PublicHomeQuizLinks } from "./_components/public-home-quiz-links";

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

/**
 * Public Kadaima home — Hero banner, Middle banner, Admin-curated Latest Courses
 * (linking to Class -> Course curriculum), Featured Teachers, lightweight Quiz/Driving
 * Licence SEO quick-links, and Promo banner.
 */
export default async function HomePage() {
  const [seo, homepage, featuredTeachers] = await Promise.all([
    getSiteSeo(),
    fetchPublicHomepage(),
    fetchFeaturedTeachers(),
  ]);
  const siteUrl = getSiteUrl();
  const siteName = seo.siteName || APP_CONFIG.name;
  const description = seo.metaDescription || DEFAULT_SITE_SEO.metaDescription;

  return (
    <>
      <JsonLd
        data={jsonLdWebSiteAndOrganization({
          siteName,
          description,
          siteUrl,
        })}
      />
      <PublicQuizShell activeNav="quiz">
        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-3 py-3 sm:px-4 sm:py-4 md:px-6 md:py-5">
          <PublicHomeHero hero={homepage?.hero} />
          {homepage?.middleBanner ? <PublicHomeMiddleBanner banner={homepage.middleBanner} /> : null}
          <PublicHomeCourses courses={homepage?.featuredCourses ?? []} />
          <TeacherShowcaseSection teachers={featuredTeachers} />
          {homepage?.showQuizQuickLinks !== false ? (
            <PublicHomeQuizLinks links={homepage?.seoQuickLinks ?? []} />
          ) : null}
          {homepage?.promoSection ? <PublicHomePromo promo={homepage.promoSection} /> : null}
        </main>
      </PublicQuizShell>
    </>
  );
}
