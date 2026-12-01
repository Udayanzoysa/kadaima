"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Circle,
  ExternalLink,
  GraduationCap,
  Info,
  Layers,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { APP_CONFIG } from "@/config/app-config";
import { getClientCookie } from "@/lib/cookie.client";
import { cn } from "@/lib/utils";
import { hideGlobalLoader, showGlobalLoader } from "@/stores/global-loader-store";
import { mediaUrl, type LocalizedText } from "@/types/quiz";

const SETTINGS_TABS = [
  { id: "branding", label: "Profile & branding" },
  { id: "content", label: "Courses, classes & quizzes" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
  { id: "asks", label: "Student asks" },
] as const;

type SettingsTabId = (typeof SETTINGS_TABS)[number]["id"];
type InquiryStatus = "NEW" | "READ" | "ARCHIVED";
type QuizVisibility = "ALL" | "SELECTED";

interface InquiryItem {
  id: string;
  studentName: string;
  mobileNumber: string;
  email: string | null;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

interface LegacyClassItem {
  id: string;
  title: string;
  description: string | null;
  scheduleTime?: string | null;
  location?: string | null;
  classDate?: string | null;
  feeLabel?: string | null;
}

interface MyQuiz {
  id: string;
  title: LocalizedText | string;
  status: string;
  coverImageUrl: string | null;
}

interface MyCourse {
  id: string;
  title: LocalizedText | string;
  status: string;
  _count?: {
    modules: number;
    quizzes: number;
    classBatches: number;
  };
}

interface MyClassBatch {
  id: string;
  title: LocalizedText | string;
  status: string;
  grade?: string | null;
  subject?: string | null;
}

interface Profile {
  slug: string;
  displayName: string;
  title: string | null;
  description: string | null;
  aboutText?: string | null;
  contactText?: string | null;
  contactPhone?: string | null;
  contactWhatsappUrl?: string | null;
  contactAddress?: string | null;
  sideBannerUrl: string | null;
  isPublic: boolean;
  quizVisibility: QuizVisibility;
  selectedQuizIds: string[];
  myQuizzes: MyQuiz[];
  myCourses?: MyCourse[];
  myClasses?: MyClassBatch[];
  classes: LegacyClassItem[];
}

function localizedLabel(title: LocalizedText | string | null | undefined, fallback = "Untitled") {
  if (!title) return fallback;
  if (typeof title === "string") return title;
  return title.en || title.si || title.ta || fallback;
}

function resolveProfileImage(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/uploads/")) return mediaUrl(path, APP_CONFIG.apiUrl);
  return path;
}

function authHeaders(json = true) {
  const token = getClientCookie("session_token");
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

export function TeacherPageSettings() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingName, setUploadingName] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SettingsTabId>("branding");

  const [profile, setProfile] = useState<Profile | null>(null);
  const [slug, setSlug] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sideBannerUrl, setSideBannerUrl] = useState<string | null>(null);
  const [aboutText, setAboutText] = useState("");
  const [contactText, setContactText] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactWhatsappUrl, setContactWhatsappUrl] = useState("");
  const [contactAddress, setContactAddress] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [quizVisibility, setQuizVisibility] = useState<QuizVisibility>("ALL");
  const [selectedQuizIds, setSelectedQuizIds] = useState<string[]>([]);

  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);

  const applyProfile = (data: Profile) => {
    setProfile(data);
    setSlug(data.slug);
    setDisplayName(data.displayName);
    setTitle(data.title || "");
    setDescription(data.description || "");
    setSideBannerUrl(data.sideBannerUrl || null);
    setAboutText(data.aboutText || "");
    setContactText(data.contactText || "");
    setContactPhone(data.contactPhone || "");
    setContactWhatsappUrl(data.contactWhatsappUrl || "");
    setContactAddress(data.contactAddress || "");
    setIsPublic(data.isPublic);
    setQuizVisibility(data.quizVisibility || "ALL");
    setSelectedQuizIds(data.selectedQuizIds || []);
  };

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    try {
      const res = await fetch(`${APP_CONFIG.apiUrl}/teachers/me/profile`, {
        headers: authHeaders(false),
      });
      if (!res.ok) throw new Error("Failed to load teacher page settings");
      const data: Profile = await res.json();
      applyProfile(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Load failed");
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const loadInquiries = useCallback(async () => {
    setLoadingInquiries(true);
    try {
      const res = await fetch(`${APP_CONFIG.apiUrl}/teachers/me/inquiries`, {
        headers: authHeaders(false),
      });
      if (!res.ok) throw new Error("Failed to load student asks");
      const data: InquiryItem[] = await res.json();
      setInquiries(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load asks");
    } finally {
      setLoadingInquiries(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "asks") void loadInquiries();
  }, [activeTab, loadInquiries]);

  const updateInquiryStatus = async (id: string, status: InquiryStatus) => {
    const res = await fetch(`${APP_CONFIG.apiUrl}/teachers/me/inquiries/${id}`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      toast.error("Could not update ask");
      return;
    }
    const updated: InquiryItem = await res.json();
    setInquiries((prev) => prev.map((i) => (i.id === id ? updated : i)));
    toast.success(status === "READ" ? "Marked as read" : "Ask archived");
  };

  const toggleQuiz = (quizId: string, checked: boolean) => {
    setSelectedQuizIds((prev) => (checked ? [...new Set([...prev, quizId])] : prev.filter((id) => id !== quizId)));
  };

  const putProfile = async (body: Record<string, unknown>) => {
    const res = await fetch(`${APP_CONFIG.apiUrl}/teachers/me/profile`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Save failed");
    }
    applyProfile(data);
    return data as Profile;
  };

  const uploadProfilePhoto = async (file: File) => {
    setUploading(true);
    setUploadingName(file.name);
    showGlobalLoader(`Uploading “${file.name}”… don’t close this page`);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`${APP_CONFIG.apiUrl}/teachers/me/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getClientCookie("session_token")}` },
        body,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.message || "Upload failed");
      await putProfile({ sideBannerUrl: data.url });
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      setUploadingName(null);
      hideGlobalLoader();
    }
  };

  const removeProfilePhoto = async () => {
    setSaving(true);
    try {
      await putProfile({ sideBannerUrl: null });
      toast.success("Profile photo removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove photo");
    } finally {
      setSaving(false);
    }
  };

  const deleteLegacyClass = async (id: string) => {
    if (!window.confirm("Remove this manual class entry?")) return;
    const res = await fetch(`${APP_CONFIG.apiUrl}/teachers/me/classes/${id}`, {
      method: "DELETE",
      headers: authHeaders(false),
    });
    if (!res.ok) {
      toast.error("Could not remove entry");
      return;
    }
    toast.success("Removed");
    await load({ silent: true });
  };

  const saveAll = async () => {
    if (!slug.trim() || !displayName.trim()) {
      toast.error("Slug and display name are required.");
      setActiveTab("branding");
      return;
    }
    if (quizVisibility === "SELECTED" && selectedQuizIds.length === 0) {
      toast.error("Select at least one quiz, or choose “All my quizzes”.");
      setActiveTab("content");
      return;
    }

    setSaving(true);
    try {
      const data = await putProfile({
        slug,
        displayName,
        isPublic,
        title,
        description,
        sideBannerUrl,
        aboutText: aboutText.trim() || null,
        contactText: contactText.trim() || null,
        contactPhone: contactPhone.trim() || null,
        contactWhatsappUrl: contactWhatsappUrl.trim() || null,
        contactAddress: contactAddress.trim() || null,
        quizVisibility,
        selectedQuizIds,
      });
      toast.success(
        data.isPublic ? "All changes saved — your public page is live" : "All changes saved (page not published yet)",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const myCourses = useMemo(() => profile?.myCourses ?? [], [profile]);
  const myClasses = useMemo(() => profile?.myClasses ?? [], [profile]);
  const myQuizzes = useMemo(() => profile?.myQuizzes ?? [], [profile]);
  const legacyClasses = useMemo(() => profile?.classes ?? [], [profile]);

  const hasPublishedContent = useMemo(() => {
    const publishedCourse = myCourses.some((c) => c.status === "Published");
    const publishedClass = myClasses.some((c) => c.status === "Published");
    const publishedQuiz = myQuizzes.some((q) => q.status === "Published");
    return publishedCourse || publishedClass || publishedQuiz;
  }, [myCourses, myClasses, myQuizzes]);

  const progressItems = useMemo(
    () => [
      {
        id: "photo",
        label: "Profile image",
        tab: "branding" as SettingsTabId,
        done: Boolean(sideBannerUrl),
      },
      {
        id: "branding",
        label: "Name, headline & URL",
        tab: "branding" as SettingsTabId,
        done: Boolean(slug.trim() && displayName.trim() && title.trim() && description.trim()),
      },
      {
        id: "published",
        label: "Page published",
        tab: "branding" as SettingsTabId,
        done: isPublic,
      },
      {
        id: "content",
        label: "Courses, classes or quizzes",
        tab: "content" as SettingsTabId,
        done: hasPublishedContent,
      },
      {
        id: "about",
        label: "About section",
        tab: "about" as SettingsTabId,
        done: Boolean(aboutText.trim()),
      },
      {
        id: "contact",
        label: "Contact details",
        tab: "contact" as SettingsTabId,
        done: Boolean(contactPhone.trim() || contactWhatsappUrl.trim() || contactAddress.trim() || contactText.trim()),
      },
    ],
    [
      sideBannerUrl,
      slug,
      displayName,
      title,
      description,
      isPublic,
      hasPublishedContent,
      aboutText,
      contactPhone,
      contactWhatsappUrl,
      contactAddress,
      contactText,
    ],
  );

  const doneCount = progressItems.filter((i) => i.done).length;
  const progressPercent = Math.round((doneCount / progressItems.length) * 100);
  const resolvedAvatar = resolveProfileImage(sideBannerUrl);

  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center gap-2">
        <Spinner className="size-6" />
        <span className="text-muted-foreground text-sm">Loading…</span>
      </div>
    );
  }

  const publicPath = `/t/${slug || profile?.slug || ""}`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-semibold text-2xl tracking-tight md:text-3xl">Customize my page</h1>
          <p className="text-muted-foreground text-sm">
            Manage your public teacher profile at{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{publicPath}</code>. Your published courses,
            classes, and quizzes appear there automatically.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link href={publicPath} target="_blank">
              <ExternalLink className="size-4" />
              Open page
            </Link>
          </Button>
          <Button disabled={saving || uploading} onClick={() => void saveAll()}>
            {saving || uploading ? <Spinner className="size-4" /> : null}
            {uploading ? "Uploading…" : "Save all changes"}
          </Button>
        </div>
      </div>

      {uploading ? (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-2 z-30 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 shadow-sm"
        >
          <Spinner className="mt-0.5 size-5 shrink-0 text-amber-700" />
          <div className="min-w-0 space-y-0.5 text-sm leading-relaxed">
            <p className="font-semibold">Uploading photo — please don’t close this page</p>
            <p className="truncate text-amber-900/80">
              {uploadingName ? `Updating “${uploadingName}”.` : "Uploading your profile image…"}
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sky-950">
        <Info className="mt-0.5 size-5 shrink-0 text-sky-600" />
        <div className="space-y-1 text-sm leading-relaxed">
          <p className="font-medium">Connected to your Courses, Classes & Quizzes</p>
          <p className="text-sky-900/80">
            Update your photo, headline, bio, About, and Contact details below. Everything you publish under Courses,
            Classes, and Quizzes is synced automatically to your public profile.
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-1">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <CardTitle className="text-base">Page completion</CardTitle>
              <CardDescription>
                {doneCount} of {progressItems.length} items ready for your public page.
              </CardDescription>
            </div>
            <span className="font-semibold text-sm tabular-nums">{progressPercent}%</span>
          </div>
          <Progress value={progressPercent} className="h-2.5" />
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {progressItems.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setActiveTab(item.tab)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                    item.done
                      ? "border-emerald-200 bg-emerald-50/80 text-emerald-900"
                      : "border-border bg-muted/30 text-muted-foreground hover:bg-muted/60",
                  )}
                >
                  {item.done ? (
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="size-4 shrink-0" />
                  )}
                  <span className="min-w-0 truncate font-medium">{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as SettingsTabId)} className="gap-4">
        <div className="overflow-x-auto pb-1">
          <TabsList variant="line" className="h-auto w-max min-w-full justify-start gap-0">
            {SETTINGS_TABS.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id} className="px-3 py-2">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <Card>
          <CardContent className="space-y-4 pt-1">
            {/* TAB 1: PROFILE & BRANDING */}
            <TabsContent value="branding" className="mt-0 space-y-5">
              <div>
                <CardTitle className="text-base">Profile & branding</CardTitle>
                <CardDescription>
                  Profile photo, headline, bio, public URL slug, and visibility for {publicPath}.
                </CardDescription>
              </div>

              {/* PROFILE PHOTO UPLOADER */}
              <div className="flex flex-col gap-4 rounded-xl border border-border bg-muted/20 p-4 sm:flex-row sm:items-center">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-border bg-background shadow-xs">
                  {resolvedAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolvedAvatar}
                      alt={displayName || "Teacher profile"}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-blue-50 font-bold text-2xl text-blue-700">
                      {(displayName || "T").charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <p className="font-medium text-sm">Profile image</p>
                    <p className="text-muted-foreground text-xs">
                      Shown in your public page header and top navigation bar. Square portrait or headshot (JPG, PNG, or
                      WebP) works best.
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void uploadProfilePhoto(file);
                      e.target.value = "";
                    }}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={uploading || saving}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera className="size-4" />
                      {resolvedAvatar ? "Change photo" : "Upload photo"}
                    </Button>
                    {resolvedAvatar ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={uploading || saving}
                        onClick={() => void removeProfilePhoto()}
                      >
                        <Trash2 className="size-4" />
                        Remove photo
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field className="gap-1.5">
                  <FieldLabel>Display name</FieldLabel>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Kanishka Senathilake"
                  />
                </Field>

                <Field className="gap-1.5">
                  <FieldLabel>Public URL slug</FieldLabel>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground text-sm">/t/</span>
                    <Input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} />
                  </div>
                  <FieldDescription>Example: kanishka-senathilake → /t/kanishka-senathilake</FieldDescription>
                </Field>
              </div>

              <Field className="gap-1.5">
                <FieldLabel>Headline / qualification</FieldLabel>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="B.Sc. in Science | Senior Educator"
                />
                <FieldDescription>Displayed directly below your name on the public page.</FieldDescription>
              </Field>

              <Field className="gap-1.5">
                <FieldLabel>Short bio</FieldLabel>
                <Textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Write a short introduction shown in your public page hero card…"
                />
              </Field>

              <div className="flex items-start gap-3 rounded-lg border border-border p-3">
                <Checkbox id="is-public" checked={isPublic} onCheckedChange={(v) => setIsPublic(Boolean(v))} />
                <div>
                  <label htmlFor="is-public" className="cursor-pointer font-medium text-sm">
                    Publish public page
                  </label>
                  <p className="text-muted-foreground text-xs">
                    When off, /t/{slug || "…"} is hidden from visitors.
                  </p>
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: COURSES, CLASSES & QUIZZES */}
            <TabsContent value="content" className="mt-0 space-y-6">
              <div>
                <CardTitle className="text-base">Connected courses, classes & quizzes</CardTitle>
                <CardDescription>
                  Everything you publish under Courses, Classes, and Quizzes automatically appears on your public page.
                </CardDescription>
              </div>

              {/* COURSES */}
              <div className="space-y-3 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-medium text-sm">
                    <GraduationCap className="size-4 text-blue-600" />
                    <span>Your Courses ({myCourses.length})</span>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/admin/courses">Manage courses</Link>
                  </Button>
                </div>
                {myCourses.length === 0 ? (
                  <p className="text-muted-foreground text-xs">
                    No courses created yet. Create and publish a course under Courses to show it on your page.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {myCourses.map((c) => (
                      <li
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">{localizedLabel(c.title)}</p>
                          <p className="text-muted-foreground text-xs">
                            {c._count?.modules ?? 0} modules · {c._count?.classBatches ?? 0} classes ·{" "}
                            {c._count?.quizzes ?? 0} quizzes
                          </p>
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-medium text-[11px]",
                            c.status === "Published"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800",
                          )}
                        >
                          {c.status === "Published" ? "Published (visible on page)" : `${c.status} (hidden until published)`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* CLASSES */}
              <div className="space-y-3 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-medium text-sm">
                    <BookOpen className="size-4 text-blue-600" />
                    <span>Your Classes ({myClasses.length})</span>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/admin/classes">Manage classes</Link>
                  </Button>
                </div>
                {myClasses.length === 0 ? (
                  <p className="text-muted-foreground text-xs">
                    No class batches created yet. Create and publish a class under Classes to show it on your page.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {myClasses.map((cls) => (
                      <li
                        key={cls.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">{localizedLabel(cls.title)}</p>
                          {(cls.grade || cls.subject) ? (
                            <p className="text-muted-foreground text-xs">
                              {[cls.grade, cls.subject].filter(Boolean).join(" · ")}
                            </p>
                          ) : null}
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-medium text-[11px]",
                            cls.status === "Published"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800",
                          )}
                        >
                          {cls.status === "Published"
                            ? "Published (visible on page)"
                            : `${cls.status} (hidden until published)`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {legacyClasses.length > 0 ? (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="font-medium text-xs text-muted-foreground">Legacy manual class entries</p>
                    <ul className="space-y-2">
                      {legacyClasses.map((c) => (
                        <li
                          key={c.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs"
                        >
                          <span className="truncate font-medium">{c.title}</span>
                          <Button type="button" size="sm" variant="ghost" onClick={() => void deleteLegacyClass(c.id)}>
                            <Trash2 className="size-3.5" />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              {/* QUIZZES */}
              <div className="space-y-3 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-medium text-sm">
                    <Layers className="size-4 text-blue-600" />
                    <span>Quiz Visibility ({myQuizzes.length} quizzes)</span>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/admin/quizzes">Manage quizzes</Link>
                  </Button>
                </div>

                <RadioGroup
                  value={quizVisibility}
                  onValueChange={(v) => setQuizVisibility(v as QuizVisibility)}
                  className="gap-3"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="ALL" id="quiz-vis-all" />
                    <Label htmlFor="quiz-vis-all" className="cursor-pointer font-normal">
                      Show all my published quizzes
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="SELECTED" id="quiz-vis-selected" />
                    <Label htmlFor="quiz-vis-selected" className="cursor-pointer font-normal">
                      Only show selected quizzes
                    </Label>
                  </div>
                </RadioGroup>

                {quizVisibility === "SELECTED" ? (
                  <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-border p-3">
                    {myQuizzes.length === 0 ? (
                      <p className="text-muted-foreground text-xs">
                        You have no quizzes yet. Create a quiz first, then pick it here.
                      </p>
                    ) : (
                      myQuizzes.map((q) => (
                        <div key={q.id} className="flex items-start gap-3">
                          <Checkbox
                            id={`quiz-${q.id}`}
                            checked={selectedQuizIds.includes(q.id)}
                            onCheckedChange={(v) => toggleQuiz(q.id, Boolean(v))}
                          />
                          <label htmlFor={`quiz-${q.id}`} className="cursor-pointer leading-tight">
                            <span className="font-medium text-sm">{localizedLabel(q.title)}</span>
                            <span className="ml-2 text-muted-foreground text-xs">{q.status}</span>
                          </label>
                        </div>
                      ))
                    )}
                  </div>
                ) : null}
              </div>
            </TabsContent>

            {/* TAB 3: ABOUT */}
            <TabsContent value="about" className="mt-0 space-y-4">
              <div>
                <CardTitle className="text-base">About</CardTitle>
                <CardDescription>Full biography and qualifications shown in the About tab on {publicPath}.</CardDescription>
              </div>
              <Field className="gap-1.5">
                <FieldLabel>About text</FieldLabel>
                <Textarea
                  rows={6}
                  value={aboutText}
                  onChange={(e) => setAboutText(e.target.value)}
                  placeholder={`${displayName || "Teacher"} shares courses, live classes, and practice quizzes on Kadaima.`}
                />
              </Field>
            </TabsContent>

            {/* TAB 4: CONTACT */}
            <TabsContent value="contact" className="mt-0 space-y-4">
              <div>
                <CardTitle className="text-base">Contact</CardTitle>
                <CardDescription>Phone, WhatsApp, class location, and contact note shown on {publicPath}.</CardDescription>
              </div>
              <Field className="gap-1.5">
                <FieldLabel>Mobile number</FieldLabel>
                <Input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                />
              </Field>
              <Field className="gap-1.5">
                <FieldLabel>WhatsApp link</FieldLabel>
                <Input
                  type="url"
                  value={contactWhatsappUrl}
                  onChange={(e) => setContactWhatsappUrl(e.target.value)}
                  placeholder="https://wa.me/94771234567"
                />
                <FieldDescription>Chat or group invite link shown on your public page.</FieldDescription>
              </Field>
              <Field className="gap-1.5">
                <FieldLabel>Class location / address</FieldLabel>
                <Textarea
                  rows={3}
                  value={contactAddress}
                  onChange={(e) => setContactAddress(e.target.value)}
                  placeholder="Online / Colombo"
                />
              </Field>
              <Field className="gap-1.5">
                <FieldLabel>Contact note</FieldLabel>
                <Textarea
                  rows={3}
                  value={contactText}
                  onChange={(e) => setContactText(e.target.value)}
                  placeholder="Have a question about classes or enrollment? Reach out directly."
                />
              </Field>
            </TabsContent>

            {/* TAB 5: STUDENT ASKS */}
            <TabsContent value="asks" className="mt-0 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-base">Student asks</CardTitle>
                  <CardDescription>Inquiries and enrollment requests sent from your public page.</CardDescription>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={loadingInquiries}
                  onClick={() => void loadInquiries()}
                >
                  {loadingInquiries ? <Spinner className="size-4" /> : null}
                  Refresh
                </Button>
              </div>
              {loadingInquiries && inquiries.length === 0 ? (
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <Spinner className="size-4" />
                  Loading asks…
                </div>
              ) : inquiries.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-muted-foreground text-sm">
                  No student asks yet. When someone submits the Contact or Enrollment form on your public page, it will
                  show up here.
                </p>
              ) : (
                <ul className="space-y-3">
                  {inquiries.map((item) => (
                    <li
                      key={item.id}
                      className={cn(
                        "rounded-xl border px-4 py-3",
                        item.status === "NEW" ? "border-sky-200 bg-sky-50/60" : "border-border bg-background",
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-sm">{item.studentName}</p>
                          <p className="text-muted-foreground text-xs">
                            {item.mobileNumber}
                            {item.email ? ` · ${item.email}` : ""}
                            {" · "}
                            {new Date(item.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-medium text-[11px]",
                            item.status === "NEW" && "bg-sky-100 text-sky-800",
                            item.status === "READ" && "bg-muted text-muted-foreground",
                            item.status === "ARCHIVED" && "bg-amber-50 text-amber-800",
                          )}
                        >
                          {item.status === "NEW" ? "New ask" : item.status === "READ" ? "Read" : "Archived"}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-foreground/90 text-sm">{item.message}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {item.status === "NEW" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void updateInquiryStatus(item.id, "READ")}
                          >
                            Mark as read
                          </Button>
                        ) : null}
                        {item.status !== "ARCHIVED" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => void updateInquiryStatus(item.id, "ARCHIVED")}
                          >
                            Archive
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => void updateInquiryStatus(item.id, "READ")}
                          >
                            Restore
                          </Button>
                        )}
                        <Button type="button" size="sm" variant="outline" asChild>
                          <a href={`tel:${item.mobileNumber}`}>Call</a>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>

            {activeTab !== "asks" ? (
              <div className="flex justify-end border-t border-border pt-4">
                <Button disabled={saving || uploading} onClick={() => void saveAll()}>
                  {saving || uploading ? <Spinner className="size-4" /> : null}
                  {uploading ? "Uploading…" : "Save all changes"}
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </Tabs>
    </div>
  );
}
