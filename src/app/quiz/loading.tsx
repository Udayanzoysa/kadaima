import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { QuizListSkeleton } from "@/app/quiz/_components/quiz-list-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/** Route fallback — quiet skeletons instead of a second branded logo loader. */
export default function Loading() {
  return (
    <PublicQuizShell>
      <main className="public-container flex-1 py-5 sm:py-7">
        <div className="mb-6 space-y-2">
          <Skeleton className="h-8 w-48 bg-kd-surface-alt md:h-9" />
          <Skeleton className="h-4 w-72 max-w-full bg-kd-surface-alt" />
        </div>
        <QuizListSkeleton />
      </main>
    </PublicQuizShell>
  );
}
