import {
  LayoutDashboard,
  MapPin,
  CalendarDays,
  Ticket,
  History,
  CreditCard,
  User,
  LogOut,
  X,
  CarFront,
  ChevronRight,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function Sidebar({ open, setOpen, expanded, setExpanded }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const menuItems = [
    {
      name: "Dashboard",
      path: "/",
      icon: LayoutDashboard,
    },
    {
      name: "Find Parking",
      path: "/parking",
      icon: MapPin,
    },
    {
      name: "Book Parking",
      path: "/booking",
      icon: CalendarDays,
    },
    {
      name: "My Bookings",
      path: "/bookings",
      icon: Ticket,
    },
    {
      name: "Parking History",
      path: "/history",
      icon: History,
    },
    {
      name: "Payments",
      path: "/payments",
      icon: CreditCard,
    },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      setOpen(false);
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // Get user's display information
  const displayName =
    user?.displayName ||
    user?.name ||
    "User";

  const email =
    user?.email ||
    "View account";

  // First letter for avatar
  const avatarLetter =
    displayName?.charAt(0)?.toUpperCase() || "U";

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 z-50
          h-screen
          bg-slate-950
          text-white
          border-r border-slate-800
          flex flex-col
          transition-all duration-300 ease-in-out
          w-72
          ${expanded ? "lg:w-72" : "lg:w-20"}

          ${open ? "translate-x-0" : "-translate-x-full"}

          lg:translate-x-0
        `}
      >
        {/* ================= LOGO ================= */}
        <div className={`h-20 px-5 flex items-center border-b border-slate-800 shrink-0 ${expanded ? "justify-between" : "justify-center lg:px-0"}`}>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="w-11 h-11 rounded-xl bg-linear-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0"
              aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
              title={expanded ? "Collapse sidebar" : "Expand sidebar"}
            >
              <CarFront size={23} />
            </button>

            <div className={expanded ? "" : "lg:hidden"}>
              <h1 className="font-bold text-lg tracking-tight">
                SmartPark
              </h1>

              <p className="text-[11px] text-slate-500">
                Intelligent Parking
              </p>
            </div>
          </div>

          {/* Mobile close button */}
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>
        </div>

        {/* ================= NAVIGATION ================= */}
        <nav className={`flex-1 overflow-y-auto ${expanded ? "p-4" : "p-2 lg:p-2"}`}>

          <p className={`text-[10px] uppercase tracking-[0.18em] font-semibold text-slate-500 px-4 mb-3 ${expanded ? "" : "lg:hidden"}`}>
            Main Menu
          </p>

          <div className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/"}
                  onClick={() => setOpen(false)}
                  title={expanded ? undefined : item.name}
                  aria-label={item.name}
                  className={({ isActive }) =>
                    `
                    group
                    flex items-center gap-3
                    ${expanded ? "px-4 py-3" : "justify-center px-0 py-3 lg:px-0"}
                    rounded-xl
                    transition-all duration-200

                    ${
                      isActive
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                        : "text-slate-400 hover:bg-slate-900 hover:text-white"
                    }
                    `
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        size={19}
                        title={expanded ? undefined : item.name}
                        className={
                          isActive
                            ? "text-white"
                            : "text-slate-500 group-hover:text-slate-200"
                        }
                      />

                      <span className={`text-sm font-medium flex-1 ${expanded ? "" : "lg:hidden"}`}>
                        {item.name}
                      </span>

                      {isActive && expanded && (
                        <ChevronRight
                          size={16}
                          className="text-blue-200"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* ================= USER SECTION ================= */}
        <div className={`border-t border-slate-800 shrink-0 ${expanded ? "p-4" : "p-2 lg:p-2"}`}>

          {/* Profile */}
          <button
            onClick={() => {
              setOpen(false);
              navigate("/profile");
            }}
            className={`w-full flex items-center gap-3 rounded-xl hover:bg-slate-900 transition text-left group ${expanded ? "p-3" : "justify-center p-2"}`}
            title={expanded ? undefined : "Profile"}
            aria-label="Profile"
          >
            {/* Avatar */}
            <div className="w-10 h-10 rounded-full bg-linear-to-br from-blue-500 to-cyan-400 flex items-center justify-center font-bold text-white shrink-0 overflow-hidden">
              {user?.profile_image || user?.photoURL ? (
                <img
                  src={user.profile_image || user.photoURL}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                avatarLetter
              )}
            </div>

            {/* User information */}
            <div className={`flex-1 min-w-0 ${expanded ? "" : "lg:hidden"}`}>
              <p className="text-sm font-semibold text-white truncate">
                {displayName}
              </p>

              <p className="text-xs text-slate-500 truncate">
                {email}
              </p>
            </div>

            {expanded && (
              <User
                size={17}
                className="text-slate-500 group-hover:text-blue-400 transition"
              />
            )}
          </button>

          {expanded && (
            <button
              onClick={handleLogout}
              className="w-full mt-2 flex items-center gap-3 rounded-xl px-3 py-3 text-red-400 hover:bg-red-500/10 hover:text-red-300 transition"
            >
              <LogOut size={19} />

              <span className="text-sm font-medium">
                Logout
              </span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

export default Sidebar;