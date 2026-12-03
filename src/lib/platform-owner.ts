/** Matches the API's canonical root account and platform owner role. */
export const PLATFORM_OWNER_EMAIL = "unzoysa.un@gmail.com";

export function isRootPlatformOwner(email?: string | null): boolean {
  return (email ?? "").toLowerCase() === PLATFORM_OWNER_EMAIL.toLowerCase();
}

export function isPlatformOwner(user: { email?: unknown; role?: unknown } | null): boolean {
  return user?.role === "SUPER_ADMIN" || isRootPlatformOwner(typeof user?.email === "string" ? user.email : null);
}
