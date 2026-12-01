"use client";

import { useEffect, useState, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Trophy, Medal, Sparkles, Flame, Loader2, Award, Clock } from "lucide-react";

import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/hooks/use-i18n";
import { cn } from "@/lib/utils";
import { safeJson } from "@/lib/safe-json";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

interface LeaderboardUser {
  id: string;
  name: string;
  avatarUrl?: string;
  totalScore: number;
  timeTakenSeconds?: number;
  rank: number;
}

interface LeaderboardResponse {
  data: LeaderboardUser[];
  modules: { id: string; title: Record<string, string> | string }[];
}

export function LeaderboardView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale } = useI18n();

  const [timeframe, setTimeframe] = useState<"weekly" | "all_time">(
    (searchParams.get("timeframe") as "weekly" | "all_time") || "all_time",
  );
  const [moduleId, setModuleId] = useState<string>(searchParams.get("module") || "all");

  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [availableModules, setAvailableModules] = useState<{ id: string; title: Record<string, string> | string }[]>(
    [],
  );

  useEffect(() => {
    let cancelled = false;

    async function fetchLeaderboard() {
      setLoading(true);
      try {
        const query = new URLSearchParams();
        query.set("timeframe", timeframe);
        if (moduleId !== "all") query.set("module", moduleId);

        const res = await fetch(`${APP_CONFIG.apiUrl}/public/leaderboard?${query.toString()}`);
        if (!res.ok) throw new Error("Failed to load");

        const data = await safeJson<LeaderboardResponse>(res);
        if (!cancelled && data) {
          setUsers(data.data || []);
          if (data.modules) setAvailableModules(data.modules);
        }
      } catch {
        if (!cancelled) setUsers([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchLeaderboard();

    return () => {
      cancelled = true;
    };
  }, [timeframe, moduleId]);

  const updateFilters = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, value);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  const topThree = useMemo(() => users.slice(0, 3), [users]);
  const restUsers = useMemo(() => users.slice(3), [users]);

  // Reorder top 3 for podium display (2nd, 1st, 3rd)
  const podium = useMemo(() => {
    if (topThree.length === 0) return [];
    if (topThree.length === 1) return [null, topThree[0], null];
    if (topThree.length === 2) return [topThree[1], topThree[0], null];
    return [topThree[1], topThree[0], topThree[2]];
  }, [topThree]);

  return (
    <div className="flex w-full flex-col space-y-6 sm:space-y-8">
      {/* Header Section */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 text-kd-primary">
          <Trophy className="size-4" />
          <span className="text-xs font-bold uppercase tracking-widest">Wall of Fame</span>
        </div>
        <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight text-kd-text sm:text-[34px]">
          Global Leaderboard
        </h1>
        <p className="max-w-2xl text-sm text-kd-text-muted sm:text-base">
          Compete with students across the island, achieve top scores, and earn your place among the elite scholars.
        </p>
      </div>

      {/* Filters Section */}
      <div className="flex w-full max-w-5xl flex-col items-center justify-between gap-3 rounded-2xl border border-kd-border bg-kd-surface p-3 sm:flex-row">
        <Tabs
          value={timeframe}
          onValueChange={(val) => {
            setTimeframe(val as "weekly" | "all_time");
            updateFilters("timeframe", val);
          }}
          className="w-full sm:w-auto"
        >
          <TabsList className="grid min-h-11 w-full grid-cols-2 rounded-lg bg-kd-surface-alt p-1 text-kd-text-muted">
            <TabsTrigger
              value="weekly"
              className="rounded-lg text-sm font-semibold transition-colors hover:text-kd-text data-[state=active]:bg-kd-surface data-[state=active]:text-kd-primary data-[state=active]:shadow-2xs dark:data-[state=active]:border-kd-border dark:data-[state=active]:bg-kd-surface dark:data-[state=active]:text-kd-primary"
            >
              <Flame className="mr-1.5 size-4" />
              Weekly Top
            </TabsTrigger>
            <TabsTrigger
              value="all_time"
              className="rounded-lg text-sm font-semibold transition-colors hover:text-kd-text data-[state=active]:bg-kd-surface data-[state=active]:text-kd-primary data-[state=active]:shadow-2xs dark:data-[state=active]:border-kd-border dark:data-[state=active]:bg-kd-surface dark:data-[state=active]:text-kd-primary"
            >
              <Award className="mr-1.5 size-4" />
              All Time
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="w-full sm:w-[260px]">
          <Select
            value={moduleId}
            onValueChange={(val) => {
              setModuleId(val);
              updateFilters("module", val);
            }}
          >
            <SelectTrigger className="w-full rounded-lg border-kd-border bg-kd-surface text-kd-text shadow-2xs transition hover:border-kd-primary/40 data-[size=default]:h-11 dark:bg-kd-surface dark:hover:bg-kd-surface-alt">
              <SelectValue placeholder="All Modules" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-kd-border bg-kd-surface text-kd-text shadow-md">
              <SelectItem value="all" className="focus:bg-kd-surface-alt focus:text-kd-text">
                Overall (All Modules)
              </SelectItem>
              {availableModules.map((m) => (
                <SelectItem key={m.id} value={m.id} className="focus:bg-kd-surface-alt focus:text-kd-text">
                  {typeof m.title === "string" ? m.title : m.title[locale] || m.title["en"] || "Unknown"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Content Section */}
      <div className="flex w-full max-w-5xl flex-col space-y-6">
        {loading ? (
          <div className="flex h-64 flex-col items-center justify-center space-y-4">
            <Loader2 className="size-10 animate-spin text-kd-primary" />
            <p className="animate-pulse text-sm font-medium text-kd-text-muted">Calculating rankings...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center space-y-3 rounded-2xl border border-dashed border-kd-border bg-kd-surface">
            <div className="flex size-14 items-center justify-center rounded-full bg-kd-surface-alt">
              <Trophy className="size-6 text-kd-text-muted" />
            </div>
            <h3 className="text-lg font-semibold text-kd-text">No rankings yet</h3>
            <p className="text-sm text-kd-text-muted">Be the first to claim a spot on the leaderboard!</p>
          </div>
        ) : (
          <>
            {/* Podium */}
            {topThree.length > 0 && (
              <div className="flex flex-row items-end justify-center gap-2 pt-12 sm:gap-5">
                {podium.map((user, idx) => {
                  if (!user) return <div key={idx} className="w-full max-w-40" />;
                  const isFirst = idx === 1;
                  const isSecond = idx === 0;
                  const isThird = idx === 2;

                  return (
                    <div
                      key={user.id}
                      className={cn(
                        "relative flex min-w-0 flex-col items-center",
                        isFirst ? "z-20 w-full max-w-48" : "z-10 w-full max-w-40",
                        isSecond && "order-1",
                        isFirst && "order-2 -mt-12",
                        isThird && "order-3",
                      )}
                    >
                      {/* Avatar */}
                      <div className="relative mb-4 flex flex-col items-center">
                        {isFirst && <Trophy className="absolute -top-10 size-10 text-amber-600 dark:text-amber-300" />}
                        {isSecond && <Medal className="absolute -top-8 size-8 text-slate-300 drop-shadow-md" />}
                        {isThird && <Medal className="absolute -top-8 size-8 text-amber-700 drop-shadow-md" />}

                        <div
                          className={cn(
                            "flex items-center justify-center overflow-hidden rounded-full border-4 bg-kd-surface shadow-sm",
                            isFirst ? "size-20 sm:size-28 border-amber-400" : "size-16 sm:size-20",
                            isSecond && "border-slate-300",
                            isThird && "border-amber-700",
                          )}
                        >
                          {user.avatarUrl ? (
                            <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
                          ) : (
                            <span className={cn("font-bold text-kd-text-muted", isFirst ? "text-4xl" : "text-3xl")}>
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <Badge
                          className={cn(
                            "absolute -bottom-3 rounded-full border-2 border-kd-surface px-2.5 py-0.5 text-xs font-extrabold shadow-sm",
                            isFirst
                              ? "bg-amber-400 text-amber-950"
                              : isSecond
                                ? "bg-slate-300 text-slate-800"
                                : "bg-amber-700 text-amber-50",
                          )}
                        >
                          #{user.rank}
                        </Badge>
                      </div>

                      {/* Info */}
                      <div className="flex w-full flex-col items-center rounded-2xl border border-kd-border bg-kd-surface p-3 text-center shadow-2xs sm:p-4">
                        <span
                          className={cn(
                            "truncate w-full font-bold",
                            isFirst ? "text-lg text-kd-text" : "text-base text-kd-text",
                          )}
                        >
                          {user.name}
                        </span>
                        <div className="mt-1 flex items-center justify-center gap-1.5 text-kd-primary">
                          <Sparkles className="size-4" />
                          <span className={cn("font-black tracking-tight", isFirst ? "text-2xl" : "text-lg")}>
                            {user.totalScore}
                          </span>
                        </div>
                        {user.timeTakenSeconds !== undefined && (
                          <div className="mt-2 flex items-center gap-1 text-[11px] font-medium text-kd-text-muted">
                            <Clock className="size-3" />
                            {Math.floor(user.timeTakenSeconds / 60)}m {user.timeTakenSeconds % 60}s
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* List for rest */}
            {restUsers.length > 0 && (
              <div className="flex flex-col gap-3 rounded-2xl border border-kd-border bg-kd-surface-alt p-2 sm:p-4">
                {restUsers.map((user) => (
                  <div
                    key={user.id}
                    className="group flex items-center justify-between rounded-2xl border border-kd-border bg-kd-surface p-3 shadow-2xs transition-colors hover:border-kd-primary/40 sm:p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex w-8 items-center justify-center font-[family-name:var(--font-jakarta)] text-lg font-bold text-kd-text-muted">
                        {user.rank}
                      </div>
                      <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-kd-surface-alt text-kd-text-muted sm:size-12">
                        {user.avatarUrl ? (
                          <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-lg font-bold uppercase">{user.name.charAt(0)}</span>
                        )}
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <span className="break-words font-semibold text-kd-text transition-colors group-hover:text-kd-primary">
                          {user.name}
                        </span>
                        {user.timeTakenSeconds !== undefined && (
                          <span className="flex items-center gap-1 text-xs font-medium text-kd-text-muted">
                            <Clock className="size-3" />
                            {Math.floor(user.timeTakenSeconds / 60)}m {user.timeTakenSeconds % 60}s
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-xl bg-kd-surface-alt px-3 py-1.5 sm:px-4 sm:py-2">
                      <span className="font-[family-name:var(--font-jakarta)] text-lg font-black text-kd-primary sm:text-xl">
                        {user.totalScore}
                      </span>
                      <span className="text-xs font-bold uppercase text-kd-text-muted sm:text-sm">pts</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
