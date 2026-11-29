import { useCallback, useRef, useState } from "react";
import { Power, type LucideIcon } from "lucide-react";
import AccountMenu from "./AccountMenu";
import LogoutConfirmation from "./LogoutConfirmation";
import "./SidebarUserFooter.css";

type SidebarUserFooterProps = {
  firstName: string;
  lastName: string;
  role: string;
  onLogout: () => void;
  /** Icon on the logout button. */
  logoutIcon?: LucideIcon;
  /** Makes the account clickable, with a menu that opens the profile. */
  onProfile?: () => void;
  /** Shown in place of the initials. */
  photoUrl?: string | null;
};

/**
 * Sidebar footer shared by the Admin and Resident sidebars: avatar, name, role,
 * and a logout button that opens the confirmation dialog.
 */
const SidebarUserFooter = ({
  firstName,
  lastName,
  role,
  onLogout,
  logoutIcon: LogoutIcon = Power,
  onProfile,
  photoUrl,
}: SidebarUserFooterProps) => {
  const [isLogoutConfirmationOpen, setIsLogoutConfirmationOpen] =
    useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setMenuAnchor(null), []);
  const fullName = `${firstName} ${lastName}`.trim();
  const initials = getInitialsSafe(firstName, lastName);

  const account = (
    <>
      <span className="sidebar-user-avatar">
        {photoUrl ? <img src={photoUrl} alt="" /> : initials}
      </span>

      <span className="sidebar-user-info">
        {/* The tooltip shows a name that is too long to fit. */}
        <strong title={fullName}>
          {firstName} {lastName}
        </strong>
        <span>{role}</span>
      </span>
    </>
  );

  return (
    <>
      <div className="sidebar-user-footer" ref={footerRef}>
        {onProfile ? (
          <button
            type="button"
            className="sidebar-user-trigger"
            onClick={() =>
              setMenuAnchor((open) => (open ? null : footerRef.current))
            }
            aria-haspopup="menu"
            aria-expanded={menuAnchor !== null}
            aria-label={`Account menu for ${fullName}`}
          >
            {account}
          </button>
        ) : (
          account
        )}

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

      {onProfile && menuAnchor && (
        <AccountMenu
          anchor={menuAnchor}
          name={fullName}
          role={role}
          initials={initials}
          photoUrl={photoUrl}
          onProfile={() => {
            closeMenu();
            onProfile();
          }}
          onClose={closeMenu}
        />
      )}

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
