import type { Metadata } from "next";

import { JsonLd } from "@/components/site/json-ld";
import { APP_CONFIG } from "@/config/app-config";
import { I18nProvider } from "@/hooks/use-i18n";
import { buildPageMetadata, jsonLdTeacherPage } from "@/lib/page-seo";
import { mediaUrl } from "@/types/quiz";

import { TeacherLandingPage } from "./_components/teacher-landing-page";

interface TeacherPageProps {
  params: Promise<{ slug: string }>;
}

type TeacherPublicMeta = {
  slug?: string;
  displayName?: string | null;
  title?: string | null;
  description?: string | null;
  aboutText?: string | null;
  sideBannerUrl?: string | null;
};

function resolvePublicImage(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (path.startsWith("/uploads/")) {
    return mediaUrl(path, APP_CONFIG.apiUrl) ?? undefined;
  }
  return path;
}

async function fetchTeacherMeta(slug: string): Promise<TeacherPublicMeta | null> {
  try {
    const res = await fetch(`${APP_CONFIG.apiUrl}/public/teachers/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as TeacherPublicMeta;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: TeacherPageProps): Promise<Metadata> {
  const { slug } = await params;
  const teacher = await fetchTeacherMeta(slug);
  const name = teacher?.displayName?.trim() || slug;
  const title = `${name} — Teacher`;
  const description =
    teacher?.description?.trim() ||
    teacher?.title?.trim() ||
    teacher?.aboutText?.trim() ||
    `Explore courses, classes, and practice quizzes from ${name} on ${APP_CONFIG.name}.`;
  const image = resolvePublicImage(teacher?.sideBannerUrl);

  return buildPageMetadata({
    title,
    description,
    path: `/t/${slug}`,
    image,
    ogType: "profile",
  });
}

export default async function TeacherPublicPage({ params }: TeacherPageProps) {
  const { slug } = await params;
  const teacher = await fetchTeacherMeta(slug);
  const name = teacher?.displayName?.trim() || slug;
  const description =
    teacher?.description?.trim() ||
    teacher?.title?.trim() ||
    teacher?.aboutText?.trim() ||
    `Explore courses, classes, and practice quizzes from ${name} on ${APP_CONFIG.name}.`;
  const image = resolvePublicImage(teacher?.sideBannerUrl);

  return (
    <I18nProvider>
      {teacher ? (
        <JsonLd
          data={jsonLdTeacherPage({
            name,
            description,
            path: `/t/${slug}`,
            image,
            jobTitle: teacher.title,
          })}
        />
      ) : null}
      <TeacherLandingPage slug={slug} initialTeacher={teacher as any} />
    </I18nProvider>
  );
}
