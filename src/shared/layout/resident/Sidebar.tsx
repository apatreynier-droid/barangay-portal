import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ResidentSidebar.css";

import {
  AlertTriangle,
  Bell,
  ChevronDown,
  FileText,
  History as HistoryIcon,
  LayoutDashboard,
  List,
  Loader,
  LogOut,
  PackageCheck,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import wingsLogo from "@/assets/logo-256.png";
import SidebarUserFooter from "@/shared/components/SidebarUserFooter";
import useProfilePhoto from "@/shared/hooks/useProfilePhoto";
import { RESIDENT_PROFILE_PATH } from "@/shared/lib/routePaths";
import {
  readRequestsTab,
  selectRequestsTab,
  subscribeRequestsTab,
  type RequestsTab,
} from "@/features/document-requests/my-requests/requestsTab";

type SidebarProps = {
  firstName: string;
  lastName: string;
  role: string;
  activePage?:
    | "dashboard"
    | "my-requests"
    | "request-document"
    | "request-history"
    | "notifications"
    | "pothole-detection"
    | "profile";
  onDashboard?: () => void;
  onMyRequests?: () => void;
  onRequestDocument?: () => void;
  onRequestHistory?: () => void;
  onNotifications?: () => void;
  onPotholeDetection?: () => void;
  onLogout: () => void;

  /** Mobile drawer state; ignored on desktop. */
  isOpen?: boolean;

  /** Closes the mobile drawer when a navigation item is chosen. */
  onNavigate?: () => void;

  /** Unread notifications; shown as a badge on the mobile tab bar. */
  unreadCount?: number;
};

const NAV_ITEMS: {
  key: NonNullable<SidebarProps["activePage"]>;
  label: string;
  icon: LucideIcon;
  handlerKey:
    | "onDashboard"
    | "onMyRequests"
    | "onNotifications"
    | "onPotholeDetection";
}[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    handlerKey: "onDashboard",
  },
  {
    key: "my-requests",
    label: "My Requests",
    icon: FileText,
    handlerKey: "onMyRequests",
  },
  {
    key: "notifications",
    label: "Notifications",
    icon: Bell,
    handlerKey: "onNotifications",
  },
  {
    key: "pothole-detection",
    label: "Pothole Detection",
    icon: AlertTriangle,
    handlerKey: "onPotholeDetection",
  },
];

// Shorter labels for the bottom tab bar on phones.
const TAB_LABELS: Record<(typeof NAV_ITEMS)[number]["key"], string> = {
  dashboard: "Dashboard",
  "my-requests": "My Requests",
  "request-document": "Request",
  "request-history": "History",
  notifications: "Notifications",
  "pothole-detection": "Potholes",
  profile: "Profile",
};

// Each page renders its own sidebar, so the "Main" section's open/closed
// choice is remembered here to survive navigation. Storage can be blocked
// (private mode), in which case the section simply starts open.
const MAIN_OPEN_KEY = "resident-sidebar-main-open";

const readMainOpen = (): boolean => {
  try {
    return localStorage.getItem(MAIN_OPEN_KEY) !== "false";
  } catch {
    return true;
  }
};

const saveMainOpen = (open: boolean) => {
  try {
    localStorage.setItem(MAIN_OPEN_KEY, String(open));
  } catch {
    // Not remembered; the section still toggles for this page.
  }
};

// Dropdown under "My Requests".
const REQUEST_FILTERS: { key: RequestsTab; label: string; icon: LucideIcon }[] =
  [
    { key: "all", label: "All requests", icon: List },
    { key: "active", label: "Active", icon: Loader },
    { key: "history", label: "History", icon: HistoryIcon },
    { key: "ready", label: "Ready for pickup", icon: PackageCheck },
  ];

