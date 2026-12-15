import { hasLocaleContent, type LocalizedText, normalizeQuizLanguages, type SupportedLocale } from "@/types/quiz";

export const CHAUFFEUR_QUIZ_ID = "1bf19fc3-549a-4379-9bce-44be458b4918";

type PublicQuizLocaleData = {
  language?: SupportedLocale;
  languages?: SupportedLocale[];
  title: LocalizedText;
  description: LocalizedText | null;
};

type PublicQuizAlternateLanguage = Exclude<SupportedLocale, "en">;

export function isPublicQuizAlternateLanguage(language: string): language is PublicQuizAlternateLanguage {
  return language === "si" || language === "ta";
}

export function publicQuizLanguageHref(quizId: string, language: SupportedLocale): string {
  const path = `/quiz/${quizId}`;
  return language === "en" ? path : `${path}/language/${language}`;
}

export function getPublicQuizLanguageLinks(
  quizId: string,
  quiz: PublicQuizLocaleData | null | undefined,
): Partial<Record<SupportedLocale, string>> {
  if (quizId !== CHAUFFEUR_QUIZ_ID || !quiz) return {};

  const available = normalizeQuizLanguages(quiz.languages, quiz.language);
  const links: Partial<Record<SupportedLocale, string>> = {};
  for (const language of available) {
    if (hasLocaleContent(quiz.title, language, 3) && hasLocaleContent(quiz.description, language, 10)) {
      links[language] = publicQuizLanguageHref(quizId, language);
    }
  }

  return links.en && (links.si || links.ta) ? links : {};
}
