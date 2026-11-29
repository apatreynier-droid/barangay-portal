import { useState } from "react";
import { Power, type LucideIcon } from "lucide-react";
import LogoutConfirmation from "./LogoutConfirmation";
import "./SidebarUserFooter.css";

type SidebarUserFooterProps = {
  firstName: string;
  lastName: string;
  role: string;
  onLogout: () => void;
  /** Icon on the logout button. */
  logoutIcon?: LucideIcon;
};

/**
 * Sidebar footer shared by the Admin and Resident sidebars: avatar initials,
 * name, role, and a logout button that opens the confirmation dialog.
 */
const SidebarUserFooter = ({
  firstName,
  lastName,
  role,
  onLogout,
  logoutIcon: LogoutIcon = Power,
}: SidebarUserFooterProps) => {
  const [isLogoutConfirmationOpen, setIsLogoutConfirmationOpen] =
    useState(false);

  return (
    <>
      <div className="sidebar-user-footer">
        <span className="sidebar-user-avatar">
          {getInitialsSafe(firstName, lastName)}
        </span>

        <div className="sidebar-user-info">
          {/* The tooltip shows a name that is too long to fit. */}
          <strong title={`${firstName} ${lastName}`.trim()}>
            {firstName} {lastName}
          </strong>
          <span>{role}</span>
        </div>

        <button
          type="button"
          className="sidebar-user-logout"
          onClick={() => setIsLogoutConfirmationOpen(true)}
          aria-label="Logout"
          title="Logout"
        >
          <LogoutIcon size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <LogoutConfirmation
        isOpen={isLogoutConfirmationOpen}
        onCancel={() => setIsLogoutConfirmationOpen(false)}
        onConfirm={onLogout}
      />
    </>
  );
};

const getInitialsSafe = (firstName: string, lastName: string): string => {
  const first = firstName.trim().charAt(0);
  const last = lastName.trim().charAt(0);

  return `${first}${last}`.toUpperCase() || "?";
};

export default SidebarUserFooter;
