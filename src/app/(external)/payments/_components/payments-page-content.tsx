"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CreditCard,
  FileText,
  GraduationCap,
  Ticket,
  Wallet,
} from "lucide-react";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { PublicEmptyState } from "@/components/site/public-feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { deleteClientCookie, getClientCookie } from "@/lib/cookie.client";
import { formatCurrency } from "@/lib/utils";
import { localize, type LocalizedText, type SupportedLocale } from "@/types/quiz";

type PaymentMethod = "PayHere" | "Voucher" | "Slip" | "Subscription";

interface PaymentRow {
  id: string;
  method: PaymentMethod;
  status: string;
  amountLkr: number | null;
  title: LocalizedText | string | null;
  reference: string | null;
  createdAt: string;
}

interface MyPayments {
  lastPayment: PaymentRow | null;
  history: PaymentRow[];
  subscription: { active: boolean; expiresAt: string | null; startsAt: string | null };
}

const METHOD_ICON: Record<PaymentMethod, typeof CreditCard> = {
  PayHere: CreditCard,
  Voucher: Ticket,
  Slip: FileText,
  Subscription: CalendarClock,
};

const SUCCESS_STATUSES = new Set(["Paid", "Unlocked", "Approved", "Active"]);
const WARN_STATUSES = new Set(["Pending"]);

function StatusBadge({ status }: { status: string }) {
  if (SUCCESS_STATUSES.has(status)) {
    return <Badge className="border-kd-success/30 bg-kd-success/10 text-kd-success">{status}</Badge>;
  }
  if (WARN_STATUSES.has(status)) {
    return (
      <Badge className="border-amber-700/25 bg-amber-50 text-amber-800 dark:border-amber-300/30 dark:bg-amber-400/10 dark:text-amber-300">
        {status}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-kd-border text-kd-text-muted">
      {status}
    </Badge>
  );
}

function PaymentsPageInner() {
  const router = useRouter();
  const { locale, t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<MyPayments | null>(null);

  useEffect(() => {
    const token = getClientCookie("session_token");
    if (!token) {
      router.push("/login");
      return;
    }
    void (async () => {
      try {
        const res = await fetch(`${APP_CONFIG.apiUrl}/public/payments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          if (res.status === 401) {
            deleteClientCookie("session_token");
            router.push("/login");
            return;
          }
          throw new Error("Failed to load payments.");
        }
        setData(await res.json());
      } catch {
        setData({ lastPayment: null, history: [], subscription: { active: false, expiresAt: null, startsAt: null } });
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  if (loading || !data) {
    return (
      <PublicQuizShell>
        <main className="public-container flex-1 py-5 sm:py-7">
          <PublicContentSkeleton variant="form" className="mx-0 px-0 py-0" />
        </main>
      </PublicQuizShell>
    );
  }

  const money = (amount: number | null) =>
    amount == null ? "—" : formatCurrency(amount, { currency: "LKR", locale: "en-LK", noDecimals: true });

  return (
    <PublicQuizShell>
      <main className="public-container flex-1 py-5 sm:py-7">
        <header className="mb-5 flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-kd-surface-alt text-kd-primary">
            <Wallet className="size-5" />
          </div>
          <div>
            <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight text-kd-text sm:text-[34px]">
              {t("public.paymentsPage.title")}
            </h1>
            <p className="mt-0.5 text-sm text-kd-text-muted">{t("public.paymentsPage.subtitle")}</p>
          </div>
        </header>

        <div className="max-w-3xl space-y-4">
          <div className="rounded-2xl border border-kd-border bg-kd-surface-alt px-5 py-4 text-sm text-kd-text">
            {data.subscription.active && data.subscription.expiresAt ? (
              <p className="flex items-center gap-2 font-semibold text-kd-success">
                <BadgeCheck className="size-4.5 shrink-0" />
                {t("public.paymentsPage.subscriptionActive").replace(
                  "{date}",
                  new Date(data.subscription.expiresAt).toLocaleDateString(),
                )}
              </p>
            ) : (
              <p className="text-kd-text-muted">{t("public.paymentsPage.subscriptionInactive")}</p>
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-kd-success/10 text-kd-success">
                <GraduationCap className="size-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-kd-text">{t("public.paymentsPage.classTuitionTitle")}</h2>
                <p className="mt-0.5 text-xs text-kd-text-muted">{t("public.paymentsPage.classTuitionSubtitle")}</p>
              </div>
            </div>
            <Button
              asChild
              variant="outline"
              className="h-11 shrink-0 border-kd-border bg-kd-surface px-4 text-kd-text hover:border-kd-primary/40 hover:bg-kd-surface-alt hover:text-kd-primary dark:border-kd-border dark:bg-kd-surface dark:hover:bg-kd-surface-alt"
            >
              <Link href="/classes?tab=tuition">
                {t("classes.dashboard.tabTuition")}
                <ArrowRight className="ml-1.5 size-3.5" />
              </Link>
            </Button>
          </div>

          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-kd-text-muted">
              {t("public.paymentsPage.lastPayment")}
            </h2>
            {data.lastPayment ? (
              <PaymentCard row={data.lastPayment} locale={locale} money={money} highlight />
            ) : (
              <PublicEmptyState
                className="border-kd-border bg-kd-surface py-10 [&>p]:text-kd-text-muted [&>svg]:text-kd-primary [&_[data-slot=button]]:h-11 [&_[data-slot=button]]:bg-kd-primary [&_[data-slot=button]]:text-kd-primary-fg [&_[data-slot=button]]:hover:bg-kd-primary-hover"
                message={t("public.paymentsPage.noPayments")}
                ctaLabel={t("public.paymentsPage.browseQuizzes")}
                icon={Wallet}
              />
            )}
          </section>

          {data.history.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-kd-text-muted">
                {t("public.paymentsPage.historyTitle")}
              </h2>
              <div className="flex flex-col gap-3">
                {data.history.map((row) => (
                  <PaymentCard key={row.id} row={row} locale={locale} money={money} />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </PublicQuizShell>
  );
}

function PaymentCard({
  row,
  locale,
  money,
  highlight,
}: {
  row: PaymentRow;
  locale: SupportedLocale;
  money: (amount: number | null) => string;
  highlight?: boolean;
}) {
  const Icon = METHOD_ICON[row.method];
  return (
    <article
      className={`flex flex-col gap-3 rounded-2xl border bg-kd-surface p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between ${
        highlight ? "border-kd-primary/40" : "border-kd-border"
      }`}
    >
      <div className="flex items-start gap-3 sm:items-center">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-kd-surface-alt text-kd-primary">
          <Icon className="size-4.5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-kd-text">{row.title ? localize(row.title, locale) : row.method}</p>
          <p className="mt-0.5 text-xs text-kd-text-muted">
            {new Date(row.createdAt).toLocaleString()}
            {row.reference ? ` · ${row.reference}` : ""}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={row.status} />
        <p className="text-sm font-bold text-kd-text">{money(row.amountLkr)}</p>
      </div>
    </article>
  );
}

export function PaymentsPageContent() {
  return <PaymentsPageInner />;
}
