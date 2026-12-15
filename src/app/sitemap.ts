import type { MetadataRoute } from "next";

import { APP_CONFIG } from "@/config/app-config";
import { CHAUFFEUR_QUIZ_ID, getPublicQuizLanguageLinks } from "@/lib/public-quiz-locales";
import { type CatalogQuiz, fetchPublicCourseCatalog } from "@/lib/public-quizzes";
import { fetchPublicTeachers } from "@/lib/public-teachers";
import { absoluteUrl } from "@/lib/site-url";

type PublishedQuizRow = Pick<CatalogQuiz, "id" | "language" | "languages" | "title" | "description"> & {
  updatedAt?: string | null;
  course?: { id?: string | null; updatedAt?: string | null } | null;
};

const STATIC_PATHS: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/courses", changeFrequency: "daily", priority: 0.95 },
  { path: "/lms", changeFrequency: "weekly", priority: 0.9 },
  { path: "/quiz", changeFrequency: "daily", priority: 0.9 },
  { path: "/teachers", changeFrequency: "weekly", priority: 0.85 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
  { path: "/partner", changeFrequency: "monthly", priority: 0.6 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.6 },
  { path: "/referral", changeFrequency: "monthly", priority: 0.5 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
];

function parseDateOrNow(value: string | null | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

async function fetchPublishedQuizzes(): Promise<PublishedQuizRow[]> {
  try {
    const res = await fetch(`${APP_CONFIG.apiUrl}/public/quizzes`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    return Array.isArray(data) ? (data as PublishedQuizRow[]) : [];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map((entry) => ({
    url: absoluteUrl(entry.path),
    lastModified: now,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));

  const [quizzes, publicTeachers, publicCourses] = await Promise.all([
    fetchPublishedQuizzes(),
    fetchPublicTeachers(),
    fetchPublicCourseCatalog(),
  ]);

  const classEntries: MetadataRoute.Sitemap = publicCourses
    .filter((c) => Boolean(c.targetClass?.id))
    .map((c) => ({
      url: absoluteUrl(`/classes/${c.targetClass!.id}`),
      lastModified: parseDateOrNow(c.updatedAt ?? c.createdAt, now),
      changeFrequency: "daily" as const,
      priority: 0.9,
    }));

  const quizEntries: MetadataRoute.Sitemap = quizzes
    .filter((q) => typeof q.id === "string" && q.id.length > 0)
    .flatMap((q) => {
      const quizEntry = {
        url: absoluteUrl(`/quiz/${q.id}`),
        lastModified: parseDateOrNow(q.updatedAt, now),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      };
      if (q.id !== CHAUFFEUR_QUIZ_ID) return [quizEntry];

      const languageLinks = getPublicQuizLanguageLinks(q.id, q);
      const localizedEntries = [languageLinks.si, languageLinks.ta]
        .filter((path): path is string => Boolean(path))
        .map((path) => ({ ...quizEntry, url: absoluteUrl(path) }));

      return [quizEntry, ...localizedEntries];
    });

  const courseIds = new Set<string>();
  for (const q of quizzes) {
    const courseId = q.course?.id?.trim();
    if (courseId) courseIds.add(courseId);
  }

  const courseEntries: MetadataRoute.Sitemap = [...courseIds].map((courseId) => ({
    url: absoluteUrl(`/quiz/course/${courseId}`),
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: 0.85,
  }));

  const teacherEntries: MetadataRoute.Sitemap = publicTeachers.map((teacher) => ({
    url: absoluteUrl(`/t/${encodeURIComponent(teacher.slug)}`),
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.75,
  }));

  return [...staticEntries, ...classEntries, ...courseEntries, ...quizEntries, ...teacherEntries];
}
