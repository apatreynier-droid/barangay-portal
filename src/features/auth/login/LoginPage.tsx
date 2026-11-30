import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ChangeEvent,
  FormEvent,
  MouseEvent as ReactMouseEvent,
} from "react";
import { Link } from "react-router-dom";
import { LEGAL_LINKS } from "@/features/legal/legalLinks";
import type { FormData, FormErrors } from "./LoginType";
import { validateForm, authenticateUser } from "./LoginLogic";
import {
  forgetRememberedEmail,
  offerBrowserPasswordSave,
  readRememberedEmail,
  saveRememberedEmail,
} from "./RememberMe";
import logo from "@/assets/logo-256.png";
import lagab from "@/assets/lagab.jpg";
import showIcon from "@/assets/show.png";
import hideIcon from "@/assets/hide.png";
import "./LoginPage.css";

type LoginPageProps = {
  onLoginSuccess: () => void;
  onCreateAccount: () => void;
  onForgotPassword: () => void;
};

const UserIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="8" r="4" />
    <path d="M4 20c1.8-3.2 4.6-5 8-5s6.2 1.8 8 5" />
  </svg>
);

const LockIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="4" y="10" width="16" height="10" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </svg>
);

const RecordsIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" />
    <circle cx="10" cy="7" r="4" />
    <path d="M21 11h-6M21 8h-6" />
  </svg>
);

const ShieldIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const HouseIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V21h14V9.5" />
    <path d="M10 21v-6h4v6" />
  </svg>
);

const CertificateIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="9" r="5" />
    <path d="m8.5 13.5-1.5 8 5-3 5 3-1.5-8" />
  </svg>
);

const DirectoryIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13z" />
    <path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" />
    <path d="M9 8h7M9 11.5h7" />
  </svg>
);

const CloseIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

/**
 * Mobile layout breakpoint (hero + Sign In/Sign Up buttons + login modal).
 * Must match the `@media (max-width: 920px)` rules in LoginPage.css.
 */
const MOBILE_BREAKPOINT = "(max-width: 920px)";

/**
 * Brand panel background: the imported Lagab image on top of the navy
 * gradient (the gradient shows if the image is slow to load).
 */
const BRAND_PANEL_BACKGROUND = `url(${lagab}), linear-gradient(168deg, #21336f 0%, #182a63 45%, #121f52 100%)`;

/**
 * Tracks whether the viewport is in the mobile landing-page layout, via
 * `window.matchMedia` so it stays in sync with the CSS breakpoint.
 */
const useIsMobile = (): boolean => {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return false;
    }

    return window.matchMedia(MOBILE_BREAKPOINT).matches;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_BREAKPOINT);
    const handleChange = (event: MediaQueryListEvent): void => {
      setIsMobile(event.matches);
    };

    setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleChange);

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  return isMobile;
};

const BRAND_FEATURES = [
  { label: "Resident Records", Icon: RecordsIcon },
  { label: "Barangay Clearance", Icon: ShieldIcon },
  { label: "Permit & Residency", Icon: HouseIcon },
  { label: "Certificates", Icon: CertificateIcon },
  { label: "Officials Directory", Icon: DirectoryIcon },
];

