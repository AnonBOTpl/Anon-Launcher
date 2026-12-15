import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { MoreHorizontal, Pencil, Play, Trash2 } from "lucide-react";
import type { InstanceManifest } from "@/types/instance";
import { cn } from "@/lib/utils";
import DeleteInstanceDialog from "@/components/DeleteInstanceDialog";
import EditInstanceDialog from "@/components/EditInstanceDialog";
import InstanceIcon from "@/components/InstanceIcon";
import { accentCoverGradient, loaderBadgeClasses } from "@/lib/loader-covers";

type LaunchStatus =
  | { type: "idle" }
  | { type: "running"; pid: number };

interface InstanceCardProps {
  instance: InstanceManifest;
  onDeleted?: () => void;
}

function InstanceCard({ instance, onDeleted }: InstanceCardProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // ── Process status ───────────────────────────────────────────────
  const [launchStatus, setLaunchStatus] = useState<LaunchStatus>({ type: "idle" });

  useEffect(() => {
    // Check current process status on mount
    invoke<{ type: string; pid?: number }>("get_instance_status", {
      instanceName: instance.name,
    })
      .then((result) => {
        if (result.type === "running" && result.pid) {
          setLaunchStatus({ type: "running", pid: result.pid });
        }
      })
      .catch(() => {});

    // Listen for launch/stop events
    const unlisteners: UnlistenFn[] = [];

    async function setup() {
      const unlistenLaunched = await listen<{
        instanceName: string;
        pid: number;
      }>("instance:launched", (event) => {
        if (event.payload.instanceName === instance.name) {
          setLaunchStatus({ type: "running", pid: event.payload.pid });
        }
      });
      unlisteners.push(unlistenLaunched);

      const unlistenStopped = await listen<{
        instanceName: string;
      }>("instance:stopped", (event) => {
        if (event.payload.instanceName === instance.name) {
          setLaunchStatus({ type: "idle" });
        }
      });
      unlisteners.push(unlistenStopped);
    }

    setup();

    return () => {
      for (const unlisten of unlisteners) {
        unlisten();
      }
    };
  }, [instance.name]);

  const ramGB = (instance.ram / 1024).toFixed(1);
  const isRunning = launchStatus.type === "running";
  const cover = accentCoverGradient;

  const lastPlayed = instance.lastPlayedAt
    ? new Date(instance.lastPlayedAt).toLocaleDateString(i18n.language, {
        day: "numeric",
        month: "short",
      })
    : null;

  const openInstance = (autolaunch = false) => {
    const base = `/instance/${encodeURIComponent(instance.name)}`;
    navigate(autolaunch ? `${base}?autolaunch=1` : base);
  };

  return (
    <>
      <div
        onClick={() => openInstance(false)}
        className={cn(
          "group relative flex cursor-pointer flex-col rounded-xl border bg-card shadow-sm transition-all hover:border-foreground/20 hover:shadow-md active:scale-[0.99]",
          isRunning ? "animate-running-glow border-primary/40" : "border-border",
        )}
      >
        {/* Cover */}
        <div
          className="relative h-[68px] rounded-t-xl"
          style={{ background: cover }}
        >
          <div className="pointer-events-none absolute inset-0 rounded-t-xl bg-gradient-to-b from-white/5 to-black/20" />
          {isRunning && (
            <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-black/30 px-2 py-0.5 backdrop-blur-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span className="text-[10px] font-medium text-emerald-300">
                {t("instance.running")}
              </span>
            </div>
          )}
        </div>

        {/* Icon tile overlapping the cover */}
        <div className="relative z-10 -mt-6 px-4">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-[13px] border border-white/10 shadow-md"
            style={{ background: cover }}
          >
            <InstanceIcon instance={instance} size={24} />
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-1.5 px-4 pb-4 pt-3">
          <h3 className="truncate font-semibold leading-tight">{instance.name}</h3>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono">MC {instance.mcVersion}</span>
            <span className="text-muted-foreground/40">·</span>
            <span className="font-mono">{ramGB} GB</span>
          </div>
          <div>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium",
                loaderBadgeClasses[instance.loader],
              )}
            >
              {instance.loader === "vanilla"
                ? t("loader.vanilla")
                : instance.loader === "neoforge"
                  ? t("loader.neoforgeVersion", { version: instance.loaderVersion })
                  : t("loader.fabricVersion", { version: instance.loaderVersion })}
            </span>
          </div>

          {/* Footer: stats + play + more */}
          <div className="mt-2.5 flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-[11.5px] text-muted-foreground">
              {instance.launchCount ? `${instance.launchCount}×` : "—"}
              {lastPlayed && (
                <>
                  <span className="mx-1.5 text-muted-foreground/40">·</span>
                  {lastPlayed}
                </>
              )}
            </span>

            {isRunning ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  openInstance(false);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-emerald-500/30 bg-emerald-500/10 px-3 text-[13px] font-semibold text-emerald-500 transition-colors hover:bg-emerald-500/20"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {t("instance.running")}
              </button>
            ) : (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  openInstance(true);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-gradient-to-r from-primary to-primary/80 px-3.5 text-[13px] font-semibold text-white shadow-md shadow-primary/20 transition-all hover:brightness-110 active:scale-[0.97]"
              >
                <Play size={13} fill="currentColor" strokeWidth={0} />
                {t("instance.launch")}
              </button>
            )}

            <div className="relative">
              {menuOpen && (
                <button
                  aria-hidden
                  tabIndex={-1}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                  }}
                  className="fixed inset-0 z-20 cursor-default"
                />
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((o) => !o);
                }}
                aria-label={t("dashboard.moreActions")}
                title={t("dashboard.moreActions")}
                className="relative z-30 flex h-8 w-8 items-center justify-center rounded-[10px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <MoreHorizontal size={17} />
              </button>
              {menuOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-[calc(100%+6px)] right-0 z-30 min-w-[170px] rounded-xl border border-border bg-popover p-1 shadow-xl"
                >
                  <button
                    disabled={isRunning}
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      if (!isRunning) setEditDialogOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Pencil size={15} className="text-muted-foreground" />
                    {t("instance.edit")}
                  </button>
                  <button
                    disabled={isRunning}
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      if (!isRunning) setDeleteDialogOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 size={15} />
                    {t("instance.delete")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit dialog */}
      <EditInstanceDialog
        instanceName={instance.name}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onUpdated={onDeleted}
      />

      {/* Delete dialog */}
      <DeleteInstanceDialog
        instanceName={instance.name}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onDeleted={onDeleted}
      />
    </>
  );
}

export default InstanceCard;
