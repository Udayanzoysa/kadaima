"use client";

import { useEffect, useRef, useState } from "react";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { Bell, CalendarDays, ChevronDown, CreditCard, GraduationCap, LogOut, Menu, Search, User } from "lucide-react";
import { toast } from "sonner";

import { BrandLogo } from "@/components/brand/brand-logo";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ProfileMenu, type SiteAuthUser } from "@/components/site/profile-menu";
import { PublicSiteFooter } from "@/components/site/public-site-footer";
import { PublicThemeToggle } from "@/components/site/public-theme-toggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { AUTH_CHANGED_EVENT } from "@/lib/auth-redirect";
import { deleteClientCookie, getClientCookie } from "@/lib/cookie.client";
import type { HomepageSeoQuickLink } from "@/lib/public-quizzes";
import { cn } from "@/lib/utils";
import { localize } from "@/types/quiz";

const SupportChatWidget = dynamic(
  () => import("@/components/site/support-chat-widget").then((m) => m.SupportChatWidget),
  { ssr: false },
);

/** Mount chat FAB after idle so its JS/PNG stay off the critical path. */
function DeferredSupportChat() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let idleId: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(() => setReady(true), { timeout: 3000 });
    } else {
      timer = setTimeout(() => setReady(true), 1500);
    }

    return () => {
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, []);

  if (!ready) return null;
  return <SupportChatWidget />;
}

export type PublicNavId =
  | "courses"
  | "quiz"
  | "classes"
  | "timetable"
  | "leaderboard"
  | "in-progress"
  | "my-attempts"
  | "payments";

