import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function CourseQuizzesLoading() {
  return (
    <PublicQuizShell activeNav="quiz">
      <main className="public-container flex-1 py-5 sm:py-7">
        <Skeleton className="mb-3 h-4 w-56 max-w-full bg-kd-surface-alt" />
        <div className="mb-4 space-y-2 border-b border-kd-border pb-3">
          <Skeleton className="h-7 w-72 max-w-full bg-kd-surface-alt" />
          <Skeleton className="h-4 w-96 max-w-full bg-kd-surface-alt" />
        </div>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-24 rounded-xl bg-kd-surface-alt" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl bg-kd-surface-alt" />
          ))}
        </div>
      </main>
    </PublicQuizShell>
  );
}
