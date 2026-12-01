"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import {
  ArrowRight,
  BellRing,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  GraduationCap,
  LayoutDashboard,
  Lock,
  Phone,
  Sparkles,
  Trophy,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { cn } from "@/lib/utils";

const HERO_IMG = "https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=1200&q=80";
const FEATURE_IMG = "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80";

function LanguageMark({ className }: { className?: string }) {
  return (
    <span
      className={cn("font-[family-name:var(--font-jakarta)] text-sm font-bold leading-none tracking-tight", className)}
      aria-hidden
    >
      あA
    </span>
  );
}

function DashboardMockup({
  alt,
  earningsLabel,
  earningsValue,
  viewsLabel,
  attemptsLabel,
}: {
  alt: string;
  earningsLabel: string;
  earningsValue: string;
  viewsLabel: string;
  attemptsLabel: string;
}) {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-kd-border bg-kd-surface shadow-2xs"
      role="img"
      aria-label={alt}
    >
      <div className="grid grid-cols-[72px_1fr] sm:grid-cols-[88px_1fr]">
        <aside className="space-y-3 border-r border-kd-border bg-kd-surface-alt px-2 py-4">
          <div className="mx-auto mb-4 flex size-8 items-center justify-center rounded-lg bg-kd-primary text-kd-primary-fg">
            <LayoutDashboard className="size-4" aria-hidden />
          </div>
          {["Home", "Quizzes", "Earn", "Profile"].map((item, i) => (
            <div
              key={item}
              className={cn("mx-auto h-2 w-10 rounded-full sm:w-12", i === 2 ? "bg-kd-primary" : "bg-kd-border")}
            />
          ))}
        </aside>
        <div className="p-4 sm:p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-text">Teacher Dashboard</p>
              <p className="text-xs text-kd-text-muted">Revenue · Engagement</p>
            </div>
            <span className="rounded-full bg-kd-surface-alt px-2.5 py-1 text-[10px] font-semibold text-kd-primary">
              Live
            </span>
          </div>

          <div className="mb-4 rounded-xl border border-kd-border bg-kd-surface-alt px-4 py-3">
            <p className="text-xs font-medium text-kd-text-muted">{earningsLabel}</p>
            <p className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight text-kd-text sm:text-3xl">
              {earningsValue}
            </p>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-kd-surface-alt px-3 py-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-kd-text-muted">{viewsLabel}</p>
              <p className="font-[family-name:var(--font-jakarta)] text-lg font-bold text-kd-primary">1,248</p>
            </div>
            <div className="rounded-xl bg-kd-surface-alt px-3 py-2.5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-kd-text-muted">{attemptsLabel}</p>
              <p className="font-[family-name:var(--font-jakarta)] text-lg font-bold text-kd-primary">486</p>
            </div>
          </div>

          <div className="relative h-28 overflow-hidden rounded-xl bg-kd-surface-alt px-2 pt-4">
            <svg viewBox="0 0 240 80" className="h-full w-full" aria-hidden="true">
              <defs>
                <linearGradient id="earnFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--kd-primary)" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="var(--kd-primary)" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <path
                d="M0 60 C30 55, 50 40, 80 42 C110 44, 130 20, 160 24 C190 28, 210 12, 240 16 L240 80 L0 80 Z"
                fill="url(#earnFill)"
              />
              <path
                d="M0 60 C30 55, 50 40, 80 42 C110 44, 130 20, 160 24 C190 28, 210 12, 240 16"
                fill="none"
                stroke="var(--kd-primary)"
                strokeWidth="2.5"
              />
            </svg>
          </div>
        </div>
      </div>
      <span className="sr-only">{alt}</span>
    </div>
  );
}

