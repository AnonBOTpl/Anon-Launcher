import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Copy, Minus, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";

function useBreadcrumb(): string | null {
  const { t } = useTranslation();
  const location = useLocation();
  const segments = location.pathname.split("/").filter(Boolean);

  if (segments[0] === "instance" && segments[1]) {
    return `${t("sidepanel.dashboard")} / ${decodeURIComponent(segments[1])}`;
  }
  if (segments[0] === "console" && segments[1]) {
    return `${t("console.title")} / ${decodeURIComponent(segments[1])}`;
  }
  if (segments[0] === "create") return t("sidepanel.create");
  if (segments[0] === "settings") return t("settings.title");
  return null;
}

export function Titlebar() {
  const { t } = useTranslation();
  const win = useMemo(() => getCurrentWindow(), []);
  const [isMaximized, setIsMaximized] = useState(false);
  const breadcrumb = useBreadcrumb();

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    let cancelled = false;

    win
      .isMaximized()
      .then((v) => {
        if (!cancelled) setIsMaximized(v);
      })
      .catch(() => {});

    win
      .onResized(async () => {
        try {
          setIsMaximized(await win.isMaximized());
        } catch {
          // window may be closing
        }
      })
      .then((fn) => {
        if (cancelled) fn();
        else unlisten = fn;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [win]);

  const toggleMaximize = async () => {
    try {
      if (await win.isMaximized()) await win.unmaximize();
      else await win.maximize();
    } catch {
      // ignore — e.g. running outside Tauri
    }
  };

  // Manual drag: data-tauri-drag-region alone proved unreliable for the
  // empty middle of the bar, so dragging is driven explicitly here.
  const handleDragStart = async (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;
    try {
      await win.startDragging();
    } catch {
      // ignore — e.g. running outside Tauri
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    void toggleMaximize();
  };

  const btnClass =
    "flex h-10 w-[46px] items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

  return (
    <div
      onMouseDown={handleDragStart}
      onDoubleClick={handleDoubleClick}
      className="flex h-10 shrink-0 cursor-default items-stretch justify-between border-b border-border/60 bg-sidebar-background/80 backdrop-blur-sm select-none"
    >
      {/* Lewa strona — logo / nazwa / breadcrumb */}
      <div className="pointer-events-none flex min-w-0 items-center gap-2.5 pl-3.5">
        <img src="/icon.png" alt="" className="h-5 w-5 rounded-[5px]" />
        <span className="text-[13px] font-semibold tracking-wide">AnonLauncher</span>
        {breadcrumb && (
          <span className="ml-3 hidden truncate text-xs text-muted-foreground sm:block">
            {breadcrumb}
          </span>
        )}
      </div>

      {/* Prawa strona — przyciski sterowania oknem */}
      <div className="flex items-stretch">
        <button
          type="button"
          aria-label={t("window.minimize")}
          title={t("window.minimize")}
          onClick={() => win.minimize().catch(() => {})}
          className={btnClass}
        >
          <Minus size={15} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label={isMaximized ? t("window.restore") : t("window.maximize")}
          title={isMaximized ? t("window.restore") : t("window.maximize")}
          onClick={toggleMaximize}
          className={btnClass}
        >
          {isMaximized ? (
            <Copy size={13} strokeWidth={1.5} />
          ) : (
            <Square size={13} strokeWidth={1.5} />
          )}
        </button>
        <button
          type="button"
          aria-label={t("window.close")}
          title={t("window.close")}
          onClick={() => win.close().catch(() => {})}
          className={cn(btnClass, "hover:bg-[#e81123] hover:text-white")}
        >
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
