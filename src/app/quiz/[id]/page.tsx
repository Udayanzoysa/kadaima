import type { Metadata } from "next";

import { getQuizDetailPage, QuizDetailPage, quizDetailMetadata } from "./_components/quiz-detail-page";

type QuizPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: QuizPageProps): Promise<Metadata> {
  const { id } = await params;
  return quizDetailMetadata(await getQuizDetailPage(id));
}

export default async function PublicQuizDetailPage({ params }: QuizPageProps) {
  const { id } = await params;
  const detail = await getQuizDetailPage(id);
  return <QuizDetailPage {...detail} />;
}
