"use client";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { KeyRound, Save, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { PublicContentSkeleton } from "@/components/site/public-content-skeleton";
import { Spinner } from "@/components/ui/spinner";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { deleteClientCookie, getClientCookie } from "@/lib/cookie.client";

interface ProfileData {
  name: string;
  email: string;
  phoneNumber: string | null;
  school: string | null;
  team: string | null;
}

const fieldClass =
  "h-11 rounded-lg border-kd-border bg-kd-surface text-kd-text placeholder:text-kd-text-muted focus-visible:border-kd-primary focus-visible:ring-kd-primary/25 autofill:[-webkit-text-fill-color:var(--kd-text)] autofill:[box-shadow:inset_0_0_0_1000px_var(--kd-surface)] dark:bg-kd-surface";

function ProfilePageInner() {
  const router = useRouter();
  const { t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [school, setSchool] = useState("");
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    const token = getClientCookie("session_token");
    if (!token) {
      router.push("/login");
      return;
    }
    void (async () => {
      try {
        const res = await fetch(`${APP_CONFIG.apiUrl}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          deleteClientCookie("session_token");
          router.push("/login");
          return;
        }
        const data: ProfileData = await res.json();
        setProfile(data);
        setName(data.name || "");
        setPhoneNumber(data.phoneNumber ?? "");
        setSchool(data.school ?? "");
      } catch {
        router.push("/login");
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getClientCookie("session_token");
    if (!token) return;
    setSaving(true);
    try {
      const res = await fetch(`${APP_CONFIG.apiUrl}/auth/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name, phoneNumber, school }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.message || t("public.profilePage.updateError"));
      }
      setProfile(body);
      toast.success(t("public.profilePage.saved"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("public.profilePage.updateError"));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error(t("public.profilePage.passwordMismatch"));
      return;
    }
    const token = getClientCookie("session_token");
    if (!token) return;
    setChangingPassword(true);
    try {
      const res = await fetch(`${APP_CONFIG.apiUrl}/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.message || t("public.profilePage.passwordUpdateError"));
      }
      toast.success(t("public.profilePage.passwordUpdated"));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("public.profilePage.passwordUpdateError"));
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading || !profile) {
    return (
      <PublicQuizShell>
        <main className="public-container flex-1 py-5 sm:py-7">
          <PublicContentSkeleton variant="form" className="mx-0 px-0 py-0" />
        </main>
      </PublicQuizShell>
    );
  }

  return (
    <PublicQuizShell>
      <main className="public-container flex-1 py-5 sm:py-7">
        <header className="mb-5 flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-kd-surface-alt text-kd-primary">
            <UserIcon className="size-5" />
          </div>
          <div>
            <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight text-kd-text sm:text-[34px]">
              {t("public.profilePage.title")}
            </h1>
            <p className="mt-0.5 text-sm text-kd-text-muted">{t("public.profilePage.subtitle")}</p>
          </div>
        </header>

        <div className="max-w-2xl space-y-4">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs sm:p-6"
          >
            <FieldGroup className="gap-4">
              <Field className="gap-1.5">
                <FieldLabel htmlFor="profile-email" className="text-kd-text">
                  {t("public.profilePage.emailLabel")}
                </FieldLabel>
                <Input id="profile-email" value={profile.email} disabled className={fieldClass} />
                <p className="text-xs text-kd-text-muted">{t("public.profilePage.emailHint")}</p>
              </Field>
              <Field className="gap-1.5">
                <FieldLabel htmlFor="profile-name" className="text-kd-text">
                  {t("public.profilePage.nameLabel")}
                </FieldLabel>
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={fieldClass}
                />
              </Field>
              <Field className="gap-1.5">
                <FieldLabel htmlFor="profile-phone" className="text-kd-text">
                  {t("public.profilePage.phoneLabel")}
                </FieldLabel>
                <Input
                  id="profile-phone"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="07XXXXXXXX"
                  className={fieldClass}
                />
              </Field>
              <Field className="gap-1.5">
                <FieldLabel htmlFor="profile-school" className="text-kd-text">
                  {t("public.profilePage.schoolLabel")}
                </FieldLabel>
                <Input
                  id="profile-school"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  className={fieldClass}
                />
              </Field>
            </FieldGroup>
            <Button
              type="submit"
              className="mt-5 h-11 w-full font-semibold rounded-lg bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/30"
              disabled={saving}
            >
              {saving ? <Spinner className="size-4" /> : <Save className="size-4" />}
              {saving ? t("public.profilePage.saving") : t("public.profilePage.save")}
            </Button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs sm:p-6"
          >
            <h2 className="flex items-center gap-2 font-[family-name:var(--font-jakarta)] text-lg font-semibold text-kd-text">
              <KeyRound className="size-4.5 text-kd-primary" />
              {t("public.profilePage.changePasswordTitle")}
            </h2>
            <FieldGroup className="mt-4 gap-4">
              <Field className="gap-1.5">
                <FieldLabel htmlFor="current-password" className="text-kd-text">
                  {t("public.profilePage.currentPassword")}
                </FieldLabel>
                <PasswordInput
                  id="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  className={fieldClass}
                />
              </Field>
              <Field className="gap-1.5">
                <FieldLabel htmlFor="new-password" className="text-kd-text">
                  {t("public.profilePage.newPassword")}
                </FieldLabel>
                <PasswordInput
                  id="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  className={fieldClass}
                />
              </Field>
              <Field className="gap-1.5">
                <FieldLabel htmlFor="confirm-password" className="text-kd-text">
                  {t("public.profilePage.confirmPassword")}
                </FieldLabel>
                <PasswordInput
                  id="confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className={fieldClass}
                />
              </Field>
            </FieldGroup>
            <Button
              type="submit"
              variant="outline"
              className="mt-5 h-11 w-full font-semibold rounded-lg border-kd-border bg-kd-surface text-kd-text hover:border-kd-primary/40 hover:bg-kd-surface-alt hover:text-kd-primary focus-visible:border-kd-primary focus-visible:ring-kd-primary/30 dark:border-kd-border dark:bg-kd-surface dark:hover:bg-kd-surface-alt"
              disabled={changingPassword || !currentPassword || !newPassword}
            >
              {changingPassword && <Spinner className="size-4" />}
              {changingPassword ? t("public.profilePage.updatingPassword") : t("public.profilePage.updatePassword")}
            </Button>
          </form>
        </div>
      </main>
    </PublicQuizShell>
  );
}

export function ProfilePageContent() {
  return <ProfilePageInner />;
}
