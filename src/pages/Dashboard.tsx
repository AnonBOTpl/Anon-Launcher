import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ChevronDown,
  Link2,
  Monitor,
  Play,
  Plus,
  RefreshCw,
  Search,
  Upload,
  X,
} from "lucide-react";
import { useInstances } from "@/hooks/useInstances";
import InstanceGrid from "@/components/InstanceGrid";
import InstanceIcon from "@/components/InstanceIcon";
import ImportInstanceDialog from "@/components/ImportInstanceDialog";
import ImportFromLinkDialog from "@/components/ImportFromLinkDialog";
import { accentCoverGradient, loaderBadgeClasses } from "@/lib/loader-covers";
import { cn } from "@/lib/utils";
import type { InstanceManifest, LoaderType } from "@/types/instance";

type LoaderFilter = "all" | LoaderType;
type SortBy = "recent" | "most" | "name" | "created";

function Dashboard() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { instances, loading, error, refresh } = useInstances();
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importLinkOpen, setImportLinkOpen] = useState(false);
  const [importMenuOpen, setImportMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loaderFilter, setLoaderFilter] = useState<LoaderFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("recent");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Ctrl/Cmd+K focuses the search field
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const loaderLabel = (inst: InstanceManifest) =>
    inst.loader === "vanilla"
      ? t("loader.vanilla")
      : inst.loader === "neoforge"
        ? t("loader.neoforgeVersion", { version: inst.loaderVersion })
        : t("loader.fabricVersion", { version: inst.loaderVersion });

  // Most recently played instance (falls back to most launched)
  const heroInstance = useMemo(() => {
    if (instances.length === 0) return null;
    return [...instances].sort((a, b) => {
      const byPlayed = (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? "");
      if (byPlayed !== 0) return byPlayed;
      return (b.launchCount ?? 0) - (a.launchCount ?? 0);
    })[0]!;
  }, [instances]);

  const filteredInstances = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let filtered = instances;
    if (q) {
      filtered = filtered.filter((i) => i.name.toLowerCase().includes(q));
    }
    if (loaderFilter !== "all") {
      filtered = filtered.filter((i) => i.loader === loaderFilter);
    }
    const sorted = [...filtered];
    switch (sortBy) {
      case "most":
        sorted.sort(
          (a, b) =>
            (b.launchCount ?? 0) - (a.launchCount ?? 0) ||
            a.name.localeCompare(b.name),
        );
        break;
      case "name":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "created":
        sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      case "recent":
      default:
        sorted.sort(
          (a, b) =>
            (b.lastPlayedAt ?? b.updatedAt).localeCompare(
              a.lastPlayedAt ?? a.updatedAt,
            ) || (b.launchCount ?? 0) - (a.launchCount ?? 0),
        );
    }
    return sorted;
  }, [instances, searchQuery, loaderFilter, sortBy]);

  const openInstance = (inst: InstanceManifest, autolaunch = false) => {
    const base = `/instance/${encodeURIComponent(inst.name)}`;
    navigate(autolaunch ? `${base}?autolaunch=1` : base);
  };

  const chips: { value: LoaderFilter; label: string }[] = [
    { value: "all", label: t("dashboard.allLoaders") },
    { value: "vanilla", label: "Vanilla" },
    { value: "fabric", label: "Fabric" },
    { value: "neoforge", label: "NeoForge" },
  ];

  return (
    <div className="min-h-full">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/50 px-8 py-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t("dashboard.title")}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {t("dashboard.subtitle")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("/create")}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary/80 px-4 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all hover:from-primary/80 hover:to-primary"
          >
            <Plus size={15} strokeWidth={2.4} />
            {t("dashboard.new")}
          </button>

          {/* Import dropdown (ZIP / link) */}
          <div className={cn("relative", importMenuOpen && "z-40")}>
            {importMenuOpen && (
              <button
                aria-hidden
                tabIndex={-1}
                onClick={() => setImportMenuOpen(false)}
                className="fixed inset-0 z-30 cursor-default"
              />
            )}
            <button
              onClick={() => setImportMenuOpen((o) => !o)}
              className="relative z-40 inline-flex h-9 items-center gap-2 rounded-xl border bg-card/60 px-4 text-sm font-medium text-muted-foreground backdrop-blur-sm transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <Upload size={14} strokeWidth={2} />
              {t("dashboard.import")}
              <ChevronDown size={14} strokeWidth={2.2} />
            </button>
            {importMenuOpen && (
              <div className="absolute right-0 top-[calc(100%+6px)] z-40 min-w-[200px] rounded-xl border border-border bg-popover p-1 shadow-xl">
                <button
                  onClick={() => {
                    setImportMenuOpen(false);
                    setImportDialogOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                >
                  <Upload size={15} strokeWidth={1.9} className="text-muted-foreground" />
                  {t("dashboard.importZip")}
                </button>
                <button
                  onClick={() => {
                    setImportMenuOpen(false);
                    setImportLinkOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                >
                  <Link2 size={15} strokeWidth={1.9} className="text-muted-foreground" />
                  {t("dashboard.importLink")}
                </button>
              </div>
            )}
          </div>

          <button
            onClick={refresh}
            disabled={loading}
            title={t("dashboard.refresh")}
            aria-label={t("dashboard.refresh")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border bg-card/60 text-muted-foreground backdrop-blur-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
          >
            <RefreshCw size={15} strokeWidth={2} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      <div className="p-8 pt-6">
        {error && (
          <div className="mb-6 rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-xl border border-border/50 bg-card/60 p-5"
              >
                <div className="h-10 w-10 rounded-lg bg-muted" />
                <div className="mt-5 h-4 w-2/3 rounded bg-muted" />
                <div className="mt-2 h-3 w-1/2 rounded bg-muted" />
                <div className="mt-4 h-6 w-24 rounded-md bg-muted" />
              </div>
            ))}
          </div>
        )}

        {/* Hero: continue playing */}
        {!loading && !error && heroInstance && (
          <div className="relative mb-7 overflow-hidden rounded-2xl border border-border/60 bg-card">
            <div
              className="pointer-events-none absolute inset-0"
              style={{ background: accentCoverGradient }}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-card/60" />
            <div className="relative flex flex-wrap items-center gap-5 p-6">
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/10 shadow-lg"
                style={{ background: accentCoverGradient }}
              >
                <InstanceIcon instance={heroInstance} size={34} />
              </div>
              <div className="min-w-[200px] flex-1">
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                  {t("dashboard.continuePlaying")}
                </div>
                <div className="mt-0.5 truncate text-xl font-bold tracking-tight">
                  {heroInstance.name}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
                      loaderBadgeClasses[heroInstance.loader],
                    )}
                  >
                    {loaderLabel(heroInstance)}
                  </span>
                  <span className="font-mono text-[13px]">MC {heroInstance.mcVersion}</span>
                  <span className="text-muted-foreground/40">·</span>
                  {heroInstance.lastPlayedAt ? (
                    <span>{t("dashboard.lastPlayed", { date: fmtDate(heroInstance.lastPlayedAt) })}</span>
                  ) : (
                    <span>{heroInstance.launchCount ?? 0}×</span>
                  )}
                </div>
              </div>
              <button
                onClick={() => openInstance(heroInstance, true)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary/80 px-6 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all hover:shadow-primary/40 hover:from-primary/80 hover:to-primary active:scale-[0.97]"
              >
                <Play size={16} fill="currentColor" strokeWidth={0} />
                {t("instance.launch")}
              </button>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && instances.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border/50 py-32">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
              <Monitor size={40} strokeWidth={1.5} className="text-primary" />
            </div>
            <h3 className="text-xl font-semibold">{t("dashboard.noInstances")}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {t("dashboard.noInstancesHint")}
            </p>
            <button
              onClick={() => navigate("/create")}
              className="mt-8 inline-flex h-11 items-center gap-2.5 rounded-xl bg-gradient-to-r from-primary to-primary/80 px-6 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:shadow-primary/40 hover:from-primary/80 hover:to-primary"
            >
              <Plus size={16} strokeWidth={2.4} />
              {t("dashboard.new")}
            </button>
          </div>
        )}

        {/* Search + filters + sort */}
        {!loading && !error && instances.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] flex-1 sm:max-w-md">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("dashboard.searchPlaceholder")}
                className="h-9 w-full rounded-xl border border-border/50 bg-card/60 pl-9 pr-16 text-sm text-foreground outline-none backdrop-blur-sm transition-all placeholder:text-muted-foreground/50 focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
              />
              {searchQuery ? (
                <button
                  onClick={() => setSearchQuery("")}
                  aria-label={t("dashboard.clearSearch")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X size={15} />
                </button>
              ) : (
                <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:block">
                  Ctrl K
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {chips.map((chip) => (
                <button
                  key={chip.value}
                  onClick={() => setLoaderFilter(chip.value)}
                  className={cn(
                    "h-8 rounded-full border px-3.5 text-xs font-semibold transition-colors",
                    loaderFilter === chip.value
                      ? "border-primary/40 bg-primary/15 text-primary"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              aria-label={t("dashboard.sortRecent")}
              className="h-9 rounded-xl border border-border bg-card px-2.5 text-[13px] font-medium text-foreground outline-none focus:border-primary/50"
            >
              <option value="recent">{t("dashboard.sortRecent")}</option>
              <option value="most">{t("dashboard.sortMostLaunched")}</option>
              <option value="name">{t("dashboard.sortName")}</option>
              <option value="created">{t("dashboard.sortCreated")}</option>
            </select>

            <span className="text-xs text-muted-foreground">
              {t("dashboard.instanceCount", { count: filteredInstances.length })}
            </span>
          </div>
        )}

        {!loading && instances.length > 0 && (
          <div className="animate-page-enter">
            {filteredInstances.length > 0 ? (
              <InstanceGrid
                instances={filteredInstances}
                onInstanceDeleted={refresh}
              />
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border/50 py-24">
                <Search size={32} strokeWidth={1.5} className="mb-4 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">{t("dashboard.noSearchResults")}</p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setLoaderFilter("all");
                  }}
                  className="mt-3 text-xs text-primary hover:underline"
                >
                  {t("dashboard.clearSearch")}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <ImportInstanceDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImported={refresh}
      />
      <ImportFromLinkDialog
        open={importLinkOpen}
        onOpenChange={setImportLinkOpen}
        onImported={refresh}
      />
    </div>
  );
}

export default Dashboard;
