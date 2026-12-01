"use client";

import { useI18n } from "@/hooks/use-i18n";

export function UiText({ id }: { id: string }) {
  return useI18n().t(id);
}
