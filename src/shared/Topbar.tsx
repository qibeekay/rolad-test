import { getInitials } from "../utils/getInitials";
import { getImageSrc } from "../utils/imageUtils";
import { MenuIcon, Bell, History } from "lucide-react";
import { useNotifications } from "./hooks/useLiveQueries";
import { useAuthStore } from "../store/authStore";

interface TopbarProps {
  toggleSidebar: () => void;
  isMobile: boolean;
}

const Topbar = ({ toggleSidebar, isMobile }: TopbarProps) => {
  const { user } = useAuthStore();
  const displayName = user?.name || "Chuka Rolad";
  const userPhoto = user?.photo || "";
  const userEmail = user?.role || "MD/CEO";

  const { data: notificationsEnvelope } = useNotifications();
  const notificationsList = Array.isArray(notificationsEnvelope)
    ? notificationsEnvelope
    : (notificationsEnvelope as any)?.data || [];
  const unreadCount = notificationsList.filter((n: any) => !n.read).length;

  return (
    <div className="w-full h-21 flex items-center justify-between px-6 mlg:px-8 bg-white border-b border-border-warm shrink-0 shadow-sm">
      <div className="flex items-center flex-1">
        {/* Menu button - visible on mobile */}
        {isMobile && (
          <button
            onClick={toggleSidebar}
            className="mr-4 p-2 rounded-lg hover:bg-neutral-50 transition-colors mlg:hidden cursor-pointer"
          >
            <MenuIcon className="w-5 h-5 text-neutral-600" />
          </button>
        )}

        {/* search bar
        <div className="px-3 bg-white rounded-lg border border-border-warm flex items-center gap-2 max-w-sm w-full">
          <div>
            <img
              src={getImageSrc("search.svg")}
              alt="search icon"
              className="opacity-60 w-4 h-4"
            />
          </div>
          <input
            type="text"
            className="flex-1 bg-transparent outline-none text-charcoal py-1.5 text-sm"
            placeholder="Search operational data..."
          />
        </div>
        */}
      </div>

      {/* right section */}
      <div className="flex items-center gap-5">
        {/* bell & history icons */}
        <div className="flex items-center gap-2 text-muted-gray">
          <button className="p-2 rounded-lg hover:bg-neutral-50 hover:text-charcoal transition-colors cursor-pointer relative">
            <Bell className="w-4.5 h-4.5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
            )}
          </button>
          <button className="p-2 rounded-lg hover:bg-neutral-50 hover:text-charcoal transition-colors cursor-pointer">
            <History className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Divider */}
        <div className="h-8 w-px bg-border-warm hidden mlg:block" />

        {/* profile details */}
        <div className="flex items-center gap-3">
          <div className="hidden mlg:flex flex-col text-right">
            <span className="text-sm font-semibold text-charcoal leading-none">
              {displayName}
            </span>
            <span className="text-[10px] text-muted-gray tracking-wide font-medium mt-1.5 leading-none">
              {userEmail}
            </span>
          </div>

          {/* avatar */}
          <div className="w-9 h-9 rounded bg-brand-teal text-white flex items-center justify-center font-bold text-xs shadow-sm select-none">
            {userPhoto ? (
              <img
                src={userPhoto}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{getInitials(displayName)}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Topbar;
