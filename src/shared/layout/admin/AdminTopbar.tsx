import "./AdminTopBar.css";

import { Bell, CalendarDays, ChevronRight } from "lucide-react";

import MobileMenuButton from "@/shared/components/MobileMenuButton";
import ThemeToggle from "@/shared/components/ThemeToggle";
import { getSessionUser } from "@/shared/api";
import { getPortalRoleLabel } from "./AdminDisplay";

type AdminTopbarProps = {
  fullName: string;
  title?: string;
  subtitle?: string;
  /** Opens the mobile drawer (rendered only below 769px via CSS). */
  onMenuToggle?: () => void;
  /** Unread count for the bell badge; omit to hide the bell (no handler). */
  unreadNotifications?: number;
  /** Opens the Notifications page. */
  onNotifications?: () => void;
};

/** Today in the barangay's time zone, e.g. "Sun, Nov 29, 2026". */
const formatToday = (): string =>
  new Date().toLocaleDateString("en-US", {
    timeZone: "Asia/Manila",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

/** Up to two initials for the avatar, e.g. "Juan Dela Cruz" -> "JC". */
const getInitials = (name: string): string => {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1] : "";
  return `${words[0].charAt(0)}${last.charAt(0)}`.toUpperCase();
};

const AdminTopbar = ({
  fullName,
  title = "Dashboard",
  subtitle,
  onMenuToggle,
  unreadNotifications,
  onNotifications,
}: AdminTopbarProps) => {
  const firstName = fullName.split(/\s+/)[0] ?? fullName;
  const user = getSessionUser();

  return (
    <header className="admin-topbar">
      <div className="admin-topbar-heading">
        {onMenuToggle && <MobileMenuButton onOpen={onMenuToggle} />}

        <div>
          <div className="admin-topbar-breadcrumb" aria-hidden="true">
            <span>Admin Portal</span>
            <ChevronRight size={12} />
            <span className="admin-topbar-breadcrumb-current">{title}</span>
          </div>

          <h1>{title}</h1>

          {subtitle !== undefined ? (
            <p>{subtitle}</p>
          ) : (
            <>
              {/* Phones keep the greeting to a single compact line. */}
              <p className="admin-welcome admin-welcome--short">
                Welcome back, {firstName}.
              </p>
              <p className="admin-welcome admin-welcome--long">
                Welcome back, {fullName}. Here's what's happening today.
              </p>
            </>
          )}
        </div>
      </div>

      <div className="admin-topbar-actions">
        <div className="admin-topbar-date">
          <CalendarDays size={15} aria-hidden="true" />
          <span>{formatToday()}</span>
        </div>

        {onNotifications && (
          <button
            type="button"
            className="admin-notif-button"
            onClick={onNotifications}
            aria-label={
              unreadNotifications
                ? `Notifications, ${unreadNotifications} unread`
                : "Notifications"
            }
          >
            <Bell size={18} aria-hidden="true" />
            {!!unreadNotifications && unreadNotifications > 0 && (
              <span className="admin-notif-badge" aria-hidden="true">
                {unreadNotifications > 99 ? "99+" : unreadNotifications}
              </span>
            )}
          </button>
        )}

        <ThemeToggle />

        <div className="admin-topbar-profile">
          <span className="admin-topbar-avatar" aria-hidden="true">
            {getInitials(fullName)}
          </span>
          <span className="admin-topbar-identity">
            <strong>{fullName}</strong>
            {user && <small>{getPortalRoleLabel(user)}</small>}
          </span>
        </div>
      </div>
    </header>
  );
};

export default AdminTopbar;
