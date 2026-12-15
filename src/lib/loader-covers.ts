import type { LoaderType } from "@/types/instance";

export const accentCoverGradient =
  "radial-gradient(240px 110px at 85% 0%, hsl(var(--primary) / 0.17), transparent 70%), linear-gradient(135deg, hsl(var(--secondary)), hsl(var(--card)))";

/** Shared loader badge colors (light + dark aware). */
export const loaderBadgeClasses: Record<LoaderType, string> = {
  vanilla:
    "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
  fabric:
    "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800",
  neoforge:
    "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-800",
};
