"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { getTranslation, type Locale, loadLocaleDictionary } from "@/lib/i18n";

const LOCALE_STORAGE_KEY = "kadaima_locale";

function isLocale(value: string | null): value is Locale {
  return value === "en" || value === "si" || value === "ta";
}

function applyDocumentLang(locale: Locale) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale === "si" ? "si" : locale === "ta" ? "ta" : "en";
}

type TranslationValues = Readonly<Record<string, string | number>>;

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, values?: TranslationValues) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const requestedLocale = useRef<Locale>("en");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (isLocale(stored)) {
        requestedLocale.current = stored;
        void loadLocaleDictionary(stored).then(() => {
          if (requestedLocale.current !== stored) return;
          setLocaleState(stored);
          applyDocumentLang(stored);
        }).catch(() => {
          if (requestedLocale.current === stored) applyDocumentLang("en");
        });
      } else {
        applyDocumentLang("en");
      }
    } catch {
      /* ignore */
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    requestedLocale.current = next;
    void loadLocaleDictionary(next).then(() => {
      if (requestedLocale.current !== next) return;
      setLocaleState(next);
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      } catch {
        /* ignore */
      }
      applyDocumentLang(next);
    }).catch(() => undefined);
  }, []);

  const t = useCallback((key: string, values?: TranslationValues) => {
    const message = getTranslation(locale, key);
    return values
      ? message.replace(/\{(\w+)\}/g, (placeholder, field: string) =>
          Object.hasOwn(values, field) ? String(values[field]) : placeholder,
        )
      : message;
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return context;
}
