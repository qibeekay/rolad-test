import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useSidebarStore } from "../store/sidebar";
import { SidebarRoutes } from "../routes/SidebarRoutes";
import { LogoutIcon } from "../utils/icons";
import Button from "../components/Button";

import { useAuthStore } from "../store/authStore";

interface SidebarProps {
  isMobile: boolean;
}

const hasPermissionForRoute = (
  role: string | undefined,
  path: string,
): boolean => {
  if (path === "/dashboard") return true;

  switch (role) {
    case "MD / CEO":
      return true;
    case "Administrator":
      return path !== "/accounts" && path !== "/marketing" && path !== "/sales";
    case "Accounts Lead":
    case "Account Officer":
    case "Accounts Officer":
      return path !== "/hr" && path !== "/marketing" && path !== "/management";
    case "Project Manager":
      return (
        path !== "/accounts" &&
        path !== "/hr" &&
        path !== "/marketing" &&
        path !== "/sales"
      );
    // case "HR Officer":
    //   return path === "/hr";
    case "Client Relations Officer":
      return (
        path !== "/hr" &&
        path !== "/management" &&
        path !== "/sales" &&
        path !== "/marketing"
      );
    case "Sales Officer":
      return path !== "/hr" && path !== "/management" && path !== "/marketing";
    case "Marketing Officer":
      return (
        path !== "/accounts" &&
        path !== "/hr" &&
        path !== "/management" &&
        path !== "/sales"
      );
    default:
      return false;
  }
};

const Sidebar = ({ isMobile }: SidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isOpen, close } = useSidebarStore();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const { user, logout } = useAuthStore();

  const handleNavClick = () => {
    if (isMobile) {
      close();
    }
  };

  const handleLogout = () => {
    setShowLogoutModal(false);
    logout();
    navigate("/login");
  };

  // Filter out hidden routes and those without role permissions
  const visibleRoutes = SidebarRoutes.filter(
    (route) => !route.hidden && hasPermissionForRoute(user?.role, route.path),
  );

  return (
    <>
      {/* Sidebar */}
      <aside
        className={`fixed mlg:relative inset-y-0 left-0 z-40 w-60 bg-brand-teal transform transition-transform duration-300 ease-in-out
          flex flex-col border-r border-white/10 h-full shadow-lg shrink-0
          ${isOpen ? "translate-x-0" : "-translate-x-full mlg:translate-x-0"}
        `}
      >
        {/* Header Branding */}
        <div className="flex flex-col p-6 mb-4">
          <span className="font-serif text-2xl font-bold text-white tracking-wide leading-none">
            Rolad Ops
          </span>
          <span className="font-sans text-[10px] font-semibold uppercase text-white/60 tracking-[0.2em] mt-2">
            INTERNAL PORTAL
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-2 space-y-1.5 overflow-y-auto min-h-0">
          {visibleRoutes.map((route) => {
            const isActive =
              route.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(route.path);
            const Icon = route.icon;

            let displayName = route.name;
            if (route.path === "/management") {
              if (user?.role === "MD / CEO") {
                displayName = "Admin";
              } else if (user?.role === "Administrator") {
                displayName = "Management";
              }
            }

            return (
              <NavLink
                key={route.path}
                to={route.path}
                onClick={handleNavClick}
                className={`flex items-center gap-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "text-brand-lime border-l-[3px] border-brand-lime pl-3 font-semibold"
                    : "text-white/70 hover:text-white hover:bg-white/5 rounded-md pl-4"
                }`}
              >
                <Icon
                  className={`w-5 h-5 transition-colors duration-150 ${
                    isActive ? "text-brand-lime" : "text-white/60"
                  }`}
                />
                <span>{displayName}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Section */}
        <div className="px-4 pb-6 shrink-0 flex flex-col">
          {/* Add New Client Button (formerly New Request) */}
          {(user?.role === "Administrator" ||
            user?.role === "Client Relations Officer") && (
            <Button
              variant="primary"
              className="w-full bg-brand-olive border-brand-olive hover:bg-brand-olive/90 active:bg-brand-olive/95 mb-4 shadow-sm"
              onClick={() => {
                handleNavClick();
                navigate("/intake");
              }}
            >
              Add New Client
            </Button>
          )}

          {/* Logout Link */}
          <button
            onClick={() => setShowLogoutModal(true)}
            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-white/70 hover:text-white hover:bg-white/5 transition-all w-full rounded-md cursor-pointer"
          >
            <LogoutIcon className="w-5 h-5 text-white/60" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4 shadow-xl border border-neutral-100">
            <h3 className="text-lg font-bold text-neutral-900 mb-2">
              Sign Out
            </h3>
            <p className="text-neutral-500 text-sm mb-6">
              Are you sure you want to log out of Rolad Ops Executive Suite?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/95 rounded-lg transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
