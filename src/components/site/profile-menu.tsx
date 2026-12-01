"use client";

import Link from "next/link";

import {
  CalendarDays,
  ChevronDown,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  User as UserIcon,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/hooks/use-i18n";
import { notifyAuthChanged } from "@/lib/auth-redirect";
import { deleteClientCookie } from "@/lib/cookie.client";
import { cn } from "@/lib/utils";

export interface SiteAuthUser {
  name: string;
  email: string;
  team?: string | null;
  avatarUrl?: string | null;
}

export function ProfileMenu({ user, themeClass }: { user: SiteAuthUser; themeClass?: string }) {
  const { t } = useI18n();
  const isStudent = (user.team ?? "Student") === "Student";
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const initial = firstName.charAt(0).toUpperCase();
  const marketplaceTheme = themeClass === "public-site-theme";
  const itemClass = cn(
    "min-h-10 cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-sm",
    marketplaceTheme ? "text-foreground" : "text-slate-700 hover:bg-[#EBF3FE] hover:text-[#1769D2]",
  );
  const iconClass = cn("size-4", marketplaceTheme ? "text-muted-foreground" : "text-slate-500");

  const handleLogout = () => {
    deleteClientCookie("session_token");
    notifyAuthChanged();
    // Hard navigation clears client auth state so Welcome cannot stick around.
    window.location.assign("/");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-lg px-2 py-1 transition focus-visible:outline-hidden focus-visible:ring-2",
            marketplaceTheme
              ? "text-foreground hover:bg-accent focus-visible:ring-ring"
              : "text-slate-800 hover:bg-slate-100/90 focus-visible:ring-[#1769D2]/40",
          )}
          aria-label={`${user.name} account menu`}
        >
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="size-8 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
            />
          ) : (
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                marketplaceTheme ? "bg-primary text-primary-foreground" : "bg-[#1769D2] text-white",
              )}
            >
              {initial}
            </span>
          )}
          <span className="hidden max-w-24 truncate text-sm font-medium sm:inline">{firstName}</span>
          <ChevronDown className="size-3.5 opacity-70" aria-hidden />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className={cn(themeClass, "w-56 rounded-xl border border-border p-1.5 shadow-lg ring-0")}
      >
        <DropdownMenuLabel className="px-2.5 py-2 font-normal">
          <div className="flex flex-col space-y-1">
            <p className="truncate text-sm font-semibold leading-none text-foreground">{user.name}</p>
            <p className="truncate text-xs leading-none text-muted-foreground">{user.email}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1" />

        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/profile" className={itemClass}>
              <UserIcon className={iconClass} />
              {t("public.nav.myAccount") || t("public.nav.profile") || "My Account"}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/classes" className={itemClass}>
              <GraduationCap className={iconClass} />
              {t("public.nav.myClasses")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/timetable" className={itemClass}>
              <CalendarDays className={iconClass} />
              {t("public.nav.timetable")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/payments" className={itemClass}>
              <CreditCard className={iconClass} />
              {t("public.nav.paymentsAndReceipts") || t("public.nav.payments")}
            </Link>
          </DropdownMenuItem>
          {!isStudent ? (
            <DropdownMenuItem asChild>
              <Link href="/admin" className={itemClass}>
                <LayoutDashboard className={iconClass} />
                {t("public.nav.dashboard")}
              </Link>
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="my-1" />
        <DropdownMenuItem onClick={handleLogout} variant="destructive" className={itemClass}>
          <LogOut className="size-4" />
          {t("public.nav.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
