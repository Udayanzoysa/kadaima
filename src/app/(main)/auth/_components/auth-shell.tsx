"use client";

import type { ReactNode } from "react";

import Link from "next/link";

import { ArrowLeft } from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { PublicThemeToggle } from "@/components/site/public-theme-toggle";
import { useI18n } from "@/hooks/use-i18n";
import { cn } from "@/lib/utils";

export function AuthShell({
  title,
  description,
  children,
  backHref = "/login",
  backLabel = "customerAuth.backToLogin",
  showSupport = true,
  className,
}: {
  title: string;
  description: string;
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
  showSupport?: boolean;
  className?: string;
}) {
  const { locale, setLocale, t } = useI18n();

  return (
    <main className="public-site-theme auth-form-surface relative flex min-h-dvh items-center justify-center bg-kd-bg px-4 py-16">
      <div className="absolute top-3 right-4 flex items-center gap-2 sm:top-5 sm:right-6">
        <LanguageSwitcher value={locale} onChange={setLocale} className="border-kd-border bg-kd-surface text-kd-text" menuClassName="public-site-theme" />
        <PublicThemeToggle />
      </div>
      <div
        className={cn(
          "w-full max-w-[420px] rounded-2xl border border-kd-border bg-kd-surface px-5 py-7 shadow-sm sm:px-8 sm:py-8",
          className,
        )}
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo className="mb-5 h-10 w-auto sm:h-11" priority />
          <h1 className="font-heading text-2xl font-bold tracking-tight text-kd-text sm:text-[1.65rem]">{t(title)}</h1>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-kd-text-muted">{t(description)}</p>
        </div>

        {children}

        <div className="mt-6 space-y-3 text-center">
          <Link
            prefetch={false}
            href={backHref}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-kd-primary hover:underline"
          >
            <ArrowLeft className="size-4" />
            {t(backLabel)}
          </Link>
          {showSupport ? (
            <p className="text-xs text-kd-text-muted">
              {t("customerAuth.help")}{" "}
              <a href="mailto:support@kadaima.com" className="font-medium text-kd-primary hover:underline">
                {t("customerAuth.contact")}
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </main>
  );
}

export const authPrimaryButtonClass =
  "h-11 w-full rounded-lg bg-[var(--auth-primary,#1563b8)] font-semibold text-[color:var(--auth-primary-fg,white)] hover:bg-[var(--auth-primary-hover,#114f94)] focus-visible:ring-2 focus-visible:ring-ring";

/** Keeps chrome autofill from painting over the field border */
const authAutofillClass =
  "autofill:[-webkit-text-fill-color:var(--auth-text,#0f172a)] autofill:[caret-color:var(--auth-text,#0f172a)] autofill:[box-shadow:inset_0_0_0_1000px_var(--auth-field-bg,#fff)]";

/** Standalone inputs (password, plain text fields) */
export const authInputClass = cn(
  "h-11 rounded-lg border border-[color:var(--auth-border,#cbd5e1)] bg-[var(--auth-field-bg,#fff)] text-sm text-[color:var(--auth-text,#0f172a)] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30",
  authAutofillClass,
);

/** Outer wrapper for icon + input groups — this is what draws the visible box */
export const authInputGroupClass =
  "relative isolate h-11 overflow-hidden rounded-lg border border-[color:var(--auth-border,#cbd5e1)] bg-[var(--auth-field-bg,#fff)] transition-colors has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-2 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/30";

/** Inner control inside InputGroup — no second border */
export const authInputGroupControlClass = cn(
  "h-11 border-0 bg-transparent text-sm text-[color:var(--auth-text,#0f172a)] shadow-none placeholder:text-muted-foreground focus-visible:border-0 focus-visible:ring-0",
  authAutofillClass,
);
