import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";
import { absoluteUrl } from "@/lib/site-url";
import type { SupportedLocale } from "@/types/quiz";

export type BuildPageMetadataInput = {
  /** Browser / SERP title segment (root template adds `| SiteName` unless `absoluteTitle`). */
  title: string;
  description: string;
  /** Path starting with `/`, e.g. `/about`. */
  path: string;
  image?: string | null;
  /** Private / session pages — keep out of the index. */
  noIndex?: boolean;
  ogType?: "website" | "profile" | "article";
  keywords?: string | string[] | null;
  siteName?: string;
  /** Use for home so the root title template does not double the brand. */
  absoluteTitle?: boolean;
};

/**
 * Standalone public-page SEO pattern.
 * Every indexable (and noindex) public route should use this so title, canonical,
 * Open Graph, and Twitter stay consistent.
 */
export function buildPageMetadata(input: BuildPageMetadataInput): Metadata {
  const path = input.path.startsWith("/") ? input.path : `/${input.path}`;
  const url = absoluteUrl(path);
  const title = input.title.trim() || APP_CONFIG.name;
  const description =
    input.description.trim() ||
    `Practice exams and quizzes on ${APP_CONFIG.name} — Sri Lanka’s online exam & quiz portal.`;
  const siteName = input.siteName?.trim() || APP_CONFIG.name;
  const image = input.image?.trim() || undefined;

  const keywords = input.keywords
    ? Array.isArray(input.keywords)
      ? input.keywords
      : input.keywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean)
    : undefined;

  const robots = input.noIndex
    ? {
        index: false,
        follow: false,
        googleBot: { index: false, follow: false },
      }
    : {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large" as const,
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      };

  return {
    title: input.absoluteTitle ? { absolute: title } : title,
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: { canonical: path },
    robots,
    openGraph: {
      title,
      description,
      url,
      siteName,
      locale: "en_LK",
      type: input.ogType === "profile" ? "profile" : input.ogType === "article" ? "article" : "website",
      ...(image ? { images: [{ url: image }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export type SeoOverrides = {
  seoTitle?: string | null;
  seoDescription?: string | null;
};

/**
 * Layers admin-authored SEO fields over derived metadata. A custom title is
 * marked absolute so the author owns the whole ~60 character budget instead of
 * losing part of it to the root `| SiteName` template.
 */
export function withSeoOverrides(
  base: BuildPageMetadataInput,
  overrides: SeoOverrides | null | undefined,
): BuildPageMetadataInput {
  const seoTitle = overrides?.seoTitle?.trim();
  const seoDescription = overrides?.seoDescription?.trim();

  return {
    ...base,
    ...(seoTitle ? { title: seoTitle, absoluteTitle: true } : {}),
    ...(seoDescription ? { description: seoDescription } : {}),
  };
}

export type BreadcrumbJsonLdItem = {
  name: string;
  path: string;
};

export function jsonLdBreadcrumbList(items: BreadcrumbJsonLdItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function jsonLdWebSiteAndOrganization(input: { siteName: string; description: string; siteUrl: string }) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: input.siteName,
      url: input.siteUrl,
      description: input.description,
      inLanguage: ["en", "si", "ta"],
      potentialAction: {
        "@type": "SearchAction",
        target: `${input.siteUrl}/quiz?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
      publisher: {
        "@type": "EducationalOrganization",
        name: input.siteName,
        url: input.siteUrl,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "EducationalOrganization",
      name: input.siteName,
      url: input.siteUrl,
      description: input.description,
      logo: absoluteUrl("/brand/kadaima-mark.png"),
      areaServed: {
        "@type": "Country",
        name: "Sri Lanka",
      },
    },
  ];
}

export function jsonLdFaqPage(items: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function jsonLdLmsPage(input: { siteName: string; description: string }) {
  return [
    jsonLdBreadcrumbList([
      { name: "Home", path: "/" },
      { name: "Classroom LMS", path: "/lms" },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: `${input.siteName} Classroom LMS`,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      url: absoluteUrl("/lms"),
      description: input.description,
      inLanguage: ["en", "si", "ta"],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "LKR",
      },
      provider: {
        "@type": "EducationalOrganization",
        name: input.siteName,
        url: absoluteUrl("/"),
      },
    },
  ];
}

export function jsonLdQuizPage(input: {
  name: string;
  description: string;
  path: string;
  image?: string | null;
  siteName?: string;
  timeRequiredMinutes?: number | null;
  language?: SupportedLocale;
}) {
  const url = absoluteUrl(input.path);
  return [
    jsonLdBreadcrumbList([
      { name: "Home", path: "/" },
      { name: "Quizzes", path: "/quiz" },
      { name: input.name, path: input.path },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "Quiz",
      name: input.name,
      description: input.description,
      url,
      learningResourceType: "Quiz",
      inLanguage: input.language ?? ["en", "si", "ta"],
      isAccessibleForFree: true,
      provider: {
        "@type": "Organization",
        name: input.siteName && input.siteName.trim().length > 0 ? input.siteName : APP_CONFIG.name,
        url: absoluteUrl("/"),
      },
      ...(input.image ? { image: input.image } : {}),
      ...(input.timeRequiredMinutes
        ? { timeRequired: `PT${Math.max(1, Math.round(input.timeRequiredMinutes))}M` }
        : {}),
    },
  ];
}

export function jsonLdTeacherPage(input: {
  name: string;
  description: string;
  path: string;
  image?: string | null;
  jobTitle?: string | null;
}) {
  const url = absoluteUrl(input.path);
  return [
    jsonLdBreadcrumbList([
      { name: "Home", path: "/" },
      { name: input.name, path: input.path },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      name: input.name,
      description: input.description,
      url,
      mainEntity: {
        "@type": "Person",
        name: input.name,
        url,
        ...(input.jobTitle ? { jobTitle: input.jobTitle } : { jobTitle: "Teacher" }),
        ...(input.image ? { image: input.image } : {}),
      },
    },
  ];
}

export function jsonLdAboutPage(input: { siteName: string; description: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `About ${input.siteName}`,
    description: input.description,
    url: absoluteUrl("/about"),
    isPartOf: {
      "@type": "WebSite",
      name: input.siteName,
      url: absoluteUrl("/"),
    },
  };
}

export function jsonLdContactPage(input: { siteName: string; description: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: `Contact ${input.siteName}`,
    description: input.description,
    url: absoluteUrl("/contact"),
    isPartOf: {
      "@type": "WebSite",
      name: input.siteName,
      url: absoluteUrl("/"),
    },
  };
}

export function jsonLdCollectionPage(input: {
  name: string;
  description: string;
  path: string;
  siteName: string;
  items: Array<{ name: string; path: string }>;
  breadcrumbs?: BreadcrumbJsonLdItem[];
}) {
  const url = absoluteUrl(input.path);
  const graphs: Record<string, unknown>[] = [];

  if (input.breadcrumbs?.length) {
    graphs.push(jsonLdBreadcrumbList(input.breadcrumbs));
  }

  graphs.push({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: input.name,
    description: input.description,
    url,
    isPartOf: {
      "@type": "WebSite",
      name: input.siteName,
      url: absoluteUrl("/"),
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: input.items.length,
      itemListElement: input.items.slice(0, 50).map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    },
  });

  return graphs;
}
