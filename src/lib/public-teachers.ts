import { APP_CONFIG } from "@/config/app-config";
import type { FeaturedTeacher } from "@/types/featured-teacher";
import { mediaUrl } from "@/types/quiz";

interface PublicTeacherRecord {
  id: string;
  slug: string;
  displayName: string;
  isPublic: boolean;
  reviewStatus: string;
  title?: string | null;
  subject?: string | null;
  sideBannerUrl?: string | null;
  stats?: { studentsCount?: number };
}

export async function fetchPublicTeachers(): Promise<FeaturedTeacher[]> {
  try {
    const response = await fetch(`${APP_CONFIG.apiUrl}/public/teachers`, { cache: "no-store" });
    if (!response.ok) return [];

    const records: unknown = await response.json();
    if (!Array.isArray(records)) return [];

    return (records as PublicTeacherRecord[])
      .filter(
        (teacher) =>
          teacher?.isPublic === true &&
          teacher.reviewStatus === "Active" &&
          typeof teacher.displayName === "string" &&
          Boolean(teacher.displayName.trim()) &&
          typeof teacher.slug === "string" &&
          Boolean(teacher.slug.trim()),
      )
      .map((teacher) => ({
        id: teacher.id,
        name: teacher.displayName.trim(),
        slug: teacher.slug,
        photoUrl: teacher.sideBannerUrl?.startsWith("/uploads/")
          ? mediaUrl(teacher.sideBannerUrl, APP_CONFIG.apiUrl)
          : teacher.sideBannerUrl,
        designation: teacher.title,
        subject: teacher.subject,
        studentsCount: teacher.stats?.studentsCount,
      }));
  } catch {
    return [];
  }
}

