import { Suspense } from "react";

import type { Metadata } from "next";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { JsonLd } from "@/components/site/json-ld";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { APP_CONFIG } from "@/config/app-config";
import { buildPageMetadata, jsonLdContactPage } from "@/lib/page-seo";

import { ContactPageContent } from "./_components/contact-page-content";

const description = `Contact the ${APP_CONFIG.name} team for support, partnerships, and general inquiries.`;

export const metadata: Metadata = buildPageMetadata({
  title: "Contact us",
  description,
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={jsonLdContactPage({
          siteName: APP_CONFIG.name,
          description,
        })}
      />
      <Suspense
        fallback={
          <PublicQuizShell>
            <main className="public-container flex-1 py-5 sm:py-7">
              <PublicContentSkeleton variant="form" className="mx-0 px-0 py-0" />
            </main>
          </PublicQuizShell>
        }
      >
        <ContactPageContent />
      </Suspense>
    </>
  );
}
