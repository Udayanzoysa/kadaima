import { Suspense } from "react";

import type { Metadata } from "next";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { I18nProvider } from "@/hooks/use-i18n";
import { buildPageMetadata } from "@/lib/page-seo";

import { JoinClassFlow } from "./_components/join-class-flow";

export const metadata: Metadata = buildPageMetadata({
  title: "Join Class Invitation",
  description: "Accept your teacher's class invitation and start learning on Kadaima.",
  path: "/join",
  noIndex: true,
});

export default async function JoinClassPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  return (
    <I18nProvider>
      <PublicQuizShell>
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10 sm:px-6">
          <Suspense fallback={<PublicContentSkeleton variant="detail" />}>
            <JoinClassFlow code={code} />
          </Suspense>
        </main>
      </PublicQuizShell>
    </I18nProvider>
  );
}
