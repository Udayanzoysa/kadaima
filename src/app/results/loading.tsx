import Link from "next/link";

import { BrandLogo } from "@/components/brand/brand-logo";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";

/** Match results page chrome so navigation doesn’t flash bare content. */
export default function Loading() {
  return (
    <div className="public-site-theme min-h-dvh bg-kd-bg">
      <header className="sticky top-0 z-30 border-b border-kd-border bg-kd-surface/95 backdrop-blur-md">
        <div className="public-container flex h-14 items-center md:h-16">
          <Link href="/" className="flex shrink-0 items-center">
            <BrandLogo className="h-8 w-auto md:h-9" priority />
          </Link>
        </div>
      </header>
      <div className="public-container">
        <PublicContentSkeleton variant="detail" className="max-w-none px-0 py-7" />
      </div>
    </div>
  );
}
