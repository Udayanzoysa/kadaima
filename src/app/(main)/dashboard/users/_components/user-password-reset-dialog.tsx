"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { getClientCookie } from "@/lib/cookie.client";
import { safeJson } from "@/lib/safe-json";

import { isRootPlatformOwner, type UserRow } from "./data";

type Delivery = "email" | "manual";
type ResetResult = { delivery: "email" } | { delivery: "manual"; resetUrl: string; expiresAt: string };

export function UserPasswordResetDialog({ user, onClose }: { user: UserRow; onClose: () => void }) {
  const { locale, t } = useI18n();
  const [pending, setPending] = useState<Delivery | null>(null);
  const [result, setResult] = useState<ResetResult | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<"copied" | "copyManually" | null>(null);
  const active = user.status === "Active";
  const emailOnly = isRootPlatformOwner(user.email);
  const canSendEmail = active && result === null;
  const canCreateManualLink = active && !emailOnly && result?.delivery !== "manual";

  async function requestReset(delivery: Delivery) {
    if (!user.id || pending) return;
    if (delivery === "email" ? !canSendEmail : !canCreateManualLink) return;
    const token = getClientCookie("session_token");
    if (!token) {
      setErrorKey("sessionExpired");
      return;
    }

    setPending(delivery);
    setErrorKey(null);
    try {
      const response = await fetch(`${APP_CONFIG.apiUrl}/users/${encodeURIComponent(user.id)}/password-reset`, {
        method: "POST",
        cache: "no-store",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ delivery }),
      });
      if (!response.ok) {
        switch (response.status) {
          case 401: setErrorKey("sessionExpired"); break;
          case 403: setErrorKey("forbidden"); break;
          case 429: setErrorKey("rateLimited"); break;
          case 503:
            setErrorKey(delivery === "email" ? (emailOnly ? "rootEmailFailed" : "emailFailed") : "requestFailed");
            break;
          default: setErrorKey("requestFailed");
        }
        return;
      }

      const data = await safeJson<ResetResult>(response);
      if (!data || data.delivery !== delivery || (data.delivery === "manual" &&
        (typeof data.resetUrl !== "string" || !data.resetUrl || !Number.isFinite(Date.parse(data.expiresAt))))) {
        setErrorKey("requestFailed");
        return;
      }
      setResult(data);
    } catch {
      setErrorKey("requestFailed");
    } finally {
      setPending(null);
    }
  }

  async function copyLink() {
    if (result?.delivery !== "manual") return;
    try {
      await navigator.clipboard.writeText(result.resetUrl);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("copyManually");
    }
  }

  const expires = result?.delivery === "manual"
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(result.expiresAt))
    : null;

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogContent className="sm:max-w-md" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{t("userPasswordReset.action")}</DialogTitle>
          <DialogDescription>
            {t(emailOnly ? "userPasswordReset.rootForAccount" : "userPasswordReset.forAccount", { email: user.email })}
          </DialogDescription>
        </DialogHeader>

        {!active && <p className="text-muted-foreground text-sm">{t("userPasswordReset.inactive")}</p>}
        {active && !result && !emailOnly && <p className="text-muted-foreground text-sm">{t("userPasswordReset.help")}</p>}
        {errorKey && <p role="alert" className="text-destructive text-sm">{t(`userPasswordReset.${errorKey}`)}</p>}

        {result?.delivery === "email" && (
          <div className="space-y-2">
            <p role="status" className="text-sm">{t("userPasswordReset.emailSent", { email: user.email })}</p>
            {canCreateManualLink && (
              <p className="text-muted-foreground text-sm">{t("userPasswordReset.manualAfterEmail")}</p>
            )}
          </div>
        )}
        {result?.delivery === "manual" && (
          <div className="space-y-2">
            <p className="text-muted-foreground text-sm">{t("userPasswordReset.shareHint", { expires: expires ?? "" })}</p>
            <Input
              aria-label={t("userPasswordReset.linkLabel")}
              value={result.resetUrl}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
            />
            {copyStatus && <p role="status" className="text-muted-foreground text-sm">{t(`userPasswordReset.${copyStatus}`)}</p>}
          </div>
        )}

        <DialogFooter className="sm:flex-wrap">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending !== null}>
            {t("userPasswordReset.close")}
          </Button>
          {canCreateManualLink && (
            <Button type="button" variant="secondary" disabled={pending !== null} onClick={() => void requestReset("manual")}>
              {pending === "manual" && <Spinner className="size-4" />}
              {t("userPasswordReset.manual")}
            </Button>
          )}
          {canSendEmail && (
            <Button type="button" disabled={pending !== null} onClick={() => void requestReset("email")}>
              {pending === "email" && <Spinner className="size-4" />}
              {t("userPasswordReset.email")}
            </Button>
          )}
          {result?.delivery === "manual" && (
            <Button type="button" onClick={() => void copyLink()}>{t("userPasswordReset.copy")}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
