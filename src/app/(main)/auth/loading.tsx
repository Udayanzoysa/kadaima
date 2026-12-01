import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-kd-bg px-4 py-16">
      <div className="w-full max-w-[420px] space-y-5 rounded-2xl border border-kd-border bg-kd-surface px-5 py-7 shadow-sm sm:px-8 sm:py-8">
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="h-10 w-36 bg-kd-surface-alt" />
          <Skeleton className="h-7 w-48 bg-kd-surface-alt" />
          <Skeleton className="h-4 w-64 max-w-full bg-kd-surface-alt" />
        </div>
        <Skeleton className="h-11 w-full rounded-lg bg-kd-surface-alt" />
        <Skeleton className="h-11 w-full rounded-lg bg-kd-surface-alt" />
        <Skeleton className="h-11 w-full rounded-lg bg-kd-surface-alt" />
      </div>
    </div>
  );
}
