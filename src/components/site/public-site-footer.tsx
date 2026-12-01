import Link from "next/link";
import { Mail } from "lucide-react";
import { siWhatsapp } from "simple-icons";

import { BrandLogo } from "@/components/brand/brand-logo";
import { FooterAppStores } from "@/components/site/footer-app-stores";
import { FooterPoweredBy } from "@/components/site/footer-powered-by";
import { SimpleIcon } from "@/components/simple-icon";
import { cn } from "@/lib/utils";

export type PublicFooterLink = {
  href: string;
  label: string;
};

type PublicSiteFooterProps = {
  copyright: string;
  links: PublicFooterLink[];
  exploreLinks?: PublicFooterLink[];
  appStoresComingSoon: string;
  aboutSummary?: string;
  usefulLinksHeading?: string;
  exploreLinksHeading?: string;
  getAppHeading?: string;
  infoEmail?: string;
  whatsappDisplay?: string;
  whatsappE164?: string;
  emailLabel?: string;
  poweredByBefore?: string;
  poweredByAfter?: string;
  withMobileNavPad?: boolean;
  isMarketplaceTheme?: boolean;
  standardContainer?: boolean;
  className?: string;
};

function formatWhatsappHref(e164: string) {
  const digits = e164.replace(/[^\d]/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent("Hi Kadaima!")}`;
}

function DesktopLinkCol({
  heading,
  links,
  isMarketplaceTheme,
}: {
  heading: string;
  links: PublicFooterLink[];
  isMarketplaceTheme?: boolean;
}) {
  if (links.length === 0) return null;
  return (
    <div className="hidden flex-col gap-2 md:flex">
      <h2
        className={cn(
          "text-[11px] font-bold tracking-wider uppercase",
          isMarketplaceTheme ? "text-kd-text-muted" : "text-slate-500",
        )}
      >
        {heading}
      </h2>
      <nav aria-label={heading} className="flex flex-col gap-1.5">
        {links.map((link) => (
          <Link
            key={`${link.href}-${link.label}`}
            href={link.href}
            className={cn(
              "rounded-sm py-0.5 text-xs font-medium transition",
              isMarketplaceTheme
                ? "text-kd-text-muted hover:text-kd-primary"
                : "text-slate-600 hover:text-[#1769D2]",
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

/**
 * Modern Kadaima public footer — supports semantic marketplace light/dark tokens and quiz defaults.
 */
export function PublicSiteFooter({
  copyright,
  links,
  exploreLinks = [],
  appStoresComingSoon,
  aboutSummary = "Online exam & quiz portal for students and teachers — Scholarship, O/L, A/L, and more.",
  usefulLinksHeading = "Useful links",
  exploreLinksHeading = "For students",
  getAppHeading = "Get the app",
  infoEmail = "info@kadaima.com",
  whatsappDisplay = "WhatsApp",
  whatsappE164 = "94775075179",
  emailLabel = "Email",
  poweredByBefore,
  poweredByAfter,
  withMobileNavPad = true,
  isMarketplaceTheme = false,
  standardContainer = isMarketplaceTheme,
  className,
}: PublicSiteFooterProps) {
  const whatsappHref = formatWhatsappHref(whatsappE164);
  const allLinks = [...links, ...exploreLinks];

  return (
    <footer
      className={cn(
        "relative z-10 shrink-0 border-t",
        isMarketplaceTheme
          ? "border-kd-border bg-kd-surface text-kd-text"
          : "border-[#DFE7F1] bg-[#F6F9FD]",
        withMobileNavPad ? "pb-[max(4.25rem,calc(3.25rem+env(safe-area-inset-bottom)))] md:pb-0" : null,
        className,
      )}
    >
      <div
        className={cn(
          "py-8 sm:py-10",
          standardContainer ? "public-container" : "mx-auto w-full max-w-6xl px-4 sm:px-6",
        )}
      >
        {/* Mobile: compact stack */}
        <div className="flex flex-col items-center gap-4 text-center md:hidden">
          <Link href="/" className="inline-flex transition hover:opacity-90" aria-label="Kadaima home">
            <BrandLogo className="h-7 w-auto" />
          </Link>
          <p className={cn("max-w-xs text-xs", isMarketplaceTheme ? "text-kd-text-muted" : "text-slate-500")}>
            {aboutSummary}
          </p>

          <nav aria-label="Footer" className="flex max-w-sm flex-wrap items-center justify-center gap-x-2 gap-y-1">
            {allLinks.map((link, i) => (
              <span key={`${link.href}-${link.label}`} className="inline-flex items-center gap-2">
                {i > 0 ? (
                  <span className={isMarketplaceTheme ? "text-kd-border" : "text-slate-300"} aria-hidden>
                    ·
                  </span>
                ) : null}
                <Link
                  href={link.href}
                  className={cn(
                    "rounded px-1 py-0.5 text-xs font-medium transition",
                    isMarketplaceTheme
                      ? "text-kd-text-muted hover:text-kd-primary"
                      : "text-slate-600 hover:text-[#1769D2]",
                  )}
                >
                  {link.label}
                </Link>
              </span>
            ))}
          </nav>

          <div className="flex w-full max-w-[17rem] flex-col items-stretch gap-2">
            <FooterAppStores
              comingSoonLabel={appStoresComingSoon}
              className="items-center text-center [&_span:first-child]:text-[10px]"
              compact
            />
            <div className="grid grid-cols-2 gap-2">
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1ebe57]"
                >
                  <SimpleIcon icon={siWhatsapp} className="size-3.5" />
                  {whatsappDisplay}
                </a>
              ) : null}
              <a
                href={`mailto:${infoEmail}`}
                title={infoEmail}
                className={cn(
                  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold shadow-xs transition",
                  isMarketplaceTheme
                    ? "border-kd-border bg-kd-bg text-kd-text hover:border-kd-primary hover:text-kd-primary"
                    : "border-[#DFE7F1] bg-white text-slate-700 hover:border-[#1769D2]/40 hover:text-[#1769D2]",
                )}
              >
                <Mail className={cn("size-3.5", isMarketplaceTheme ? "text-kd-primary" : "text-[#1769D2]")} aria-hidden />
                {emailLabel}
              </a>
            </div>
          </div>
        </div>

        {/* Desktop / tablet: 4 columns */}
        <div className="hidden gap-8 md:grid md:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-3 lg:col-span-1">
            <Link href="/" className="inline-flex w-fit transition hover:opacity-90" aria-label="Kadaima home">
              <BrandLogo className="h-8 w-auto" />
            </Link>
            <p
              className={cn(
                "max-w-xs text-xs leading-relaxed",
                isMarketplaceTheme ? "text-kd-text-muted" : "text-slate-500",
              )}
            >
              {aboutSummary}
            </p>
          </div>

          <DesktopLinkCol heading={usefulLinksHeading} links={links} isMarketplaceTheme={isMarketplaceTheme} />
          <DesktopLinkCol heading={exploreLinksHeading} links={exploreLinks} isMarketplaceTheme={isMarketplaceTheme} />

          <div className="flex max-w-[15.5rem] flex-col gap-2.5">
            <h2
              className={cn(
                "text-[11px] font-bold tracking-wider uppercase",
                isMarketplaceTheme ? "text-kd-text-muted" : "text-slate-500",
              )}
            >
              {getAppHeading}
            </h2>
            <FooterAppStores comingSoonLabel={appStoresComingSoon} className="items-stretch" />
            <div className="grid grid-cols-2 gap-2">
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8.5 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-2 text-[11px] font-semibold text-white shadow-xs transition hover:bg-[#1ebe57]"
                >
                  <SimpleIcon icon={siWhatsapp} className="size-3.5" />
                  {whatsappDisplay}
                </a>
              ) : null}
              <a
                href={`mailto:${infoEmail}`}
                title={infoEmail}
                className={cn(
                  "inline-flex h-8.5 items-center justify-center gap-1.5 rounded-lg border px-2 text-[11px] font-semibold shadow-xs transition",
                  isMarketplaceTheme
                    ? "border-kd-border bg-kd-bg text-kd-text hover:border-kd-primary hover:text-kd-primary"
                    : "border-[#DFE7F1] bg-white text-slate-700 hover:border-[#1769D2]/40 hover:text-[#1769D2]",
                )}
              >
                <Mail className={cn("size-3.5", isMarketplaceTheme ? "text-kd-primary" : "text-[#1769D2]")} aria-hidden />
                {emailLabel}
              </a>
            </div>
          </div>
        </div>
      </div>

      <div
        className={cn(
          "border-t",
          isMarketplaceTheme ? "border-kd-border bg-kd-surface-alt" : "border-[#DFE7F1] bg-[#F0F4FA]",
        )}
      >
        <div
          className={cn(
            "flex flex-col items-center justify-between gap-1 py-3 sm:flex-row",
            standardContainer ? "public-container" : "mx-auto w-full max-w-6xl px-4 sm:px-6",
          )}
        >
          <p className={cn("text-xs", isMarketplaceTheme ? "text-kd-text-muted" : "text-slate-500")}>{copyright}</p>
          <FooterPoweredBy
            labelBefore={poweredByBefore}
            labelAfter={poweredByAfter}
            className={cn("text-xs", isMarketplaceTheme ? "text-kd-text-muted" : "text-slate-600")}
          />
        </div>
      </div>
    </footer>
  );
}
