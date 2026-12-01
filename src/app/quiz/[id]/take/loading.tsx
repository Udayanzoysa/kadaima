import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";

/** Take-quiz has its own full-bleed layout (no list shell). */
export default function Loading() {
  return (
    <div className="public-site-theme min-h-dvh bg-kd-bg">
      <div className="public-container">
        <PublicContentSkeleton variant="detail" className="max-w-none px-0 py-7" />
      </div>
    </div>
  );
}
