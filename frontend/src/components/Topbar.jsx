import {
  Menu,
  Bell,
  Moon,
  Check,
} from "lucide-react";

import { Link, useLocation } from "react-router-dom";

const appearanceOptions = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function Topbar({ setOpen, themeMode, setThemeMode }) {
  const { pathname } = useLocation();
  const isDashboard = pathname === "/";

  return (
    <header
      className={`${
        isDashboard
          ? "h-20"
          : "h-14 lg:hidden"
      } bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-8 sticky top-0 z-30`}
    >

      {/* Left side */}
      <div className="flex items-center gap-4">

        {/* Mobile menu */}
        <button
          onClick={() => setOpen(true)}
          className="lg:hidden p-2 rounded-xl hover:bg-slate-100"
        >
          <Menu size={24} />
        </button>

      </div>


      {/* Right side */}
      {isDashboard && (
        <div className="flex items-center gap-4">

          {/* Notification */}
          <Link
            to="/Notifications"
            className="relative p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 transition"
            title="Notifications"
            aria-label="Notifications"
          >

            <Bell size={21} />

            {/* Notification dot */}
            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" />

          </Link>

          <details className="relative">
            <summary
              className="list-none cursor-pointer p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 transition [&::-webkit-details-marker]:hidden"
              title="Appearance"
              aria-label="Appearance"
            >
              <Moon size={21} />
            </summary>
            <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Appearance
              </p>
              {appearanceOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={(event) => {
                    setThemeMode(option.value);
                    event.currentTarget.closest("details").open = false;
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100"
                  aria-pressed={themeMode === option.value}
                >
                  {option.label}
                  {themeMode === option.value && <Check size={16} />}
                </button>
              ))}
            </div>
          </details>

        </div>
      )}

    </header>
  );
}

export default Topbar;