const LoginPage = ({
  onLoginSuccess,
  onCreateAccount,
  onForgotPassword,
}: LoginPageProps) => {
  // "Remember me" restores the last email; the browser's password manager
  // fills the password (see features/auth/login/RememberMe.ts).
  const [rememberedEmail] = useState(readRememberedEmail);
  const [formData, setFormData] = useState<FormData>({
    email: rememberedEmail,
    password: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [rememberMe, setRememberMe] = useState(rememberedEmail !== "");

  const isMobile = useIsMobile();
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const signInButtonRef = useRef<HTMLButtonElement>(null);
  const hasModalOpenedRef = useRef(false);

  const closeLoginModal = useCallback((): void => {
    setIsLoginModalOpen(false);
  }, []);

  // Reset the modal state when the viewport leaves the mobile layout, so it
  // cannot stay "open" on desktop.
  useEffect(() => {
    if (!isMobile && isLoginModalOpen) {
      setIsLoginModalOpen(false);
    }
  }, [isMobile, isLoginModalOpen]);

  /**
   * Mobile login modal: Escape closes it, Tab is trapped inside, and focus
   * returns to the Sign In button on close.
   */
  useEffect(() => {
    if (!isLoginModalOpen) {
      if (hasModalOpenedRef.current) {
        hasModalOpenedRef.current = false;
        signInButtonRef.current?.focus();
      }

      return;
    }

    hasModalOpenedRef.current = true;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsLoginModalOpen(false);
        return;
      }

      // Keep Tab navigation inside the modal (focus trap) while it is open.
      if (event.key !== "Tab") {
        return;
      }

      const dialog = dialogRef.current;

      if (!dialog) {
        return;
      }

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      );

      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    // Lock background scrolling while the modal is open.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;

      // If the viewport grows past the mobile breakpoint the modal disappears
      // from the layout; put focus back somewhere sensible instead of <body>.
      if (!isMobile && previouslyFocused) {
        previouslyFocused.focus();
      }
    };
  }, [isLoginModalOpen, isMobile]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();

    const validationErrors = validateForm(formData);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsLoading(true);
    setSuccessMessage("");

    try {
      const loginFailure = await authenticateUser(formData);

      if (loginFailure) {
        setErrors({ [loginFailure.field]: loginFailure.message });
        return;
      }

      setSuccessMessage("Login successful! Welcome back.");

      if (rememberMe) {
        saveRememberedEmail(formData.email);
        offerBrowserPasswordSave(formData.email, formData.password);
      } else {
        forgetRememberedEmail();
      }

      setFormData({
        email: "",
        password: "",
      });

      onLoginSuccess();
    } finally {
      setIsLoading(false);
    }
  };

  const togglePasswordVisibility = (): void => {
    setShowPassword((prev) => !prev);
  };

  /** Clicking the backdrop (not the card) closes the modal. */
  const handleModalBackdropClick = (event: ReactMouseEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) {
      closeLoginModal();
    }
  };

  // Dialog semantics apply only on mobile; on desktop the form is a normal panel.
  const modalProps =
    isMobile && isLoginModalOpen
      ? ({
          role: "dialog",
          "aria-modal": true,
          "aria-labelledby": "login-title",
        } as const)
      : {};

  return (
    <div
      className={`login-container${isLoginModalOpen ? " login-modal-open" : ""}`}
    >
      {/* The open modal is marked `aria-modal`, which hides the rest of the
          page from assistive tech; no extra aria-hidden needed here. */}
      <aside
        className="brand-panel"
        style={{ backgroundImage: BRAND_PANEL_BACKGROUND }}
      >
        <div className="brand-inner">
          <header className="brand-header">
            <div className="brand-logo-badge">
              <img src={logo} alt="Barangay logo" />
            </div>

            <div className="brand-header-text">
              <span className="brand-republic">
                Republic of the Philippines
              </span>
              <span className="brand-lgu">Local Government Unit</span>
            </div>
          </header>

          <p className="brand-eyebrow">Barangay Management System</p>

          <h1 className="brand-title">
            Serving the Community,
            <br />
            <span className="brand-title-highlight">One Record at a Time.</span>
          </h1>

          <p className="brand-description">
            A unified platform for barangay officials to manage residents,
            certifications, barangay clearance, permit & recidency, and
            community services efficiently.
          </p>

          <ul className="brand-features">
            {BRAND_FEATURES.map(({ label, Icon }) => (
              <li key={label}>
                <span className="feature-icon" aria-hidden="true">
                  <Icon />
                </span>
                {label}
              </li>
            ))}
          </ul>

          {/* Mobile-only call to action (replaces the feature chips). */}
          <div className="brand-cta">
            <button
              type="button"
              className="brand-cta-button brand-cta-button--primary"
              onClick={() => setIsLoginModalOpen(true)}
              ref={signInButtonRef}
            >
              Sign In
            </button>

            <button
              type="button"
              className="brand-cta-button brand-cta-button--secondary"
              onClick={onCreateAccount}
            >
              Sign Up
            </button>
          </div>

          <hr className="brand-divider" />

          <p className="brand-footer">
            Authorized personnel only. All access is logged and monitored in
            accordance with the Data Privacy Act of 2012 (R.A. 10173).
          </p>

          {/* Mobile layout only: there the footer link below is inside the
              sign-in modal. */}
          <nav className="brand-policy-links" aria-label="Policies">
            {LEGAL_LINKS.map((link) => (
              <Link key={link.path} to={link.path}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </aside>

      <main
        className="login-panel"
        onMouseDown={handleModalBackdropClick}
        ref={dialogRef}
        {...modalProps}
      >
        <button
          type="button"
          className="login-modal-close"
          onClick={closeLoginModal}
          ref={closeButtonRef}
          aria-label="Close sign in form"
        >
          <CloseIcon />
        </button>

        <div className="login-content">
          <section className="auth-card">
            <h2 className="login-title" id="login-title">
              Welcome back
            </h2>
            <p className="login-subtitle">Sign in to your official account</p>

            {successMessage && (
              <div className="success-message" role="status">
                <span className="success-icon">✓</span>
                {successMessage}
              </div>
            )}

            {errors.account && (
              <div className="account-status-notice" role="alert">
                {errors.account}
              </div>
            )}

            <form onSubmit={handleSubmit} className="login-form">
              <div className="form-group">
                <label htmlFor="email" className="field-label">
                  Email address
                </label>

                <div
                  className={`input-wrapper ${errors.email ? "input-error" : ""}`}
                >
                  <span className="input-icon">
                    <UserIcon />
                  </span>

                  <input
                    type="text"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="e.g. juan@gmail.com"
                    className="form-input"
                    // "username" is the standard token for a sign-in
                    // identifier; password managers rely on it.
                    autoComplete="username"
                    inputMode="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-describedby="email-help"
                    disabled={isLoading}
                  />
                </div>

                {errors.email && (
                  <span className="error-message">{errors.email}</span>
                )}

                <span id="email-help" className="field-hint">
                  Forgot your email? Visit the Barangay Lagab office for help.
                </span>
              </div>

              <div className="form-group">
                <label htmlFor="password" className="field-label">
                  Password
                </label>

                <div
                  className={`input-wrapper input-password ${errors.password ? "input-error" : ""}`}
                >
                  <span className="input-icon">
                    <LockIcon />
                  </span>

                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    className="form-input"
                    autoComplete="current-password"
                    disabled={isLoading}
                  />

                  <button
                    type="button"
                    onClick={togglePasswordVisibility}
                    className="toggle-password"
                    disabled={isLoading}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    <img src={showPassword ? hideIcon : showIcon} alt="" />
                  </button>
                </div>

                {errors.password && (
                  <span className="error-message">{errors.password}</span>
                )}
              </div>

              <div className="form-row">
                <label className="remember-me">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={isLoading}
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  className="forgot-link"
                  onClick={onForgotPassword}
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                className="submit-button"
                disabled={isLoading}
              >
                {isLoading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </section>

          <p className="login-register">
            Don&apos;t have an account?{" "}
            <button
              type="button"
              className="help-link"
              onClick={onCreateAccount}
            >
              Register
            </button>
          </p>

          <footer className="login-footer">
            <span className="footer-line" aria-hidden="true"></span>
            <span className="footer-text">© 2026 Barangay System</span>
            <span className="footer-line" aria-hidden="true"></span>
          </footer>

          <nav className="login-policy-links" aria-label="Policies">
            {LEGAL_LINKS.map((link) => (
              <Link key={link.path} to={link.path}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
