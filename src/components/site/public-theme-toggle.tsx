"use client";

import { useEffect, useState } from "react";

import { Monitor, Moon, Sun } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/hooks/use-i18n";
import { cn } from "@/lib/utils";

export type PublicThemeMode = "light" | "dark" | "system";

const STORAGE_KEY = "kadaima_theme";
const THEME_CHANGE_EVENT = "kadaima-theme-change";
const SYSTEM_THEME_QUERY = "(prefers-color-scheme: dark)";
const options = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "system", icon: Monitor },
] as const;

function readPublicTheme(): PublicThemeMode {
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    stored = document.documentElement.getAttribute("data-public-theme");
  }
  return stored === "light" || stored === "dark" ? stored : "system";
}

function applyPublicTheme(mode: PublicThemeMode) {
  const root = document.documentElement;
  const isDark = mode === "dark" || (mode === "system" && window.matchMedia(SYSTEM_THEME_QUERY).matches);
  root.classList.toggle("dark", isDark);
  root.setAttribute("data-public-theme", mode);
  root.style.colorScheme = isDark ? "dark" : "light";
}

export function PublicThemeToggle({ variant = "icon" }: { variant?: "icon" | "mobile" }) {
  const { t } = useI18n();
  const [mode, setMode] = useState<PublicThemeMode>("system");

  useEffect(() => {
    const syncMode = () => {
      const selected = readPublicTheme();
      setMode(selected);
      applyPublicTheme(selected);
    };
    const media = window.matchMedia(SYSTEM_THEME_QUERY);
    syncMode();
    window.addEventListener(THEME_CHANGE_EVENT, syncMode);
    window.addEventListener("storage", syncMode);
    media.addEventListener("change", syncMode);

    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, syncMode);
      window.removeEventListener("storage", syncMode);
      media.removeEventListener("change", syncMode);
    };
  }, []);

  const selectMode = (next: PublicThemeMode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Keep the selected theme for the current document when storage is blocked.
    }
    applyPublicTheme(next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  };

  if (variant === "mobile") {
    return (
      <fieldset className="inline-flex flex-wrap gap-1 rounded-lg border border-kd-border bg-kd-bg p-1">
        <legend className="sr-only">{t("customer.theme")}</legend>
        {options.map(({ value, icon: Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => selectMode(value)}
            className={cn(
              "inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-kd-primary",
              mode === value
                ? "bg-kd-primary text-kd-primary-fg"
                : "text-kd-text-muted hover:bg-kd-surface-alt hover:text-kd-text",
            )}
          >
            <Icon className="size-3.5" aria-hidden />
            {t(`customer.${value}`)}
          </button>
        ))}
      </fieldset>
    );
  }

  const ThemeIcon = mode === "dark" ? Moon : mode === "light" ? Sun : Monitor;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t("customer.themeSelected", { mode: t(`customer.${mode}`) })}
          className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-kd-border bg-kd-surface text-kd-text transition-colors hover:bg-kd-surface-alt focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-kd-primary"
        >
          <ThemeIcon className="size-4" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="public-site-theme w-36 rounded-xl border border-kd-border p-1.5 shadow-lg ring-0"
      >
        <DropdownMenuRadioGroup value={mode}>
          {options.map(({ value, icon: Icon }) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              onSelect={() => selectMode(value)}
              className="min-h-9 cursor-pointer gap-2 rounded-lg pr-2.5 text-xs font-medium"
            >
              <Icon className="size-3.5" aria-hidden />
              {t(`customer.${value}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