function PartnerInquiryForm() {
  const { t } = useI18n();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [institution, setInstitution] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !message.trim()) {
      toast.error(t("public.partnerPage.formError"));
      return;
    }
    const mailto = `mailto:partners@kadaima.lk?subject=${encodeURIComponent(
      `[Kadaima Partners] ${institution.trim() || "Partner inquiry"}`,
    )}&body=${encodeURIComponent(
      `Name: ${fullName.trim()}\nEmail: ${email.trim()}\nPhone: ${phone.trim() || "—"}\nInstitution: ${institution.trim() || "—"}\n\n${message.trim()}`,
    )}`;
    setSending(true);
    window.location.href = mailto;
    toast.success(t("public.partnerPage.formSuccess"));
    setTimeout(() => setSending(false), 800);
  };

  const fieldClass =
    "h-11 rounded-lg border-kd-border bg-kd-surface text-kd-text placeholder:text-kd-text-muted focus-visible:border-kd-primary focus-visible:ring-kd-primary/25 dark:bg-kd-surface";

  return (
    <form
      onSubmit={onSubmit}
      className="flex h-full flex-col rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs sm:p-6"
    >
      <h3 className="font-[family-name:var(--font-jakarta)] text-lg font-bold text-kd-text">
        {t("public.partnerPage.formTitle")}
      </h3>
      <div className="mt-5 grid flex-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="partner-name" className="text-kd-text-muted">
            {t("public.partnerPage.formName")}
          </Label>
          <Input
            id="partner-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={fieldClass}
            autoComplete="name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="partner-email" className="text-kd-text-muted">
            {t("public.partnerPage.formEmail")}
          </Label>
          <Input
            id="partner-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={fieldClass}
            autoComplete="email"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="partner-phone" className="text-kd-text-muted">
            {t("public.partnerPage.formPhone")}
          </Label>
          <Input
            id="partner-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={fieldClass}
            autoComplete="tel"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="partner-institution" className="text-kd-text-muted">
            {t("public.partnerPage.formInstitution")}
          </Label>
          <Input
            id="partner-institution"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            className={fieldClass}
          />
        </div>
        <div className="flex min-h-0 flex-col space-y-1.5 sm:col-span-2">
          <Label htmlFor="partner-message" className="text-kd-text-muted">
            {t("public.partnerPage.formMessage")}
          </Label>
          <Textarea
            id="partner-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="min-h-28 flex-1 rounded-lg border-kd-border bg-kd-surface text-kd-text placeholder:text-kd-text-muted focus-visible:border-kd-primary focus-visible:ring-kd-primary/25 dark:bg-kd-surface"
          />
        </div>
      </div>
      <Button
        type="submit"
        disabled={sending}
        className="mt-5 w-full shrink-0 h-11 rounded-lg bg-kd-primary px-5 font-semibold text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/30"
      >
        {t("public.partnerPage.formSubmit")}
      </Button>
      <p className="mt-3 text-center text-sm text-kd-text-muted">
        {t("public.partnerPage.formOrDemo")}{" "}
        <Link
          href="/contact?subject=teacher"
          className="font-semibold text-kd-primary underline-offset-2 hover:underline"
        >
          {t("public.partnerPage.formDemoLink")}
        </Link>
      </p>
    </form>
  );
}

