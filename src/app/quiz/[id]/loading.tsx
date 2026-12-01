import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";

/** Detail-shaped skeleton — avoids inheriting the list chrome from /quiz/loading. */
export default function Loading() {
  return (
    <PublicQuizShell>
      <div className="public-container flex-1">
        <PublicContentSkeleton variant="detail" className="max-w-none px-0 py-7" />
      </div>
    </PublicQuizShell>
  );
}
