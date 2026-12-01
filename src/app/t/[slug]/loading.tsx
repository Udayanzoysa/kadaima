import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { I18nProvider } from "@/hooks/use-i18n";

/** Teacher pages use unified public shell — keep shell visible while loading. */
export default function Loading() {
  return (
    <I18nProvider>
      <PublicQuizShell>
        <main className="public-container flex-1 py-5 sm:py-7">
          <PublicContentSkeleton className="p-0" />
        </main>
      </PublicQuizShell>
    </I18nProvider>
  );
}
