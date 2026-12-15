import type { Metadata } from "next";

import { getQuizDetailPage, QuizDetailPage, quizDetailMetadata } from "../../_components/quiz-detail-page";

type QuizLanguagePageProps = {
  params: Promise<{ id: string; language: string }>;
};

export async function generateMetadata({ params }: QuizLanguagePageProps): Promise<Metadata> {
  const { id, language } = await params;
  return quizDetailMetadata(await getQuizDetailPage(id, language));
}

export default async function PublicQuizLanguagePage({ params }: QuizLanguagePageProps) {
  const { id, language } = await params;
  const detail = await getQuizDetailPage(id, language);
  return <QuizDetailPage {...detail} />;
}
