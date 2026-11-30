import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import logo from "@/assets/logo-256.png";
import ThemeToggle from "@/shared/components/ThemeToggle";
import { LEGAL_LINKS } from "./legalLinks";
import "./LegalPage.css";

type LegalPageProps = {
  title: string;
  lastUpdated: string;
  /** Shows a notice that the barangay has not approved the text yet. */
  isDraft?: boolean;
  onBack: () => void;
  children: ReactNode;
};

/** A detail the barangay still has to supply or verify before approval. */
export const ToConfirm = ({ children }: { children: ReactNode }) => (
  <mark>[To be confirmed: {children}]</mark>
);

/** Shared frame of the public legal pages. */
const LegalPage = ({
  title,
  lastUpdated,
  isDraft = false,
  onBack,
  children,
}: LegalPageProps) => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    const previousTitle = document.title;
    document.title = title;

    return () => {
      document.title = previousTitle;
    };
  }, [title]);

  return (
    <div className="policy-page">
      <div className="policy-toolbar">
        <button type="button" className="policy-back" onClick={onBack}>
          <ArrowLeft size={16} strokeWidth={2.25} aria-hidden="true" />
          Back
        </button>
        <ThemeToggle />
      </div>

      <main className="policy-card">
        <header className="policy-header">
          <img src={logo} alt="" className="policy-logo" />
          <div>
            <p className="policy-eyebrow">Barangay Lagab Document Portal</p>
            <h1>{title}</h1>
            <p className="policy-updated">Last updated: {lastUpdated}</p>
          </div>
        </header>

        {isDraft && (
          <p className="policy-draft" role="note">
            Draft for review. This text is not yet approved by the barangay.
          </p>
        )}

        {children}

        <nav className="policy-links" aria-label="Related policies">
          {LEGAL_LINKS.filter((link) => link.path !== pathname).map((link) => (
            <Link key={link.path} to={link.path}>
              {link.label}
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
};

export default LegalPage;
