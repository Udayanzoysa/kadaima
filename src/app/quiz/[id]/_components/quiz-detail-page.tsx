import { Suspense } from "react";

import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { JsonLd } from "@/components/site/json-ld";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { APP_CONFIG } from "@/config/app-config";
import { buildPageMetadata, jsonLdQuizPage, withSeoOverrides } from "@/lib/page-seo";
import { courseKindFromTitle } from "@/lib/public-catalog";
import {
  CHAUFFEUR_QUIZ_ID,
  getPublicQuizLanguageLinks,
  isPublicQuizAlternateLanguage,
  publicQuizLanguageHref,
} from "@/lib/public-quiz-locales";
import { absoluteUrl } from "@/lib/site-url";
import { type LocalizedText, localize, plainTextFromLocalized, type SupportedLocale } from "@/types/quiz";

import { PublicQuizDetail, type PublicQuizDetailData } from "./public-quiz-detail";

type PublishedQuiz = PublicQuizDetailData & {
  seoTitle?: string | null;
  seoDescription?: string | null;
  coverImageUrl?: string | null;
};

async function fetchPublishedQuiz(id: string): Promise<PublishedQuiz | null> {
  try {
    const res = await fetch(`${APP_CONFIG.apiUrl}/public/quizzes/${id}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    return (await res.json()) as PublishedQuiz;
  } catch {
    return null;
  }
}

export async function getQuizDetailPage(id: string, locale?: string) {
  let language: SupportedLocale | undefined;
  if (locale !== undefined) {
    if (id !== CHAUFFEUR_QUIZ_ID || !isPublicQuizAlternateLanguage(locale)) notFound();
    language = locale;
  }

  const quiz = await fetchPublishedQuiz(id);
  const languageLinks = getPublicQuizLanguageLinks(id, quiz);
  if (language && !languageLinks[language]) notFound();

  const contentLanguage: SupportedLocale | undefined = language ?? (languageLinks.en ? "en" : undefined);
  return { quiz, language: contentLanguage, languageLinks, path: publicQuizLanguageHref(id, language ?? "en") };
}

type QuizDetailPageData = Awaited<ReturnType<typeof getQuizDetailPage>>;

function metaText(value: LocalizedText | string | null | undefined, language: SupportedLocale): string {
  return plainTextFromLocalized(localize(value, language)).trim();
}

export function quizDetailMetadata({ quiz, language, languageLinks, path }: QuizDetailPageData): Metadata {
  const title = metaText(quiz?.title, language ?? "en") || "Practice Quiz";
  const description =
    metaText(quiz?.description, language ?? "en") ||
    `Take the ${title} practice quiz on ${APP_CONFIG.name} — Sri Lanka’s online exam & quiz portal.`;
  const fields = { title, description, path, image: quiz?.coverImageUrl };
  const metadata = buildPageMetadata(language === "si" || language === "ta" ? fields : withSeoOverrides(fields, quiz));

  if (languageLinks.en) {
    const alternateLanguages: Record<string, string> = {
      en: absoluteUrl(languageLinks.en),
      "x-default": absoluteUrl(languageLinks.en),
    };
    if (languageLinks.si) alternateLanguages.si = absoluteUrl(languageLinks.si);
    if (languageLinks.ta) alternateLanguages.ta = absoluteUrl(languageLinks.ta);

    metadata.alternates = { canonical: path, languages: alternateLanguages };
    metadata.openGraph = { ...metadata.openGraph, locale: `${language ?? "en"}_LK` };
  }

  return metadata;
}

export function QuizDetailPage({ quiz, language, languageLinks, path }: QuizDetailPageData) {
  const title = metaText(quiz?.title, language ?? "en") || "Practice Quiz";
  const description =
    metaText(quiz?.description, language ?? "en") || `Take the ${title} practice quiz on ${APP_CONFIG.name}.`;

  return (
    <>
      {quiz ? (
        <JsonLd
          data={jsonLdQuizPage({
            name: title,
            description,
            path,
            image: quiz.coverImageUrl,
            siteName: APP_CONFIG.name,
            timeRequiredMinutes: quiz.durationMinutes,
            language,
          })}
        />
      ) : null}
      <Suspense
        fallback={
          <PublicQuizShell legacyTheme={courseKindFromTitle(quiz?.course?.title) === "driving"}>
            <PublicContentSkeleton variant="detail" className="flex-1 py-8" />
          </PublicQuizShell>
        }
      >
        <PublicQuizDetail
          initialQuiz={quiz}
          contentLanguage={language}
          languageLinks={languageLinks.en ? languageLinks : undefined}
        />
      </Suspense>
    </>
  );
}
