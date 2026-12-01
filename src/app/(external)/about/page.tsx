import type { Metadata } from "next";
import Link from "next/link";

import { UiText } from "@/components/i18n/ui-text";
import { JsonLd } from "@/components/site/json-ld";
import { SiteStaticPage } from "@/components/site/site-static-page";
import { APP_CONFIG } from "@/config/app-config";
import { buildPageMetadata, jsonLdAboutPage } from "@/lib/page-seo";

const title = "About";
const description = `Learn about ${APP_CONFIG.name}, Sri Lanka’s online exam and quiz portal for Scholarship, O/L, A/L, and more.`;

export const metadata: Metadata = buildPageMetadata({
  title,
  description,
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={jsonLdAboutPage({
          siteName: APP_CONFIG.name,
          description,
        })}
      />
      <SiteStaticPage title="aboutUi.title" subtitle="aboutUi.subtitle">
        <p><UiText id="aboutUi.overview" /></p>

        <h2><UiText id="aboutUi.features" /></h2>
        <ul>
          <li><UiText id="aboutUi.multilingual" /></li>
          <li><UiText id="aboutUi.progress" /></li>
          <li><UiText id="aboutUi.teacherPages" /></li>
          <li><UiText id="aboutUi.premium" /></li>
        </ul>

        <h2><UiText id="aboutUi.focus" /></h2>
        <p><UiText id="aboutUi.learners" /></p>

        <h2><UiText id="contactUi.title" /></h2>
        <p>
          <UiText id="aboutUi.contactHint" />{" "}
          <Link href="/contact" className="font-medium text-kd-primary hover:underline">
            <UiText id="public.footer.contact" />
          </Link>
        </p>
      </SiteStaticPage>
    </>
  );
}
