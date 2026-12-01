import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";

/** Keep public chrome visible while home / profile / payments / legal load. */
export default function Loading() {
  return (
    <PublicQuizShell>
      <main className="public-container min-h-[40vh] flex-1 py-5 sm:py-7">
        <PublicContentSkeleton className="p-0" />
      </main>
    </PublicQuizShell>
  );
}
