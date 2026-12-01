import type { Metadata } from "next";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { JsonLd } from "@/components/site/json-ld";
import { APP_CONFIG } from "@/config/app-config";
import { buildPageMetadata, jsonLdCollectionPage } from "@/lib/page-seo";
import { fetchPublicTeachers } from "@/lib/public-teachers";

import { TeachersDirectory } from "./_components/teachers-directory";

const title = "Verified Teachers & Online Classes";
const description = `Discover experienced Sri Lankan teachers on ${APP_CONFIG.name} LMS for Mathematics, Science, English, Grade 5 Scholarship, G.C.E. O/L, and A/L classes and quizzes.`;

export const metadata: Metadata = buildPageMetadata({
  title,
  description,
  path: "/teachers",
  keywords: ["Sri Lanka online teachers", "O/L teachers Sri Lanka", "A/L tuition teachers", "Kadaima teachers"],
});

export default async function TeachersDirectoryPage() {
  const teachers = await fetchPublicTeachers();

  return (
    <>
      <JsonLd
        data={jsonLdCollectionPage({
          name: title,
          description,
          path: "/teachers",
          siteName: APP_CONFIG.name,
          breadcrumbs: [
            { name: "Home", path: "/" },
            { name: "Teachers", path: "/teachers" },
          ],
          items: teachers.map((teacher) => ({
            name: teacher.name,
            path: `/t/${teacher.slug}`,
          })),
        })}
      />
      <PublicQuizShell>
        <TeachersDirectory teachers={teachers} />
      </PublicQuizShell>
    </>
  );
}
