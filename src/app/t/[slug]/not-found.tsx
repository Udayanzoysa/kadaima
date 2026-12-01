import Link from "next/link";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { UiText } from "@/components/i18n/ui-text";

export default function TeacherNotFound() {
  return (
    <PublicQuizShell>
      <main className="public-container flex-1 py-8">
        <div className="rounded-2xl border border-kd-border bg-kd-surface p-6 text-center sm:p-8">
          <h1 className="font-heading text-xl font-bold text-kd-text"><UiText id="teacherDirectory.unavailableTitle" /></h1>
          <p className="mt-2 text-sm text-kd-text-muted"><UiText id="teacherDirectory.unavailableDescription" /></p>
          <Link href="/teachers" className="mt-4 inline-flex text-sm font-semibold text-kd-primary hover:underline">
            <UiText id="teacherDirectory.profiles" />
          </Link>
        </div>
      </main>
    </PublicQuizShell>
  );
}
