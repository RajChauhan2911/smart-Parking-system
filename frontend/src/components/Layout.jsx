import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

const appearanceModes = ["system", "light", "dark"];

function Layout() {
  const [open, setOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [themeMode, setThemeMode] = useState(() => {
    const savedMode = window.localStorage.getItem("appearance");
    return appearanceModes.includes(savedMode) ? savedMode : "system";
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const theme =
        themeMode === "system"
          ? mediaQuery.matches
            ? "dark"
            : "light"
          : themeMode;

      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = theme;
    };

    window.localStorage.setItem("appearance", themeMode);
    applyTheme();

    if (themeMode === "system") {
      mediaQuery.addEventListener("change", applyTheme);
      return () => mediaQuery.removeEventListener("change", applyTheme);
    }
  }, [themeMode]);

  return (
    <div className="min-h-screen bg-slate-50">

      <Sidebar
        open={open}
        setOpen={setOpen}
        expanded={sidebarExpanded}
        setExpanded={setSidebarExpanded}
      />

      <div className={sidebarExpanded ? "lg:ml-72" : "lg:ml-20"}>

        <Topbar
          setOpen={setOpen}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
        />

        <main>
          <Outlet />
        </main>

      </div>

    </div>
  );
}

export default Layout;