export function PartnerPageContent() {
  const { t } = useI18n();

  useEffect(() => {
    const title = t("public.partnerPage.metaTitle");
    const description = t("public.partnerPage.metaDescription");
    document.title = `${title} | ${APP_CONFIG.name}`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", description);
  }, [t]);

  const audience = [
    {
      icon: GraduationCap,
      title: t("public.partnerPage.audienceSchoolTitle"),
      desc: t("public.partnerPage.audienceSchoolDesc"),
      custom: false as const,
    },
    {
      icon: null,
      title: t("public.partnerPage.audienceLanguageTitle"),
      desc: t("public.partnerPage.audienceLanguageDesc"),
      custom: true as const,
    },
    {
      icon: Trophy,
      title: t("public.partnerPage.audienceCompetitiveTitle"),
      desc: t("public.partnerPage.audienceCompetitiveDesc"),
      custom: false as const,
    },
    {
      icon: Building2,
      title: t("public.partnerPage.audienceInstituteTitle"),
      desc: t("public.partnerPage.audienceInstituteDesc"),
      custom: false as const,
    },
  ];

  const features = [
    {
      title: t("public.partnerPage.featureQuizzesTitle"),
      desc: t("public.partnerPage.featureQuizzesDesc"),
    },
    {
      title: t("public.partnerPage.featureProfileTitle"),
      desc: t("public.partnerPage.featureProfileDesc"),
    },
    {
      title: t("public.partnerPage.featureAnalyticsTitle"),
      desc: t("public.partnerPage.featureAnalyticsDesc"),
    },
  ];

  const steps = [
    {
      n: "1",
      title: t("public.partnerPage.earnStep1Title"),
      desc: t("public.partnerPage.earnStep1Desc"),
    },
    {
      n: "2",
      title: t("public.partnerPage.earnStep2Title"),
      desc: t("public.partnerPage.earnStep2Desc"),
    },
    {
      n: "3",
      title: t("public.partnerPage.earnStep3Title"),
      desc: t("public.partnerPage.earnStep3Desc"),
    },
  ];

  const elevatePillars = [
    {
      title: t("public.partnerPage.elevateItem1"),
      desc: t("public.partnerPage.elevateItem1Desc"),
    },
    {
      title: t("public.partnerPage.elevateItem2"),
      desc: t("public.partnerPage.elevateItem2Desc"),
    },
    {
      title: t("public.partnerPage.elevateItem3"),
      desc: t("public.partnerPage.elevateItem3Desc"),
    },
  ];

  const elevateFeatures = [
    {
      icon: Lock,
      title: t("public.partnerPage.elevateFeature1Title"),
      desc: t("public.partnerPage.elevateFeature1Desc"),
    },
    {
      icon: Video,
      title: t("public.partnerPage.elevateFeature2Title"),
      desc: t("public.partnerPage.elevateFeature2Desc"),
    },
    {
      icon: BellRing,
      title: t("public.partnerPage.elevateFeature3Title"),
      desc: t("public.partnerPage.elevateFeature3Desc"),
    },
    {
      icon: Users,
      title: t("public.partnerPage.elevateFeature4Title"),
      desc: t("public.partnerPage.elevateFeature4Desc"),
    },
    {
      icon: CalendarCheck2,
      title: t("public.partnerPage.elevateFeature5Title"),
      desc: t("public.partnerPage.elevateFeature5Desc"),
    },
    {
      icon: Wallet,
      title: t("public.partnerPage.elevateFeature6Title"),
      desc: t("public.partnerPage.elevateFeature6Desc"),
    },
  ];

  return (
    <PublicQuizShell>
      <main className="public-container flex-1 space-y-6 py-5 text-kd-text sm:space-y-8 sm:py-7">
        {/* Hero */}
        <section className="rounded-2xl border border-kd-border bg-kd-surface p-4 sm:p-7">
          <div className="grid items-center gap-5 lg:grid-cols-2 lg:gap-8">
            <div className="space-y-5">
              <p className="text-xs font-bold tracking-widest text-kd-primary uppercase">
                {t("public.partnerPage.heroEyebrow")}
              </p>
              <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold leading-tight tracking-tight sm:text-[34px]">
                <span className="text-kd-primary">{t("public.partnerPage.heroTitleHighlight")}</span>{" "}
                <span>{t("public.partnerPage.heroTitleAfter")}</span>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-kd-text-muted sm:text-base">
                {t("public.partnerPage.heroSubtitle")}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button
                  asChild
                  className="h-11 rounded-lg bg-kd-primary px-5 font-semibold text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/30"
                >
                  <Link href="/teacher/register">
                    {t("public.partnerPage.ctaTeacher")}
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 rounded-lg border-kd-border bg-kd-surface px-5 font-semibold text-kd-text hover:border-kd-primary/40 hover:bg-kd-surface-alt hover:text-kd-primary focus-visible:border-kd-primary focus-visible:ring-kd-primary/30 dark:border-kd-border dark:bg-kd-surface dark:hover:bg-kd-surface-alt"
                >
                  <Link href="/contact?subject=teacher">{t("public.partnerPage.ctaContact")}</Link>
                </Button>
              </div>
            </div>

            <div>
              {/* eslint-disable-next-line @next/next/no-img-element -- remote marketing asset; not in next image allowlist */}
              <img
                src={HERO_IMG}
                alt={t("public.partnerPage.heroImageAlt")}
                width={960}
                height={720}
                loading="eager"
                decoding="async"
                className="aspect-video w-full rounded-xl object-cover"
              />
            </div>
          </div>
        </section>

        {/* Who this is for */}
        <section>
          <div className="max-w-2xl">
            <h2 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight sm:text-3xl">
              {t("public.partnerPage.audienceTitle")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-kd-text-muted sm:text-base">
              {t("public.partnerPage.audienceIntro")}
            </p>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {audience.map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-kd-border bg-kd-surface p-6 text-center shadow-2xs transition-colors hover:border-kd-primary/40"
              >
                <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-kd-surface-alt text-kd-primary">
                  {item.custom ? (
                    <LanguageMark className="text-kd-primary" />
                  ) : item.icon ? (
                    <item.icon className="size-6" strokeWidth={1.75} aria-hidden />
                  ) : null}
                </div>
                <h3 className="font-[family-name:var(--font-jakarta)] text-[15px] font-bold text-kd-text">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-kd-text-muted">{item.desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* What you can do */}
        <section className="rounded-2xl border border-kd-border bg-kd-surface-alt p-4 sm:p-7">
          <div className="grid items-center gap-5 lg:grid-cols-2 lg:gap-8">
            <div className="order-2 lg:order-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={FEATURE_IMG}
                alt={t("public.partnerPage.featuresImageAlt")}
                width={960}
                height={720}
                loading="lazy"
                decoding="async"
                className="aspect-video w-full rounded-xl object-cover"
              />
            </div>
            <div className="order-1 lg:order-2">
              <h2 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight sm:text-3xl">
                {t("public.partnerPage.featuresTitle")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-kd-text-muted sm:text-base">
                {t("public.partnerPage.featuresIntro")}
              </p>
              <ul className="mt-6 space-y-4">
                {features.map((feature) => (
                  <li key={feature.title} className="flex gap-3">
                    <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-kd-primary" aria-hidden />
                    <div>
                      <h3 className="font-[family-name:var(--font-jakarta)] text-[15px] font-bold text-kd-text">
                        {feature.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-kd-text-muted">{feature.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-2xl border border-kd-border bg-kd-surface-alt p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-[family-name:var(--font-jakarta)] text-[15px] font-bold text-kd-text">
                    {t("public.partnerPage.featureMaterialsTitle")}
                  </h3>
                  <span className="rounded-full bg-kd-primary px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-kd-primary-fg">
                    {t("public.partnerPage.comingSoon")}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-kd-text-muted">
                  {t("public.partnerPage.featureMaterialsDesc")}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How you earn */}
        <section>
          <div className="max-w-3xl">
            <h2 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight sm:text-3xl">
              {t("public.partnerPage.earnTitle")}
            </h2>
            <p className="mt-2 font-[family-name:var(--font-jakarta)] text-base font-semibold text-kd-primary sm:text-lg">
              {t("public.partnerPage.earnSystemTitle")}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-kd-text-muted sm:text-base">
              {t("public.partnerPage.earnIntro")}
            </p>
          </div>

          {/* 60 / 40 split */}
          <div className="mx-auto mt-5 grid max-w-3xl gap-4 sm:grid-cols-2">
            <article className="rounded-2xl border border-kd-border bg-kd-surface-alt p-5 text-center shadow-2xs">
              <p className="font-[family-name:var(--font-jakarta)] text-4xl font-bold tracking-tight text-kd-primary">
                {t("public.partnerPage.earnSplitTeacherValue")}
              </p>
              <h3 className="mt-2 font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-text">
                {t("public.partnerPage.earnSplitTeacherLabel")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-kd-text-muted">
                {t("public.partnerPage.earnSplitTeacherDesc")}
              </p>
            </article>
            <article className="rounded-2xl border border-kd-border bg-kd-surface p-5 text-center shadow-2xs">
              <p className="font-[family-name:var(--font-jakarta)] text-4xl font-bold tracking-tight text-kd-text">
                {t("public.partnerPage.earnSplitPlatformValue")}
              </p>
              <h3 className="mt-2 font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-text">
                {t("public.partnerPage.earnSplitPlatformLabel")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-kd-text-muted">
                {t("public.partnerPage.earnSplitPlatformDesc")}
              </p>
            </article>
          </div>

          {/* Formula */}
          <div className="mx-auto mt-5 max-w-3xl rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs sm:p-6">
            <h3 className="font-[family-name:var(--font-jakarta)] text-base font-bold text-kd-text">
              {t("public.partnerPage.earnFormulaTitle")}
            </h3>
            <div className="mt-4 overflow-x-auto rounded-xl bg-kd-surface-alt px-4 py-5 text-center">
              <p className="font-[family-name:var(--font-jakarta)] text-sm font-semibold text-kd-primary sm:text-base">
                {t("public.partnerPage.earnFormulaYourIncome")}
              </p>
              <p className="my-2 text-lg font-bold text-kd-text" aria-hidden>
                =
              </p>
              <div className="inline-flex flex-col items-center gap-1">
                <p className="max-w-xs text-xs font-medium leading-snug text-kd-primary sm:text-sm">
                  {t("public.partnerPage.earnFormulaYourAttempts")}
                </p>
                <span className="h-px w-full min-w-[12rem] bg-kd-border" aria-hidden />
                <p className="max-w-xs text-xs font-medium leading-snug text-kd-text-muted sm:text-sm">
                  {t("public.partnerPage.earnFormulaTotalAttempts")}
                </p>
              </div>
              <p className="mt-3 text-sm font-semibold text-kd-text">× {t("public.partnerPage.earnFormulaPool")}</p>
            </div>
          </div>

          <div className="mt-6 grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
            {/* Practical example */}
            <div className="space-y-4">
              <div>
                <h3 className="font-[family-name:var(--font-jakarta)] text-xl font-bold tracking-tight text-kd-text">
                  {t("public.partnerPage.earnExampleTitle")}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-kd-text-muted">
                  {t("public.partnerPage.earnExampleIntro")}
                </p>
              </div>

              <ul className="space-y-2.5 rounded-2xl border border-kd-border bg-kd-surface p-4">
                {[
                  {
                    label: t("public.partnerPage.earnExampleTotalLabel"),
                    value: t("public.partnerPage.earnExampleTotalValue"),
                  },
                  {
                    label: t("public.partnerPage.earnExamplePoolLabel"),
                    value: t("public.partnerPage.earnExamplePoolValue"),
                  },
                  {
                    label: t("public.partnerPage.earnExampleCommissionLabel"),
                    value: t("public.partnerPage.earnExampleCommissionValue"),
                  },
                ].map((row) => (
                  <li
                    key={row.label}
                    className="flex flex-wrap items-baseline justify-between gap-2 border-b border-kd-border pb-2.5 last:border-0 last:pb-0"
                  >
                    <span className="text-sm text-kd-text-muted">{row.label}</span>
                    <span className="font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-text">
                      {row.value}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="rounded-2xl border border-kd-border bg-kd-surface-alt p-4">
                <h4 className="font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-text">
                  {t("public.partnerPage.earnActivityTitle")}
                </h4>
                <ul className="mt-3 space-y-2 text-sm">
                  <li className="flex flex-wrap justify-between gap-2">
                    <span className="text-kd-text-muted">{t("public.partnerPage.earnActivityTotalLabel")}</span>
                    <span className="font-bold text-kd-text">{t("public.partnerPage.earnActivityTotalValue")}</span>
                  </li>
                  <li className="flex flex-wrap justify-between gap-2">
                    <span className="text-kd-text-muted">{t("public.partnerPage.earnActivityYoursLabel")}</span>
                    <span className="font-bold text-kd-primary">{t("public.partnerPage.earnActivityYoursValue")}</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-kd-border bg-kd-surface-alt px-5 py-4 text-kd-text">
                <p className="text-xs font-medium text-kd-text-muted">{t("public.partnerPage.earnCalcTitle")}</p>
                <p className="mt-1 font-[family-name:var(--font-jakarta)] text-sm font-semibold sm:text-base">
                  {t("public.partnerPage.earnCalcEquation")}
                </p>
                <p className="mt-3 font-[family-name:var(--font-jakarta)] text-3xl font-bold tracking-tight">
                  {t("public.partnerPage.earnCalcResultValue")}
                </p>
                <p className="text-xs text-kd-text-muted">{t("public.partnerPage.earnCalcResultLabel")}</p>
              </div>
            </div>

            <div className="space-y-4">
              <DashboardMockup
                alt={t("public.partnerPage.dashboardImageAlt")}
                earningsLabel={t("public.partnerPage.dashboardEarningsLabel")}
                earningsValue={t("public.partnerPage.dashboardEarningsValue")}
                viewsLabel={t("public.partnerPage.dashboardViewsLabel")}
                attemptsLabel={t("public.partnerPage.dashboardAttemptsLabel")}
              />

              <ol className="relative space-y-0 rounded-2xl border border-kd-border bg-kd-surface p-5">
                {steps.map((step, index) => (
                  <li key={step.n} className="relative flex gap-4 pb-6 last:pb-0">
                    {index < steps.length - 1 ? (
                      <span
                        aria-hidden
                        className="absolute left-[15px] top-9 h-[calc(100%-1.25rem)] w-0.5 bg-kd-border"
                      />
                    ) : null}
                    <span className="relative z-[1] flex size-8 shrink-0 items-center justify-center rounded-full bg-kd-primary font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-primary-fg">
                      {step.n}
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <h3 className="font-[family-name:var(--font-jakarta)] text-[15px] font-bold text-kd-text">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-kd-text-muted">{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Highlights */}
          <div className="mt-5 space-y-4">
            <article className="rounded-2xl border border-kd-border bg-kd-surface-alt p-5 sm:p-6">
              <h3 className="font-[family-name:var(--font-jakarta)] text-base font-bold text-kd-text">
                {t("public.partnerPage.earnHighlightTitle")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-kd-text sm:text-base">
                “{t("public.partnerPage.earnHighlightQuote")}”
              </p>
            </article>
            <div className="grid gap-4 md:grid-cols-2">
              <article className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs">
                <h3 className="font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-text sm:text-base">
                  {t("public.partnerPage.earnFairTitle")}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-kd-text-muted">
                  {t("public.partnerPage.earnFairDesc")}
                </p>
              </article>
              <article className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs">
                <h3 className="font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-text sm:text-base">
                  {t("public.partnerPage.earnGrowthTitle")}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-kd-text-muted">
                  {t("public.partnerPage.earnGrowthDesc")}
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Mid-page CTA banner */}
        <section>
          <div className="rounded-2xl border border-kd-border bg-kd-surface-alt p-5 text-center sm:p-8">
            <h2 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight text-kd-text sm:text-3xl">
              {t("public.partnerPage.bannerTitle")}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-kd-text-muted sm:text-base">
              {t("public.partnerPage.bannerSubtitle")}
            </p>
            <div className="mt-7 flex flex-col items-center gap-3">
              <Button
                asChild
                className="h-11 rounded-lg bg-kd-primary px-5 font-semibold text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/30"
              >
                <Link href="/teacher/register">
                  {t("public.partnerPage.ctaTeacher")}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Link
                href="/contact?subject=teacher"
                className="text-sm font-medium text-kd-primary underline underline-offset-4 hover:text-kd-primary-hover"
              >
                {t("public.partnerPage.bannerContact")}
              </Link>
            </div>
          </div>
        </section>

        {/* Elevate + form */}
        <section>
          <div className="max-w-3xl">
            <h2 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight sm:text-3xl">
              {t("public.partnerPage.elevateTitle")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-kd-text-muted sm:text-base">
              {t("public.partnerPage.elevateIntro")}
            </p>
            <p className="mt-3 rounded-xl border border-kd-border bg-kd-surface-alt px-4 py-3 text-sm font-medium leading-relaxed text-kd-text">
              {t("public.partnerPage.elevateCustomNote")}
            </p>
          </div>

          <div className="mt-8">
            <h3 className="font-[family-name:var(--font-jakarta)] text-lg font-bold text-kd-text sm:text-xl">
              {t("public.partnerPage.elevatePillarsTitle")}
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {elevatePillars.map((item) => (
                <article key={item.title} className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs">
                  <span className="mb-3 flex size-9 items-center justify-center rounded-full bg-kd-surface-alt text-kd-primary">
                    <Sparkles className="size-4" aria-hidden />
                  </span>
                  <h4 className="font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-text">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-kd-text-muted">{item.desc}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="mt-10">
            <h3 className="font-[family-name:var(--font-jakarta)] text-lg font-bold text-kd-text sm:text-xl">
              {t("public.partnerPage.elevateFeaturesTitle")}
            </h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {elevateFeatures.map((feature) => (
                <article
                  key={feature.title}
                  className="flex gap-3 rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs sm:p-5"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-kd-surface-alt text-kd-primary">
                    <feature.icon className="size-5" strokeWidth={1.75} aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h4 className="font-[family-name:var(--font-jakarta)] text-sm font-bold text-kd-text sm:text-[15px]">
                      {feature.title}
                    </h4>
                    <p className="mt-1 text-sm leading-relaxed text-kd-text-muted">{feature.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
            <div className="flex h-full flex-col justify-center rounded-2xl border border-kd-border bg-kd-surface-alt p-6 sm:p-8">
              <h3 className="font-[family-name:var(--font-jakarta)] text-lg font-bold leading-snug text-kd-text sm:text-xl">
                {t("public.partnerPage.elevateCtaTitle")}
              </h3>
              <Link
                href="/contact?subject=teacher"
                className="mt-5 inline-flex w-fit items-center gap-2 text-sm transition h-11 rounded-lg bg-kd-primary px-5 font-semibold text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/30"
              >
                <Phone className="size-4" aria-hidden />
                {t("public.partnerPage.elevateCtaContact")}
              </Link>
            </div>
            <PartnerInquiryForm />
          </div>
        </section>
      </main>
    </PublicQuizShell>
  );
}
