import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LayoutGrid, Moon, PanelLeft, Plus, Settings, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import AccountSwitcher from "@/components/AccountSwitcher";
import InstanceIcon from "@/components/InstanceIcon";
import { useInstances } from "@/hooks/useInstances";
import { accentCoverGradient } from "@/lib/loader-covers";
import { applyAccentHue, getAccentHue } from "@/lib/accents";

const COLLAPSED_KEY = "anon_sidebar_collapsed";

function Sidebar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { instances } = useInstances();

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return localStorage.getItem(COLLAPSED_KEY) === "1";
  });
  const [isDark, setIsDark] = useState(() => {
    return document.documentElement.classList.contains("dark");
  });

  useEffect(() => {
    localStorage.setItem(COLLAPSED_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  const toggleTheme = () => {
    const newDark = !isDark;
    setIsDark(newDark);
    document.documentElement.classList.toggle("dark", newDark);
    applyAccentHue(getAccentHue());
  };

  const recent = [...instances]
    .filter((i) => i.lastPlayedAt || (i.launchCount ?? 0) > 0)
    .sort((a, b) =>
      (b.lastPlayedAt ?? b.updatedAt).localeCompare(a.lastPlayedAt ?? a.updatedAt),
    )
    .slice(0, 2);

  const navItemClass = (active: boolean) =>
    cn(
      "flex h-[38px] w-full items-center gap-3 rounded-[10px] px-2.5 text-sm font-medium transition-colors",
      collapsed && "justify-center px-0",
      active
        ? "relative bg-primary/15 font-semibold text-primary"
        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
    );

  const isActive = (path: string) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col gap-0.5 overflow-hidden border-r border-border/50 bg-sidebar-background/95 px-2.5 py-3 backdrop-blur-xl transition-[width] duration-200",
        collapsed ? "w-16" : "w-[232px]",
      )}
    >
      {/* Zwiń / rozwiń */}
      <button
        onClick={() => setCollapsed((c) => !c)}
        title={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
        className={navItemClass(false)}
      >
        <PanelLeft size={19} strokeWidth={1.8} className="shrink-0" />
        {!collapsed && <span>{t("sidebar.collapse")}</span>}
      </button>

      {!collapsed && (
        <div className="px-2.5 pb-1 pt-3.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60">
          {t("sidebar.menu")}
        </div>
      )}
      {collapsed && <div className="mx-2 my-2.5 border-t border-border/50" />}

      {/* Nawigacja */}
      <nav className="flex flex-col gap-0.5">
        <button
          onClick={() => navigate("/")}
          title={t("sidepanel.dashboard")}
          className={navItemClass(isActive("/"))}
        >
          <LayoutGrid size={19} strokeWidth={1.8} className="shrink-0" />
          {!collapsed && <span>{t("sidepanel.dashboard")}</span>}
        </button>
        <button
          onClick={() => navigate("/create")}
          title={t("sidepanel.create")}
          className={navItemClass(isActive("/create"))}
        >
          <Plus size={19} strokeWidth={1.8} className="shrink-0" />
          {!collapsed && <span>{t("sidepanel.create")}</span>}
        </button>
      </nav>

      {/* Ostatnio grane */}
      {!collapsed && recent.length > 0 && (
        <>
          <div className="px-2.5 pb-1 pt-3.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60">
            {t("sidebar.recent")}
          </div>
          <div className="flex flex-col gap-0.5">
            {recent.map((inst) => (
              <button
                key={inst.name}
                onClick={() =>
                  navigate(`/instance/${encodeURIComponent(inst.name)}`)
                }
                className="flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-left transition-colors hover:bg-accent"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-white/10"
                  style={{ background: accentCoverGradient }}
                >
                  <InstanceIcon instance={inst} size={17} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold leading-tight">
                    {inst.name}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    MC {inst.mcVersion}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Dół: motyw, ustawienia, konto */}
      <div className="mt-auto flex flex-col gap-0.5">
        <div className="mx-2 mb-2 border-t border-border/50" />
        <button
          onClick={toggleTheme}
          title={isDark ? t("settings.light") : t("settings.dark")}
          className={navItemClass(false)}
        >
          {isDark ? (
            <Sun size={18} strokeWidth={1.8} className="shrink-0" />
          ) : (
            <Moon size={18} strokeWidth={1.8} className="shrink-0" />
          )}
          {!collapsed && (
            <span>{isDark ? t("settings.light") : t("settings.dark")}</span>
          )}
        </button>
        <button
          onClick={() => navigate("/settings")}
          title={t("settings.title")}
          className={navItemClass(location.pathname === "/settings")}
        >
          <Settings size={18} strokeWidth={1.6} className="shrink-0" />
          {!collapsed && <span>{t("settings.title")}</span>}
        </button>
        <div className={cn("pt-1.5", collapsed && "flex justify-center")}>
          <AccountSwitcher collapsed={collapsed} />
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