export function PublicQuizShell({
  children,
  activeNav,
  brandSlot,
  legacyTheme = false,
  standardContainer = !legacyTheme,
  drivingExamLinks = [],
}: {
  children: React.ReactNode;
  activeNav?: PublicNavId;
  brandSlot?: React.ReactNode;
  legacyTheme?: boolean;
  standardContainer?: boolean;
  drivingExamLinks?: HomepageSeoQuickLink[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, t } = useI18n();
  const [authUser, setAuthUser] = useState<SiteAuthUser | null | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const input = searchInputRef.current;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && input?.offsetParent) {
        event.preventDefault();
        input.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    void pathname;
    setMobileMenuOpen(false);
  }, [pathname]);

  // Auth sync
  useEffect(() => {
    let cancelled = false;

    const syncAuth = async () => {
      const token = getClientCookie("session_token");
      if (!token) {
        if (!cancelled) setAuthUser(null);
        return;
      }
      try {
        const res = await fetch(`${APP_CONFIG.apiUrl}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          deleteClientCookie("session_token");
          if (!cancelled) setAuthUser(null);
          return;
        }
        const data = await res.json();
        if (!cancelled) {
          setAuthUser({ name: data.name, email: data.email, team: data.team });
        }
      } catch {
        if (!cancelled) setAuthUser(null);
      }
    };

    void syncAuth();
    window.addEventListener(AUTH_CHANGED_EVENT, syncAuth);
    window.addEventListener("focus", syncAuth);
    return () => {
      cancelled = true;
      window.removeEventListener(AUTH_CHANGED_EVENT, syncAuth);
      window.removeEventListener("focus", syncAuth);
    };
  }, []);

  const isQuizSurface = pathname === "/quiz" || pathname.startsWith("/quiz/") || pathname.startsWith("/results/");
  const coursesActive = pathname === "/" || pathname.startsWith("/courses") || activeNav === "courses";
  const quizzesActive = pathname === "/quiz" || pathname.startsWith("/quiz/") || pathname.startsWith("/results/") || activeNav === "quiz";
  const teachersActive = pathname === "/teachers" || pathname.startsWith("/t/");
  const learningLinks = [
    { href: "/classes", label: t("public.nav.myClasses"), icon: GraduationCap, id: "classes" },
    { href: "/timetable", label: t("public.nav.timetable"), icon: CalendarDays, id: "timetable" },
    {
      href: "/payments",
      label: t("public.nav.paymentsAndReceipts") || "Payments & Receipts",
      icon: CreditCard,
      id: "payments",
    },
  ];
  const isLearningActive = learningLinks.some(
    ({ href, id }) => activeNav === id || pathname === href || pathname.startsWith(href + "/"),
  );

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const query = searchQuery.trim();
    const searchPath = isQuizSurface ? "/quiz" : "/courses";
    router.push(query ? searchPath + "?q=" + encodeURIComponent(query) : searchPath);
  };
  const handleNotificationClick = () => {
    toast.info(t("customer.noNotifications"), {
      description: t(isQuizSurface ? "customer.quizNotificationsHint" : "customer.notificationsHint"),
    });
  };

  const themeClass = legacyTheme ? "public-legacy-theme" : "public-site-theme";
  const navLinkClass =
    "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors";
  const navStateClass = (active: boolean) =>
    active ? "bg-accent font-semibold text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground";
  const iconButtonClass =
    "inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
  const loginClass =
    "inline-flex min-h-9 items-center justify-center rounded-lg border border-primary px-3.5 text-xs font-semibold text-primary transition-colors hover:bg-accent";
  const registerClass =
    "inline-flex min-h-9 items-center justify-center rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90";
  const languageClass =
    "rounded-lg border-0 bg-transparent px-2.5 text-sm font-medium text-foreground shadow-none hover:bg-accent hover:text-foreground [&_svg]:text-muted-foreground";
  const menuContentClass = cn(themeClass, "w-60 rounded-xl border border-border p-1.5 shadow-lg ring-0");
  const menuItemClass = "min-h-10 cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-sm";

  return (
    <div
      className={cn(
        themeClass,
        "relative flex min-h-dvh flex-col",
        legacyTheme ? "bg-[#F6F9FD] text-[#12243E]" : "bg-kd-bg text-kd-text",
      )}
    >
      <header
        className={cn(
          "sticky top-0 z-40 border-b backdrop-blur-md",
          legacyTheme ? "border-[#DFE7F1] bg-white/95" : "border-kd-border bg-kd-surface/95",
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center justify-between gap-3",
            standardContainer ? "public-container" : "mx-auto w-full max-w-7xl px-3 sm:px-6",
          )}
        >
          <div className="flex min-w-0 items-center gap-4 xl:gap-6">
            {brandSlot ? (
              <div className="flex min-w-0 items-center">{brandSlot}</div>
            ) : (
              <Link href="/" className="flex shrink-0 items-center">
                <BrandLogo className="h-7 w-auto sm:h-8 lg:h-9" priority />
              </Link>
            )}
            <nav className="hidden shrink-0 items-center gap-1 lg:flex" aria-label={t("customer.mainNav")}>
              <Link
                href="/courses"
                className={cn(navLinkClass, navStateClass(coursesActive))}
                aria-current={pathname === "/courses" ? "page" : undefined}
              >
                {t("customer.courses")}
              </Link>
              <Link
                href="/quiz"
                className={cn(navLinkClass, navStateClass(quizzesActive))}
                aria-current={quizzesActive ? "page" : undefined}
              >
                {t("public.breadcrumbQuizzes") || "Quizzes"}
              </Link>
              <Link
                href="/teachers"
                className={cn(navLinkClass, navStateClass(teachersActive))}
                aria-current={pathname === "/teachers" ? "page" : undefined}
              >
                {t("customer.teachers")}
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      navLinkClass,
                      navStateClass(isLearningActive),
                      "data-[state=open]:bg-accent data-[state=open]:text-foreground",
                    )}
                  >
                    {t("public.nav.myLearning") || "My Learning"}
                    <ChevronDown className="size-3.5" aria-hidden />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" sideOffset={8} className={menuContentClass}>
                  {learningLinks.map(({ href, label, icon: Icon }) => (
                    <DropdownMenuItem key={href} asChild className={menuItemClass}>
                      <Link href={href} aria-current={pathname === href ? "page" : undefined}>
                        <Icon className="size-4 text-muted-foreground" aria-hidden />
                        {label}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <search className="hidden md:block">
              <form
                onSubmit={handleSearchSubmit}
                className="flex h-10 w-40 items-center gap-2 rounded-lg border border-border bg-background px-3 focus-within:ring-2 focus-within:ring-ring/40 xl:w-56"
              >
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  aria-label={t(isQuizSurface ? "customer.searchQuizzes" : "customer.searchCourses")}
                  placeholder={
                    t(isQuizSurface ? "public.nav.searchPlaceholder" : "customer.searchCourses")
                  }
                  className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
                <kbd className="hidden shrink-0 rounded border border-border bg-card px-1 text-[10px] text-muted-foreground xl:inline">
                  Ctrl K
                </kbd>
              </form>
            </search>

            <div className="hidden items-center gap-2 lg:flex">
              {!legacyTheme && <PublicThemeToggle />}
              <LanguageSwitcher
                value={locale}
                onChange={setLocale}
                className={languageClass}
                menuClassName={themeClass}
              />
              <button
                type="button"
                onClick={handleNotificationClick}
                className={iconButtonClass}
                aria-label={t("public.nav.notifications") || "Notifications"}
              >
                <Bell className="size-4.5" aria-hidden />
              </button>
              {authUser === undefined ? (
                <div
                  className="h-9 w-36 animate-pulse rounded-lg bg-muted"
                  role="status"
                  aria-label={t("customer.loadingAccount")}
                />
              ) : authUser ? (
                <ProfileMenu user={authUser} themeClass={themeClass} />
              ) : (
                <div className="flex items-center gap-2">
                  <Link href="/login" className={loginClass}>
                    {t("public.nav.login")}
                  </Link>
                  <Link href="/student/register" className={registerClass}>
                    {t("public.nav.register")}
                  </Link>
                </div>
              )}
            </div>

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <button type="button" className={cn(iconButtonClass, "lg:hidden")} aria-label={t("customer.openMenu")}>
                  <Menu className="size-6" aria-hidden />
                </button>
              </SheetTrigger>
              <SheetContent
                aria-describedby={undefined}
                className={cn(themeClass, "w-full max-w-[22rem] gap-3 overflow-y-auto border-border bg-popover p-4")}
              >
                <SheetTitle className="pr-10">{t("customer.menu")}</SheetTitle>
                <nav className="grid gap-1" aria-label={t("customer.mobileNav")}>
                  <Link
                    href="/courses"
                    className={cn(navLinkClass, navStateClass(coursesActive))}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {t("customer.courses")}
                  </Link>
                  <Link
                    href="/quiz"
                    className={cn(navLinkClass, navStateClass(quizzesActive))}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {t("public.breadcrumbQuizzes") || "Quizzes"}
                  </Link>
                  <Link
                    href="/teachers"
                    className={cn(navLinkClass, navStateClass(teachersActive))}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {t("customer.teachers")}
                  </Link>
                  <p className="mt-2 px-3 text-xs font-semibold text-muted-foreground">
                    {t("public.nav.myLearning") || "My Learning"}
                  </p>
                  {learningLinks.map(({ href, label, icon: Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      className={cn(navLinkClass, navStateClass(pathname === href))}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Icon className="size-4" aria-hidden />
                      {label}
                    </Link>
                  ))}
                </nav>

                <div className="grid gap-3 border-t border-border pt-3">
                  {!legacyTheme && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3">
                      <span className="text-sm font-medium">{t("customer.appearance")}</span>
                      <PublicThemeToggle variant="mobile" />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 px-3">
                    <span className="text-sm font-medium">{t("public.nav.language") || "Language"}</span>
                    <LanguageSwitcher
                      value={locale}
                      onChange={setLocale}
                      className={languageClass}
                      menuClassName={themeClass}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleNotificationClick}
                    className={cn(navLinkClass, navStateClass(false))}
                  >
                    <Bell className="size-4" aria-hidden />
                    {t("public.nav.notifications") || "Notifications"}
                  </button>
                </div>

                <div className="grid gap-2 border-t border-border pt-3">
                  {authUser ? (
                    <>
                      <Link
                        href="/profile"
                        className={cn(navLinkClass, navStateClass(pathname === "/profile"))}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <User className="size-4 shrink-0" aria-hidden />
                        <span className="truncate">{authUser.name}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          deleteClientCookie("session_token");
                          window.location.assign("/");
                        }}
                        className={cn(navLinkClass, "text-destructive hover:bg-destructive/10")}
                      >
                        <LogOut className="size-4" aria-hidden />
                        {t("public.nav.logout")}
                      </button>
                    </>
                  ) : authUser === null ? (
                    <div className="grid grid-cols-2 gap-2">
                      <Link href="/login" className={loginClass} onClick={() => setMobileMenuOpen(false)}>
                        {t("public.nav.login")}
                      </Link>
                      <Link href="/student/register" className={registerClass} onClick={() => setMobileMenuOpen(false)}>
                        {t("public.nav.register")}
                      </Link>
                    </div>
                  ) : (
                    <div className="h-9 animate-pulse rounded-lg bg-muted" role="status" aria-label={t("customer.loadingAccount")} />
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">{children}</div>

      <PublicSiteFooter
        isMarketplaceTheme={!legacyTheme}
        standardContainer={standardContainer}
        withMobileNavPad={false}
        copyright={t("public.footerRights").replace("{year}", String(new Date().getFullYear()))}
        appStoresComingSoon={t("public.footer.appStoresComingSoon")}
        aboutSummary={t(legacyTheme ? "public.footer.aboutSummary" : "public.footer.marketplaceSummary")}
        usefulLinksHeading={t("public.footer.usefulLinks")}
        exploreLinksHeading={t("public.footer.forStudents") || "For Students"}
        getAppHeading={t("public.footer.getTheApp")}
        infoEmail={t("public.footer.infoEmail")}
        whatsappDisplay={t("public.footer.whatsappShort")}
        whatsappE164="94775075179"
        emailLabel={t("public.footer.emailShort")}
        poweredByBefore={t("public.footer.poweredBy")}
        poweredByAfter={t("public.footer.techwingSolutions")}
        links={[
          { href: "/courses", label: t("customer.courses") },
          { href: "/lms", label: t("customer.lms") },
          { href: "/teachers", label: t("customer.teachers") },
          { href: "/about", label: t("public.footer.about") },
          { href: "/contact", label: t("public.footer.contact") },
          { href: "/privacy-policy", label: t("public.footer.privacy") },
          { href: "/terms", label: t("public.footer.terms") },
        ]}
        exploreLinks={[
          { href: "/faq", label: t("public.footer.faqs") || "FAQ" },
          { href: "/partner", label: t("public.footer.partner") },
          ...drivingExamLinks.map((exam) => ({
            href: "/quiz/course/" + exam.id,
            label: typeof exam.title === "string" ? exam.title : localize(exam.title, locale),
          })),
        ]}
      />

      <DeferredSupportChat />
    </div>
  );
}
