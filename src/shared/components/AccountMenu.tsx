import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { ChevronRight, FileText, UserRound } from "lucide-react";
import { LEGAL_LINKS } from "@/features/legal/legalLinks";
import "./AccountMenu.css";

type AccountMenuProps = {
  /** The account card; the menu opens above it. */
  anchor: HTMLElement;
  name: string;
  role: string;
  initials: string;
  photoUrl?: string | null;
  onProfile: () => void;
  onClose: () => void;
};

const MENU_WIDTH = 232;

/** Small menu above the sidebar's account card. Portaled to <body> so the
 *  sidebar (also the narrow icon rail) never clips it. */
const AccountMenu = ({
  anchor,
  name,
  role,
  initials,
  photoUrl,
  onProfile,
  onClose,
}: AccountMenuProps) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRef = useRef<HTMLButtonElement>(null);
  const rect = anchor.getBoundingClientRect();

  useEffect(() => {
    itemRef.current?.focus();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      // A press on the card is left to the card, which toggles the menu.
      if (!menuRef.current?.contains(target) && !anchor.contains(target)) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      // Arrow keys move between the menu items (Tab closes the menu).
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const items = Array.from(
          menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ??
            [],
        );
        const current = items.indexOf(document.activeElement as HTMLElement);
        const step = event.key === "ArrowDown" ? 1 : -1;
        event.preventDefault();
        items[(current + step + items.length) % items.length]?.focus();
        return;
      }
      if (event.key === "Escape" || event.key === "Tab") {
        onClose();
        if (event.key === "Escape") {
          anchor.querySelector<HTMLButtonElement>("button")?.focus();
        }
      }
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", onClose);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", onClose);
    };
  }, [anchor, onClose]);

  return createPortal(
    <div
      ref={menuRef}
      className="account-menu"
      style={{
        left: rect.left,
        bottom: window.innerHeight - rect.top + 8,
        width: Math.max(rect.width, MENU_WIDTH),
      }}
    >
      <div className="account-menu-header">
        <span className="account-menu-avatar" aria-hidden="true">
          {photoUrl ? <img src={photoUrl} alt="" /> : initials}
        </span>
        <span className="account-menu-identity">
          <strong>{name}</strong>
          <span>{role}</span>
        </span>
      </div>

      <div role="menu" aria-label="Account">
        <button
          ref={itemRef}
          type="button"
          role="menuitem"
          className="account-menu-item"
          onClick={onProfile}
        >
          <UserRound size={17} strokeWidth={2} aria-hidden="true" />
          <span>My Profile</span>
          <ChevronRight size={15} strokeWidth={2} aria-hidden="true" />
        </button>

        {LEGAL_LINKS.map((link) => (
          <Link
            key={link.path}
            to={link.path}
            role="menuitem"
            className="account-menu-item"
            onClick={onClose}
          >
            <FileText size={17} strokeWidth={2} aria-hidden="true" />
            <span>{link.label}</span>
            <ChevronRight size={15} strokeWidth={2} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>,
    document.body,
  );
};

export default AccountMenu;