const Sidebar = ({
  firstName,
  lastName,
  role,
  activePage = "dashboard",
  onDashboard,
  onMyRequests,
  onNotifications,
  onPotholeDetection,
  onLogout,
  isOpen = false,
  onNavigate,
  unreadCount = 0,
}: SidebarProps) => {
  const handlers = {
    onDashboard,
    onMyRequests,
    onNotifications,
    onPotholeDetection,
  };

  const navigate = useNavigate();
  const photoUrl = useProfilePhoto();

  const closeThen = (action: () => void) => () => {
    onNavigate?.();
    action();
  };

  const isRequestsPage = activePage === "my-requests";
  const [isRequestsOpen, setIsRequestsOpen] = useState(isRequestsPage);
  const [currentTab, setCurrentTab] = useState<RequestsTab>(readRequestsTab);
  const [isMainOpen, setIsMainOpen] = useState(readMainOpen);

  const toggleMain = () => {
    setIsMainOpen((open) => {
      saveMainOpen(!open);
      return !open;
    });
  };

  // Keep the highlighted dropdown item in sync with the page's tabs.
  useEffect(() => subscribeRequestsTab(setCurrentTab), []);

  const handleRequestsToggle = () => {
    // On the My Requests page the item opens and closes the dropdown.
    if (isRequestsPage) {
      setIsRequestsOpen((open) => !open);
      return;
    }

    // From any other page it goes to My Requests (showing everything), where
    // the dropdown starts open.
    selectRequestsTab("all");
    if (onMyRequests) closeThen(onMyRequests)();
  };

  // Bottom tab bar: "My Requests" always opens the full list.
  const handleRequestsTab = () => {
    selectRequestsTab("all");
    if (!isRequestsPage) onMyRequests?.();
  };

  const handleRequestsFilter = (tab: RequestsTab) => {
    selectRequestsTab(tab);

    if (isRequestsPage) {
      onNavigate?.();
      return;
    }

    if (onMyRequests) closeThen(onMyRequests)();
  };

  return (
    <>
      <aside className={`sidebar${isOpen ? " is-open" : ""}`}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-circle">
            <img src={wingsLogo} alt="Barangay Logo" />
          </div>

          <div>
            <h2>Lagab-e Portal</h2>
            <span>Community Portal</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button
            type="button"
            className="nav-section-toggle"
            onClick={toggleMain}
            aria-expanded={isMainOpen}
            aria-controls="sidebar-main-menu"
          >
            Main
            <ChevronDown
              className="nav-chevron"
              size={15}
              strokeWidth={2.2}
              aria-hidden="true"
            />
          </button>

          <div
            id="sidebar-main-menu"
            className={`nav-section${isMainOpen ? " is-open" : ""}`}
          >
            <div className="nav-section-inner">
              {NAV_ITEMS.map((item) => {
                const handler = handlers[item.handlerKey];
                const isActive = activePage === item.key;
                const Icon = item.icon;

                if (item.key === "my-requests") {
                  return (
                    <div className="nav-group" key={item.key}>
                      <button
                        type="button"
                        className={`nav-item nav-button nav-group-toggle ${
                          isActive ? "active" : ""
                        }`}
                        onClick={handleRequestsToggle}
                        disabled={!handler}
                        aria-expanded={isRequestsOpen}
                        aria-controls="sidebar-requests-menu"
                      >
                        <span className="nav-icon">
                          <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
                        </span>
                        {item.label}
                        <ChevronDown
                          className="nav-chevron"
                          size={16}
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </button>

                      <div
                        id="sidebar-requests-menu"
                        className={`nav-submenu${isRequestsOpen ? " is-open" : ""}`}
                      >
                        <div className="nav-submenu-inner">
                          {REQUEST_FILTERS.map((filter) => {
                            const FilterIcon = filter.icon;
                            const isCurrent =
                              isRequestsPage && currentTab === filter.key;

                            return (
                              <button
                                key={filter.key}
                                type="button"
                                className={`nav-subitem${isCurrent ? " active" : ""}`}
                                onClick={() => handleRequestsFilter(filter.key)}
                                aria-current={isCurrent ? "true" : undefined}
                              >
                                <FilterIcon
                                  size={16}
                                  strokeWidth={1.9}
                                  aria-hidden="true"
                                />
                                {filter.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`nav-item nav-button ${isActive ? "active" : ""}`}
                    onClick={handler ? closeThen(handler) : undefined}
                    disabled={isActive || !handler}
                  >
                    <span className="nav-icon">
                      <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <SidebarUserFooter
          firstName={firstName}
          lastName={lastName}
          role={role}
          onLogout={onLogout}
          logoutIcon={LogOut}
          photoUrl={photoUrl}
          onProfile={closeThen(() => navigate(RESIDENT_PROFILE_PATH))}
        />
      </aside>

      {/* Bottom tab bar, shown only on phones (see ResidentSidebar.css). */}
      <nav className="mobile-tabbar" aria-label="Primary">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const handler = handlers[item.handlerKey];
          const isActive =
            activePage === item.key ||
            (item.key === "my-requests" && activePage === "request-history");
          const showCount = item.key === "notifications" && unreadCount > 0;

          const handleClick = () => {
            if (item.key === "my-requests") {
              handleRequestsTab();
              return;
            }
            if (!isActive) handler?.();
          };

          return (
            <button
              key={item.key}
              type="button"
              className={`mobile-tab${isActive ? " is-active" : ""}`}
              onClick={handleClick}
              disabled={!handler}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="mobile-tab-icon">
                <Icon size={22} strokeWidth={1.9} aria-hidden="true" />
                {showCount && (
                  <span className="mobile-tab-count">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </span>
              <span className="mobile-tab-label">{TAB_LABELS[item.key]}</span>
            </button>
          );
        })}

        {/* Phones have no sidebar card, so the profile has its own tab. */}
        <button
          type="button"
          className={`mobile-tab${activePage === "profile" ? " is-active" : ""}`}
          onClick={() => {
            if (activePage !== "profile") navigate(RESIDENT_PROFILE_PATH);
          }}
          aria-current={activePage === "profile" ? "page" : undefined}
        >
          <span className="mobile-tab-icon">
            {photoUrl ? (
              <img src={photoUrl} alt="" className="mobile-tab-photo" />
            ) : (
              <UserRound size={22} strokeWidth={1.9} aria-hidden="true" />
            )}
          </span>
          <span className="mobile-tab-label">{TAB_LABELS.profile}</span>
        </button>
      </nav>
    </>
  );
};

export default Sidebar;
