import Link from "next/link";

import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { Metadata } from "next";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { JsonLd } from "@/components/site/json-ld";
import { APP_CONFIG } from "@/config/app-config";
import { buildPageMetadata, jsonLdFaqPage, jsonLdLmsPage } from "@/lib/page-seo";

const title = "Kadaima Classroom LMS | Online Tuition & Quiz Platform Sri Lanka";
const description =
  "Complete Sri Lankan Learning Management System (LMS) for tuition teachers, institutes, and students. Manage online batches, timetables, attendance, lessons, quizzes, and PayHere tuition billing.";

export const metadata: Metadata = buildPageMetadata({
  title,
  description,
  path: "/lms",
  absoluteTitle: true,
  keywords: [
    "Kadaima LMS",
    "Sri Lanka LMS",
    "online tuition management system Sri Lanka",
    "classroom LMS Sri Lanka",
    "online exam and quiz platform",
    "tuition attendance and fee tracking",
  ],
});

const LMS_FEATURES = [
  {
    icon: Users,
    title: "Class Batches & Student Roster",
    description:
      "Organize O/L, A/L, Scholarship, and subject batches with invite links, capacity limits, and co-teacher permissions.",
  },
  {
    icon: CalendarDays,
    title: "Weekly Schedules & Student Timetable",
    description:
      "Publish recurring class schedules and live sessions that automatically appear in each enrolled student’s personal timetable.",
  },
  {
    icon: BookOpen,
    title: "Protected Lessons & Assigned Quizzes",
    description:
      "Share lesson notes, PDFs, and timed MCQ quizzes exclusively with enrolled students using secure authenticated delivery.",
  },
  {
    icon: ClipboardCheck,
    title: "Session Attendance Tracking",
    description:
      "Mark present, absent, or late attendance per class session with full audit history and lock controls.",
  },
  {
    icon: CreditCard,
    title: "Monthly Tuition Billing & PayHere",
    description:
      "Generate monthly tuition invoices in LKR, accept PayHere online payments or bank slips, and issue instant digital receipts.",
  },
  {
    icon: ShieldCheck,
    title: "Trilingual Support (EN / SI / TA)",
    description:
      "Built for Sri Lankan learners with full support for English, Sinhala, and Tamil quizzes, teacher storefronts, and alerts.",
  },
];

const LMS_FAQS = [
  {
    question: "What is Kadaima Classroom LMS?",
    answer:
      "Kadaima Classroom LMS is a Sri Lankan online learning management system combining tuition batch management, timetables, attendance, protected lesson materials, online quizzes, and monthly tuition billing in one platform.",
  },
  {
    question: "Can Sri Lankan tuition teachers accept PayHere and bank slips?",
    answer:
      "Yes. Teachers and institutes can generate monthly tuition invoices in LKR and accept both PayHere online payments and manual bank-slip uploads with automatic receipt generation.",
  },
  {
    question: "Does Kadaima LMS support Sinhala, Tamil, and English medium classes?",
    answer: "Yes. Teachers can publish courses, quizzes, and public teacher profiles in Sinhala, Tamil, and English.",
  },
];

export default function LmsOverviewPage() {
  return (
    <>
      <JsonLd data={[...jsonLdLmsPage({ siteName: APP_CONFIG.name, description }), jsonLdFaqPage(LMS_FAQS)]} />
      <PublicQuizShell>
        <main className="public-container flex-1 space-y-6 py-5 sm:space-y-8 sm:py-7">
          <section className="relative overflow-hidden rounded-2xl border border-kd-border bg-kd-surface-alt p-5 sm:p-8">
            <div className="max-w-3xl space-y-4">
              <span className="text-xs font-bold tracking-widest text-kd-primary uppercase">
                Sri Lanka Classroom LMS
              </span>
              <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold leading-tight tracking-tight text-kd-text sm:text-[34px]">
                All-in-One <span className="text-kd-primary">Learning Management System</span> for Sri Lankan Classes
                &amp; Quizzes
              </h1>
              <p className="text-sm leading-relaxed text-kd-text-muted sm:text-base">
                Run online tuition batches, publish Grade 5 Scholarship, G.C.E. O/L, and A/L practice quizzes, track
                attendance, and automate monthly LKR tuition billing — all inside Kadaima LMS.
              </p>
              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                <Link
                  href="/teacher/register"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/30 px-5 text-sm font-semibold transition"
                >
                  <span>Start Teaching on Kadaima</span>
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/quiz"
                  className="inline-flex h-11 items-center justify-center gap-2 border rounded-lg border-kd-border bg-kd-surface text-kd-text hover:border-kd-primary/40 hover:bg-kd-surface-alt hover:text-kd-primary focus-visible:border-kd-primary focus-visible:ring-kd-primary/30 px-5 text-sm font-semibold transition"
                >
                  <span>Browse Practice Quizzes</span>
                </Link>
              </div>
            </div>
          </section>

          <section aria-labelledby="lms-features-heading">
            <h2
              id="lms-features-heading"
              className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-kd-text"
            >
              Built for Tuition Teachers, Institutes &amp; Students
            </h2>
            <p className="mt-1 text-sm text-kd-text-muted">
              Everything required to teach online in Sri Lanka without juggling separate spreadsheets, chat groups, and
              exam tools.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {LMS_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <article
                    key={feat.title}
                    className="rounded-2xl border border-kd-border bg-kd-surface p-5 shadow-2xs"
                  >
                    <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-kd-surface-alt text-kd-primary">
                      <Icon className="size-5" />
                    </div>
                    <h3 className="font-[family-name:var(--font-jakarta)] text-base font-bold text-kd-text">
                      {feat.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-kd-text-muted">{feat.description}</p>
                  </article>
                );
              })}
            </div>
          </section>

          <section
            className="rounded-2xl border border-kd-border bg-kd-surface p-6 sm:p-8"
            aria-labelledby="lms-faq-heading"
          >
            <h2
              id="lms-faq-heading"
              className="font-[family-name:var(--font-jakarta)] text-xl font-bold text-kd-text sm:text-2xl"
            >
              Kadaima LMS — Frequently Asked Questions
            </h2>
            <div className="mt-5 space-y-5">
              {LMS_FAQS.map((item) => (
                <div key={item.question} className="border-b border-kd-border pb-4 last:border-b-0 last:pb-0">
                  <h3 className="flex items-start gap-2 text-base font-semibold text-kd-text">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-kd-primary" />
                    <span>{item.question}</span>
                  </h3>
                  <p className="mt-1.5 pl-6 text-sm leading-relaxed text-kd-text-muted">{item.answer}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      </PublicQuizShell>
    </>
  );
}
