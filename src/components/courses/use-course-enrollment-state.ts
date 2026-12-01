"use client";

import { useCallback, useEffect, useState } from "react";

import { APP_CONFIG } from "@/config/app-config";
import { getClientCookie } from "@/lib/cookie.client";

const WISHLIST_STORAGE_KEY = "kadaima_course_wishlist";

export function useCourseMarketplaceState() {
  const [activeClassIds, setActiveClassIds] = useState<Set<string>>(new Set());
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setWishlistIds(new Set(parsed.filter((id): id is string => typeof id === "string")));
        }
      }
    } catch {
      // ignore storage errors
    }

    const token = getClientCookie("session_token");
    if (!token) return;

    let cancelled = false;
    fetch(`${APP_CONFIG.apiUrl}/students/me/classes`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((rows) => {
        if (cancelled || !Array.isArray(rows)) return;
        const ids = new Set<string>();
        for (const item of rows) {
          if (item?.enrollment?.status === "ACTIVE" && typeof item?.id === "string") {
            ids.add(item.id);
          }
        }
        setActiveClassIds(ids);
      })
      .catch(() => {
        // non-blocking
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const toggleWishlist = useCallback((courseId: string) => {
    setWishlistIds((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) next.delete(courseId);
      else next.add(courseId);
      try {
        window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  return { activeClassIds, wishlistIds, toggleWishlist };
}
