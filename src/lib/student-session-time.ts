import type { Locale } from "@/lib/i18n";

export const STUDENT_SESSION_TIME_ZONE = "Asia/Colombo";

const dateKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: STUDENT_SESSION_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getColomboDateKey(date: Date): string {
  const parts = dateKey.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  return `${year}-${month}-${day}`;
}

export function createStudentSessionFormatters(locale: Locale) {
  const language = `${locale}-LK`;
  const timeZone = STUDENT_SESSION_TIME_ZONE;
  const date = new Intl.DateTimeFormat(language, { dateStyle: "full", timeZone });
  const day = new Intl.DateTimeFormat(language, { day: "2-digit", timeZone });
  const weekday = new Intl.DateTimeFormat(language, { weekday: "short", timeZone });
  const month = new Intl.DateTimeFormat(language, { month: "short", timeZone });
  const monthYear = new Intl.DateTimeFormat(language, { month: "long", year: "numeric", timeZone });
  const time = new Intl.DateTimeFormat(language, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone });
  const shortDate = new Intl.DateTimeFormat(language, { day: "numeric", month: "short", timeZone });
  const relativeDate = new Intl.RelativeTimeFormat(language, { numeric: "auto" });

  return {
    date,
    day,
    weekday,
    month,
    monthYear,
    relativeDate,
    timeRange(start: Date, end: Date) {
      const endDate = getColomboDateKey(start) === getColomboDateKey(end) ? "" : ` (${shortDate.format(end)})`;
      return `${time.format(start)} – ${time.format(end)}${endDate}`;
    },
  };
}
