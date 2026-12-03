const youtubeHosts = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

export function getLessonHttpsUrl(raw?: string | null): URL | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function youtubeStartSeconds(value: string | null) {
  if (value && /^\d{1,8}$/.test(value)) return Number(value);
  const match = value?.match(/^(?:(\d{1,5})h)?(?:(\d{1,5})m)?(?:(\d{1,5})s)?$/i);
  return match ? Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0) : 0;
}

export function getLessonVideoEmbed(url: URL): string | null {
  if (url.port) return null;
  const [first, second] = url.pathname.split("/").filter(Boolean);

  if (url.hostname === "youtu.be" || youtubeHosts.has(url.hostname)) {
    const pathId = ["embed", "shorts", "live", "v"].includes(first) ? second : null;
    const youtubeId = first === "watch" ? url.searchParams.get("v") : pathId;
    const id = url.hostname === "youtu.be" ? first : youtubeId;

    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    const embed = new URL(`https://www.youtube-nocookie.com/embed/${id}`);
    embed.searchParams.set("playsinline", "1");
    embed.searchParams.set("rel", "0");
    const start = youtubeStartSeconds(url.searchParams.get("start") ?? url.searchParams.get("t"));
    if (start > 0) embed.searchParams.set("start", String(start));
    return embed.href;
  }

  const isVimeo = url.hostname === "vimeo.com" || url.hostname === "www.vimeo.com";
  const isVimeoPlayer = url.hostname === "player.vimeo.com" && first === "video";
  const id = isVimeo ? first : isVimeoPlayer ? second : null;
  if (!id || !/^\d+$/.test(id)) return null;
  const embed = new URL(`https://player.vimeo.com/video/${id}`);
  const hash = url.searchParams.get("h") ?? (isVimeo ? second : null);
  if (hash && /^[a-z\d]+$/i.test(hash)) embed.searchParams.set("h", hash);
  return embed.href;
}
