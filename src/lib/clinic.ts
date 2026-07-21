export function getClinicSlugFromLocation(): string | null {
  if (typeof window === "undefined") return null;

  const fromEnv = process.env.NEXT_PUBLIC_CLINIC_SLUG?.trim();
  if (fromEnv) return fromEnv.toLowerCase();

  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("clinic")?.trim();
  if (fromQuery) return fromQuery.toLowerCase();

  const host = window.location.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith("github.io")
  ) {
    return null;
  }

  const parts = host.split(".");
  if (parts.length >= 3) {
    return parts[0];
  }

  return null;
}

export function branchDisplayName(
  branch: { name_kk?: string; name_ru?: string; name: string },
  locale: string,
): string {
  if (locale === "kk" && branch.name_kk) return branch.name_kk;
  if (branch.name_ru) return branch.name_ru;
  return branch.name;
}
