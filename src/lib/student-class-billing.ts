import type { useI18n } from "@/hooks/use-i18n";
import { formatMoneyMinor } from "@/lib/classes-api";
import type { StudentClassFeePlan, TuitionInvoiceStatus } from "@/types/classes";

export function isStudentClassFree(plan: StudentClassFeePlan | null | undefined) {
  return plan === null || (plan !== undefined && plan.amountMinor <= 0);
}

export function describeStudentClassFee(
  plan: StudentClassFeePlan | null | undefined,
  t: ReturnType<typeof useI18n>["t"],
) {
  if (plan === undefined) return null;
  if (!plan || isStudentClassFree(plan)) return t("courseUi.free");

  const interval = t(plan.frequency === "ONE_TIME" ? "studentClassUi.oneTime" : "studentClassUi.monthly");
  return `${formatMoneyMinor(plan.amountMinor, plan.currency)} · ${interval}`;
}

export const studentInvoiceStatusLabels: Record<TuitionInvoiceStatus, string> = {
  DRAFT: "classes.statusDraft",
  ISSUED: "classes.billing.statusIssued",
  PARTIALLY_PAID: "classes.billing.statusPartiallyPaid",
  PAID: "classes.billing.statusPaid",
  OVERDUE: "classes.billing.statusOverdue",
  VOIDED: "classes.billing.statusVoided",
  WAIVED: "classes.billing.statusWaived",
};
