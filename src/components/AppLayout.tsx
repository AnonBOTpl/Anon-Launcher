import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "@/components/Sidebar";
import { Titlebar } from "@/components/Titlebar";
import FirstRunWizard from "@/components/FirstRunWizard";
import { UpdateBanner } from "@/components/UpdateBanner";
import { useUpdater } from "@/hooks/useUpdater";
import { initAccent } from "@/lib/accents";

function AppLayout() {
  const { update, openRelease } = useUpdater();
  const [showWizard, setShowWizard] = useState(() => {
    return !localStorage.getItem("anon_first_run_done");
  });

  // Init accent on mount
  useEffect(() => {
    initAccent();
  }, []);

  const handleWizardComplete = () => {
    setShowWizard(false);
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden border border-border/60 bg-background">
      {/* Custom titlebar (frameless window) */}
      <Titlebar />

      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          {update && (
            <UpdateBanner update={update} onOpenRelease={openRelease} />
          )}
          <div className="flex-1">
            <Outlet />
          </div>
        </main>
      </div>

      {/* First Run Wizard overlay */}
      {showWizard && <FirstRunWizard onComplete={handleWizardComplete} />}
    </div>
  );
}

export default AppLayout;
