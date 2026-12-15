"use client";

import { useCallback, useEffect, useState } from "react";

import { getTranslation, type Locale, loadLocaleDictionary } from "@/lib/i18n";

export function usePublicQuizTranslation(language: Locale | undefined, translateSite: (key: string) => string) {
  const [loadedLanguage, setLoadedLanguage] = useState<Locale>("en");

  useEffect(() => {
    if (!language || language === "en") return;

    let active = true;
    void loadLocaleDictionary(language).then(() => {
      if (active) setLoadedLanguage(language);
    }).catch(() => undefined);

    return () => {
      active = false;
    };
  }, [language]);

  return useCallback((key: string) => {
    if (!language) return translateSite(key);
    return getTranslation(language === loadedLanguage ? language : "en", key);
  }, [language, loadedLanguage, translateSite]);
}
