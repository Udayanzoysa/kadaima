"use client";

import { useCallback, useEffect, useState } from "react";

import { ArrowDown, ArrowUp, ImagePlus, LayoutTemplate, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { APP_CONFIG } from "@/config/app-config";
import { getClientCookie } from "@/lib/cookie.client";
import { mediaUrl } from "@/types/quiz";

type Localized = { en: string; si: string; ta: string };

type CategoryRow = {
  courseId: string;
  visible: boolean;
  sortOrder: number;
  maxQuizzes: number;
  quizIds: string[];
};

type FeaturedCourseRow = {
  courseId: string;
  classId: string | null;
  visible: boolean;
  sortOrder: number;
};

type AvailableCourse = {
  id: string;
  title: { en?: string; si?: string; ta?: string } | string;
  publishedQuizCount: number;
  kind: string;
  quizzes: Array<{ id: string; title: { en?: string } | string }>;
};

type PublishableCourse = {
  id: string;
  title: { en?: string; si?: string; ta?: string } | string;
  modulesCount: number;
  publishedQuizCount: number;
  studentsCount: number;
  teacherName?: string | null;
  classBatches: Array<{
    id: string;
    title: { en?: string; si?: string; ta?: string } | string;
    grade?: string | null;
    subject?: string | null;
  }>;
};

type HomepageForm = {
  hero: {
    badge: Localized;
    title: Localized;
    description: Localized;
    showSecondaryCta: boolean;
    imageUrl: string | null;
  };
  middleBanner: {
    enabled: boolean;
    imageUrl: string | null;
    badge: Localized;
    title: Localized;
    description: Localized;
    ctaLabel: Localized;
    ctaHref: string;
  };
  maxFeaturedCourses: number;
  featuredCourses: FeaturedCourseRow[];
  showQuizQuickLinks: boolean;
  maxCategories: number;
  categories: CategoryRow[];
  promoSection: {
    enabled: boolean;
    badge: Localized;
    title: Localized;
    description: Localized;
    ctaLabel: Localized;
    ctaHref: string;
  };
};

const emptyLoc = (): Localized => ({ en: "", si: "", ta: "" });

const EMPTY: HomepageForm = {
  hero: {
    badge: emptyLoc(),
    title: emptyLoc(),
    description: emptyLoc(),
    showSecondaryCta: true,
    imageUrl: null,
  },
  middleBanner: {
    enabled: false,
    imageUrl: null,
    badge: emptyLoc(),
    title: emptyLoc(),
    description: emptyLoc(),
    ctaLabel: emptyLoc(),
    ctaHref: "/classes",
  },
  maxFeaturedCourses: 6,
  featuredCourses: [],
  showQuizQuickLinks: true,
  maxCategories: 3,
  categories: [],
  promoSection: {
    enabled: false,
    badge: emptyLoc(),
    title: emptyLoc(),
    description: emptyLoc(),
    ctaLabel: emptyLoc(),
    ctaHref: "/partner",
  },
};

function localizedText(value: { en?: string; si?: string; ta?: string } | string | undefined, fallback = "Untitled"): string {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  return value.en || value.si || value.ta || fallback;
}

function resolveHomepageImage(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/uploads/")) return mediaUrl(path, APP_CONFIG.apiUrl);
  return path;
}

function LocalizedFields({
  label,
  value,
  onChange,
  multiline,
}: {
  label: string;
  value: Localized;
  onChange: (next: Localized) => void;
  multiline?: boolean;
}) {
  const FieldInput = multiline ? Textarea : Input;
  return (
    <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
      <p className="font-medium text-sm">{label}</p>
      {(["en", "si", "ta"] as const).map((loc) => (
        <Field key={loc} className="gap-1">
          <FieldLabel className="text-muted-foreground text-xs uppercase">{loc}</FieldLabel>
          <FieldInput
            value={value[loc]}
            onChange={(e) => onChange({ ...value, [loc]: e.target.value })}
            className={multiline ? "min-h-[64px]" : undefined}
          />
        </Field>
      ))}
    </div>
  );
}

export function HomepageSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<"hero" | "middle" | null>(null);
  const [form, setForm] = useState<HomepageForm>(EMPTY);
  const [availableCourses, setAvailableCourses] = useState<AvailableCourse[]>([]);
  const [publishableCourses, setPublishableCourses] = useState<PublishableCourse[]>([]);

  const load = useCallback(async () => {
    const token = getClientCookie("session_token");
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`${APP_CONFIG.apiUrl}/settings/homepage`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Could not load homepage settings");
      const data = await res.json();
      setAvailableCourses(data.availableCourses ?? []);
      setPublishableCourses(data.publishableCourses ?? []);
      setForm({
        hero: {
          badge: { ...emptyLoc(), ...data.hero?.badge },
          title: { ...emptyLoc(), ...data.hero?.title },
          description: { ...emptyLoc(), ...data.hero?.description },
          showSecondaryCta: data.hero?.showSecondaryCta !== false,
          imageUrl: data.hero?.imageUrl || null,
        },
        middleBanner: {
          enabled: Boolean(data.middleBanner?.enabled),
          imageUrl: data.middleBanner?.imageUrl || null,
          badge: { ...emptyLoc(), ...data.middleBanner?.badge },
          title: { ...emptyLoc(), ...data.middleBanner?.title },
          description: { ...emptyLoc(), ...data.middleBanner?.description },
          ctaLabel: { ...emptyLoc(), ...data.middleBanner?.ctaLabel },
          ctaHref: data.middleBanner?.ctaHref || "/classes",
        },
        maxFeaturedCourses: data.maxFeaturedCourses ?? 6,
        featuredCourses: Array.isArray(data.featuredCourses)
          ? data.featuredCourses.map((c: FeaturedCourseRow, i: number) => ({
              courseId: c.courseId,
              classId: c.classId || null,
              visible: c.visible !== false,
              sortOrder: c.sortOrder ?? i,
            }))
          : [],
        showQuizQuickLinks: data.showQuizQuickLinks !== false,
        maxCategories: data.maxCategories ?? 3,
        categories: Array.isArray(data.categories)
          ? data.categories.map((c: CategoryRow, i: number) => ({
              courseId: c.courseId,
              visible: c.visible !== false,
              sortOrder: c.sortOrder ?? i,
              maxQuizzes: c.maxQuizzes ?? 6,
              quizIds: Array.isArray(c.quizIds) ? c.quizIds : [],
            }))
          : [],
        promoSection: {
          enabled: Boolean(data.promoSection?.enabled),
          badge: { ...emptyLoc(), ...data.promoSection?.badge },
          title: { ...emptyLoc(), ...data.promoSection?.title },
          description: { ...emptyLoc(), ...data.promoSection?.description },
          ctaLabel: { ...emptyLoc(), ...data.promoSection?.ctaLabel },
          ctaHref: data.promoSection?.ctaHref || "/partner",
        },
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load homepage settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const uploadBanner = async (file: File, target: "hero" | "middle") => {
    const token = getClientCookie("session_token");
    if (!token) return;
    setUploadingTarget(target);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`${APP_CONFIG.apiUrl}/settings/homepage/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.message || "Image upload failed");
      if (target === "hero") {
        setForm((p) => ({ ...p, hero: { ...p.hero, imageUrl: data.url } }));
      } else {
        setForm((p) => ({ ...p, middleBanner: { ...p.middleBanner, imageUrl: data.url } }));
      }
      toast.success("Banner image uploaded — click Save homepage to publish");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingTarget(null);
    }
  };

  const moveFeaturedCourse = (index: number, dir: -1 | 1) => {
    setForm((prev) => {
      const next = [...prev.featuredCourses];
      const j = index + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[index], next[j]] = [next[j], next[index]];
      return {
        ...prev,
        featuredCourses: next.map((c, i) => ({ ...c, sortOrder: i })),
      };
    });
  };

  const addAllPublishableCourses = () => {
    setForm((prev) => {
      const existing = new Set(prev.featuredCourses.map((c) => c.courseId));
      const extras = publishableCourses
        .filter((c) => !existing.has(c.id))
        .map((c, i) => ({
          courseId: c.id,
          classId: c.classBatches[0]?.id ?? null,
          visible: true,
          sortOrder: prev.featuredCourses.length + i,
        }));
      return {
        ...prev,
        featuredCourses: [...prev.featuredCourses, ...extras].map((c, i) => ({ ...c, sortOrder: i })),
      };
    });
  };

  const moveCategory = (index: number, dir: -1 | 1) => {
    setForm((prev) => {
      const next = [...prev.categories];
      const j = index + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[index], next[j]] = [next[j], next[index]];
      return {
        ...prev,
        categories: next.map((c, i) => ({ ...c, sortOrder: i })),
      };
    });
  };

  const addMissingCourses = () => {
    setForm((prev) => {
      const have = new Set(prev.categories.map((c) => c.courseId));
      const extras = availableCourses
        .filter((c) => !have.has(c.id))
        .map((c, i) => ({
          courseId: c.id,
          visible: c.kind !== "scholarship",
          sortOrder: prev.categories.length + i,
          maxQuizzes: 6,
          quizIds: [] as string[],
        }));
      return {
        ...prev,
        categories: [...prev.categories, ...extras].map((c, i) => ({ ...c, sortOrder: i })),
      };
    });
  };

  const save = async () => {
    const token = getClientCookie("session_token");
    if (!token) return;
    setSaving(true);
    try {
      const res = await fetch(`${APP_CONFIG.apiUrl}/settings/homepage`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          hero: form.hero,
          middleBanner: form.middleBanner,
          maxFeaturedCourses: form.maxFeaturedCourses,
          featuredCourses: form.featuredCourses.map((c, i) => ({ ...c, sortOrder: i })),
          showQuizQuickLinks: form.showQuizQuickLinks,
          maxCategories: form.maxCategories,
          categories: form.categories.map((c, i) => ({ ...c, sortOrder: i })),
          promoSection: form.promoSection,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Could not save");
      }
      toast.success("Homepage settings saved");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center gap-2 text-muted-foreground">
        <Spinner className="size-6" />
        <span className="text-sm">Loading homepage settings…</span>
      </div>
    );
  }

  const heroPreview = resolveHomepageImage(form.hero.imageUrl);
  const middlePreview = resolveHomepageImage(form.middleBanner.imageUrl);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="border-border bg-card">
        <CardHeader className="space-y-1.5 p-6">
          <CardTitle className="flex items-center gap-2 font-semibold text-xl">
            <LayoutTemplate className="size-5" />
            Homepage layout
          </CardTitle>
          <CardDescription>
            Customize the main page Hero Banner, Middle Banner, and which Courses appear on the homepage (clicking a
            course opens its linked Class &amp; Course overview).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8 p-6">
          {/* HERO SECTION */}
          <section className="space-y-3">
            <h3 className="font-semibold text-sm">Hero banner</h3>
            <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
              <p className="font-medium text-sm">Hero image (optional)</p>
              <p className="text-muted-foreground text-xs">
                Leave empty to show the default student portrait (`/media/hero/kadaima-student.webp`).
              </p>
              {heroPreview ? (
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={heroPreview} alt="Hero banner" className="h-20 w-32 rounded-lg border object-cover" />
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setForm((p) => ({ ...p, hero: { ...p.hero, imageUrl: null } }))}
                  >
                    <Trash2 className="mr-1 size-3.5" />
                    Use default image
                  </Button>
                </div>
              ) : null}
              <div className="flex items-center gap-2">
                <Input
                  type="file"
                  accept="image/*"
                  disabled={uploadingTarget === "hero"}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadBanner(f, "hero");
                    e.target.value = "";
                  }}
                />
                {uploadingTarget === "hero" ? <Spinner className="size-4" /> : <ImagePlus className="size-4 text-muted-foreground" />}
              </div>
            </div>

            <LocalizedFields
              label="Badge"
              value={form.hero.badge}
              onChange={(badge) => setForm((p) => ({ ...p, hero: { ...p.hero, badge } }))}
            />
            <LocalizedFields
              label="Title"
              value={form.hero.title}
              onChange={(title) => setForm((p) => ({ ...p, hero: { ...p.hero, title } }))}
            />
            <LocalizedFields
              label="Description"
              value={form.hero.description}
              onChange={(description) => setForm((p) => ({ ...p, hero: { ...p.hero, description } }))}
              multiline
            />
            <div className="flex items-center gap-2">
              <Checkbox
                id="show-secondary-cta"
                checked={form.hero.showSecondaryCta}
                onCheckedChange={(v) =>
                  setForm((p) => ({
                    ...p,
                    hero: { ...p.hero, showSecondaryCta: Boolean(v) },
                  }))
                }
              />
              <label htmlFor="show-secondary-cta" className="text-sm">
                Show “Practice Quizzes” button linking to /quiz
              </label>
            </div>
          </section>

          {/* MIDDLE BANNER */}
          <section className="space-y-3 border-t border-border pt-6">
            <div className="flex items-center gap-2">
              <Checkbox
                id="middle-banner-enabled"
                checked={form.middleBanner.enabled}
                onCheckedChange={(v) =>
                  setForm((p) => ({
                    ...p,
                    middleBanner: { ...p.middleBanner, enabled: Boolean(v) },
                  }))
                }
              />
              <label htmlFor="middle-banner-enabled" className="font-semibold text-sm">
                Show Middle Banner below Hero
              </label>
            </div>

            {form.middleBanner.enabled ? (
              <div className="space-y-3">
                <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
                  <p className="font-medium text-sm">Middle banner image</p>
                  {middlePreview ? (
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={middlePreview} alt="Middle banner" className="h-20 w-40 rounded-lg border object-cover" />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setForm((p) => ({ ...p, middleBanner: { ...p.middleBanner, imageUrl: null } }))
                        }
                      >
                        <Trash2 className="mr-1 size-3.5" />
                        Remove image
                      </Button>
                    </div>
                  ) : null}
                  <Input
                    type="file"
                    accept="image/*"
                    disabled={uploadingTarget === "middle"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadBanner(f, "middle");
                      e.target.value = "";
                    }}
                  />
                </div>

                <LocalizedFields
                  label="Middle banner badge (optional)"
                  value={form.middleBanner.badge}
                  onChange={(badge) =>
                    setForm((p) => ({ ...p, middleBanner: { ...p.middleBanner, badge } }))
                  }
                />
                <LocalizedFields
                  label="Middle banner title (optional for image-only banner)"
                  value={form.middleBanner.title}
                  onChange={(title) =>
                    setForm((p) => ({ ...p, middleBanner: { ...p.middleBanner, title } }))
                  }
                />
                <LocalizedFields
                  label="Middle banner description"
                  value={form.middleBanner.description}
                  onChange={(description) =>
                    setForm((p) => ({ ...p, middleBanner: { ...p.middleBanner, description } }))
                  }
                  multiline
                />
                <LocalizedFields
                  label="CTA label"
                  value={form.middleBanner.ctaLabel}
                  onChange={(ctaLabel) =>
                    setForm((p) => ({ ...p, middleBanner: { ...p.middleBanner, ctaLabel } }))
                  }
                />
                <Field className="gap-1.5">
                  <FieldLabel>Target URL</FieldLabel>
                  <Input
                    value={form.middleBanner.ctaHref}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        middleBanner: { ...p.middleBanner, ctaHref: e.target.value },
                      }))
                    }
                    placeholder="/classes"
                  />
                </Field>
              </div>
            ) : null}
          </section>

          {/* FEATURED COURSES ON HOME */}
          <section className="space-y-3 border-t border-border pt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-semibold text-sm">Courses shown on main page</h3>
                <p className="text-muted-foreground text-xs">
                  Select which Published courses appear on `/`, their display order, and which Class page opens when clicked.
                  If empty, the latest Published courses show automatically.
                </p>
              </div>
              <Field className="w-36 gap-1">
                <FieldLabel>Max courses</FieldLabel>
                <Input
                  type="number"
                  min={1}
                  max={24}
                  value={form.maxFeaturedCourses}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      maxFeaturedCourses: Math.max(1, Number(e.target.value) || 6),
                    }))
                  }
                />
              </Field>
            </div>

            <div className="space-y-2">
              {form.featuredCourses.map((row, index) => {
                const course = publishableCourses.find((c) => c.id === row.courseId);
                const batches = course?.classBatches ?? [];
                return (
                  <div key={row.courseId} className="space-y-2 rounded-xl border border-border bg-muted/10 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="size-8"
                          onClick={() => moveFeaturedCourse(index, -1)}
                          disabled={index === 0}
                        >
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="size-8"
                          onClick={() => moveFeaturedCourse(index, 1)}
                          disabled={index === form.featuredCourses.length - 1}
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-sm">
                          {course ? localizedText(course.title) : row.courseId}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {course?.studentsCount ?? 0} students · {course?.modulesCount ?? 0} modules ·{" "}
                          {batches.length} published {batches.length === 1 ? "class" : "classes"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`fc-vis-${row.courseId}`}
                          checked={row.visible}
                          onCheckedChange={(v) =>
                            setForm((p) => ({
                              ...p,
                              featuredCourses: p.featuredCourses.map((c) =>
                                c.courseId === row.courseId ? { ...c, visible: Boolean(v) } : c,
                              ),
                            }))
                          }
                        />
                        <label htmlFor={`fc-vis-${row.courseId}`} className="text-xs">
                          Show
                        </label>
                      </div>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-8 text-destructive"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            featuredCourses: p.featuredCourses.filter((c) => c.courseId !== row.courseId),
                          }))
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>

                    {batches.length > 0 ? (
                      <Field className="gap-1">
                        <FieldLabel className="text-xs">Target Class on Click</FieldLabel>
                        <Select
                          value={row.classId || batches[0]!.id}
                          onValueChange={(val) =>
                            setForm((p) => ({
                              ...p,
                              featuredCourses: p.featuredCourses.map((c) =>
                                c.courseId === row.courseId ? { ...c, classId: val } : c,
                              ),
                            }))
                          }
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {batches.map((b) => (
                              <SelectItem key={b.id} value={b.id}>
                                {localizedText(b.title)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                    ) : (
                      <p className="text-amber-700 text-xs">
                        No published class linked yet — clicking this course will open its quizzes page.
                      </p>
                    )}
                  </div>
                );
              })}

              <Button type="button" size="sm" variant="outline" onClick={addAllPublishableCourses}>
                <Plus className="mr-1.5 size-3.5" />
                Load all published courses
              </Button>
            </div>
          </section>

          {/* SEO QUIZ QUICK LINKS */}
          <section className="space-y-2 border-t border-border pt-6">
            <div className="flex items-start gap-2.5">
              <Checkbox
                id="seo-quiz-links"
                checked={form.showQuizQuickLinks}
                onCheckedChange={(v) => setForm((p) => ({ ...p, showQuizQuickLinks: Boolean(v) }))}
              />
              <div>
                <label htmlFor="seo-quiz-links" className="font-semibold text-sm">
                  Show Practice Quiz &amp; Exam Portal SEO links on homepage
                </label>
                <p className="text-muted-foreground text-xs">
                  Recommended ON — keeps lightweight crawlable links from `/` to Driving Licence Examination (Sri Lanka),
                  O/L, A/L, and `/quiz` to preserve Google SEO authority without showing heavy quiz cards.
                </p>
              </div>
            </div>
          </section>

          {/* LEGACY / /QUIZ CATEGORIES */}
          <section className="space-y-3 border-t border-border pt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-semibold text-sm">Quiz catalog categories</h3>
                <p className="text-muted-foreground text-xs">
                  Used on `/quiz` catalog ordering and section limits.
                </p>
              </div>
              <Field className="w-36 gap-1">
                <FieldLabel>Max categories</FieldLabel>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={form.maxCategories}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      maxCategories: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                />
              </Field>
            </div>

            <div className="space-y-2">
              {form.categories.map((row, index) => {
                const course = availableCourses.find((c) => c.id === row.courseId);
                return (
                  <div key={row.courseId} className="space-y-2 rounded-xl border border-border bg-muted/10 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="size-8"
                          onClick={() => moveCategory(index, -1)}
                          disabled={index === 0}
                        >
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="size-8"
                          onClick={() => moveCategory(index, 1)}
                          disabled={index === form.categories.length - 1}
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-sm">
                          {course ? localizedText(course.title) : row.courseId}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {course?.kind ?? "?"} · {course?.publishedQuizCount ?? 0} published quizzes
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`vis-${row.courseId}`}
                          checked={row.visible}
                          onCheckedChange={(v) =>
                            setForm((p) => ({
                              ...p,
                              categories: p.categories.map((c) =>
                                c.courseId === row.courseId ? { ...c, visible: Boolean(v) } : c,
                              ),
                            }))
                          }
                        />
                        <label htmlFor={`vis-${row.courseId}`} className="text-xs">
                          Visible
                        </label>
                      </div>
                      <Field className="w-24 gap-0.5">
                        <FieldLabel className="text-[11px] text-muted-foreground">Max quizzes</FieldLabel>
                        <Input
                          type="number"
                          min={1}
                          max={48}
                          value={row.maxQuizzes}
                          onChange={(e) => {
                            const n = Math.max(1, Math.min(48, Number(e.target.value) || 6));
                            setForm((p) => ({
                              ...p,
                              categories: p.categories.map((c) =>
                                c.courseId === row.courseId ? { ...c, maxQuizzes: n } : c,
                              ),
                            }));
                          }}
                        />
                      </Field>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-8 text-destructive"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            categories: p.categories.filter((c) => c.courseId !== row.courseId),
                          }))
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}

              <Button type="button" size="sm" variant="outline" onClick={addMissingCourses}>
                <Plus className="mr-1.5 size-3.5" />
                Add missing quiz courses
              </Button>
            </div>
          </section>

          {/* PROMO SECTION */}
          <section className="space-y-3 border-t border-border pt-6">
            <div className="flex items-center gap-2">
              <Checkbox
                id="promo-enabled"
                checked={form.promoSection.enabled}
                onCheckedChange={(v) =>
                  setForm((p) => ({
                    ...p,
                    promoSection: { ...p.promoSection, enabled: Boolean(v) },
                  }))
                }
              />
              <label htmlFor="promo-enabled" className="font-semibold text-sm">
                Bottom promo section
              </label>
            </div>
            {form.promoSection.enabled ? (
              <div className="space-y-3">
                <LocalizedFields
                  label="Promo badge"
                  value={form.promoSection.badge}
                  onChange={(badge) =>
                    setForm((p) => ({
                      ...p,
                      promoSection: { ...p.promoSection, badge },
                    }))
                  }
                />
                <LocalizedFields
                  label="Promo title"
                  value={form.promoSection.title}
                  onChange={(title) =>
                    setForm((p) => ({
                      ...p,
                      promoSection: { ...p.promoSection, title },
                    }))
                  }
                />
                <LocalizedFields
                  label="Promo description"
                  value={form.promoSection.description}
                  onChange={(description) =>
                    setForm((p) => ({
                      ...p,
                      promoSection: { ...p.promoSection, description },
                    }))
                  }
                  multiline
                />
                <LocalizedFields
                  label="CTA label"
                  value={form.promoSection.ctaLabel}
                  onChange={(ctaLabel) =>
                    setForm((p) => ({
                      ...p,
                      promoSection: { ...p.promoSection, ctaLabel },
                    }))
                  }
                />
                <Field className="gap-1.5">
                  <FieldLabel>CTA link</FieldLabel>
                  <Input
                    value={form.promoSection.ctaHref}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        promoSection: { ...p.promoSection, ctaHref: e.target.value },
                      }))
                    }
                    placeholder="/partner"
                  />
                </Field>
              </div>
            ) : null}
          </section>

          <div className="flex justify-end pt-2">
            <Button className="font-semibold" onClick={() => void save()} disabled={saving}>
              {saving ? "Saving…" : "Save homepage"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
