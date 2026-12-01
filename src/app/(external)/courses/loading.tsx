import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { CourseMarketplaceCardSkeleton } from "@/components/courses/course-marketplace-card";

export default function CoursesLoading() {
  return (
    <PublicQuizShell activeNav="courses">
      <main className="public-container flex-1 space-y-6 py-5 sm:py-7">
        <div className="space-y-2">
          <div className="h-4 w-28 animate-pulse rounded bg-kd-surface-alt" />
          <div className="h-9 w-72 animate-pulse rounded bg-kd-surface-alt" />
          <div className="h-5 w-96 max-w-full animate-pulse rounded bg-kd-surface-alt" />
        </div>
        <div className="h-28 w-full animate-pulse rounded-[16px] border border-kd-border bg-kd-surface" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5 min-[1440px]:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <CourseMarketplaceCardSkeleton key={idx} />
          ))}
        </div>
      </main>
    </PublicQuizShell>
  );
}
