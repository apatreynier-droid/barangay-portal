import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { ChangeEvent, FormEvent } from "react";
import { Bell, Send } from "lucide-react";
import Sidebar from "@/shared/layout/resident/Sidebar";
import {
  ApiError,
  createDocumentRequestWithAttachment,
  fetchDocumentTypes,
  type DocumentTypeOption,
  type AuthUser,
} from "@/shared/api";
import { RESIDENT_ROLE_LABEL } from "@/shared/layout/resident/ResidentDisplay";
import {
  POTHOLE_DETECTION_PATH,
  RESIDENT_REQUEST_DOCUMENT_PATH,
} from "@/shared/lib/routePaths";
import useResponsiveSidebar from "@/shared/hooks/useResponsiveSidebar";
import MobileLogoutButton from "@/shared/components/MobileLogoutButton";
import ThemeToggle from "@/shared/components/ThemeToggle";
import "@/shared/layout/resident/ResidentTopBar.css";
import "@/shared/styles/resident/Dashboard.css";
import "./RequestDocumentPage.css";
import ImageUploadField from "./ImageUploadField";

/** The images every request needs, in the order they are shown. */
const ATTACHMENT_FIELDS = [
  {
    key: "purokClearance",
    id: "purok-clearance",
    label: "Purok Clearance",
    hint: "Attach a clear photo of your Purok Clearance.",
  },
  {
    key: "validId",
    id: "valid-id",
    label: "Valid ID",
    hint: "Attach a clear photo of your valid ID so the Barangay Hall can verify your identity.",
  },
] as const;

type AttachmentKey = (typeof ATTACHMENT_FIELDS)[number]["key"];

type RequestDocumentPageProps = {
  user: AuthUser;
  /** Optional: shows a count badge on the top bar bell when greater than 0. */
  unreadCount: number;
  onBackToDashboard: () => void;
  onMyRequests: () => void;
  onRequestHistory: () => void;
  onNotifications: () => void;
  onRequestSubmitted: () => void;
  onSessionExpired: () => void;
  onLogout: () => void;
};

type RequestFormData = {
  documentTypeId: string;
  purpose: string;
};

function RequestDocumentPage({
  user,
  unreadCount,
  onBackToDashboard,
  onMyRequests,
  onRequestHistory,
  onNotifications,
  onRequestSubmitted,
  onSessionExpired,
  onLogout,
}: RequestDocumentPageProps) {
  const navigate = useNavigate();
  const [documentTypes, setDocumentTypes] = useState<DocumentTypeOption[]>([]);
  const [isLoadingTypes, setIsLoadingTypes] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<RequestFormData>({
    documentTypeId: "",
    purpose: "",
  });
  const [formError, setFormError] = useState("");

  // Required images.
  const [files, setFiles] = useState<Record<AttachmentKey, File | null>>({
    purokClearance: null,
    validId: null,
  });
  const [fileErrors, setFileErrors] = useState<Record<AttachmentKey, string>>({
    purokClearance: "",
    validId: "",
  });

  const { isDrawerOpen, closeDrawer } = useResponsiveSidebar();

  useEffect(() => {
    let cancelled = false;

    const loadDocumentTypes = async () => {
      try {
        const types = await fetchDocumentTypes();

        if (cancelled) return;

        setDocumentTypes(types);
        setFormData((current) => ({
          ...current,
          documentTypeId: current.documentTypeId || String(types[0]?.id ?? ""),
        }));
      } catch (error) {
        if (cancelled) return;

        if (error instanceof ApiError && error.status === 401) {
          onSessionExpired();
          return;
        }

        setFormError(
          error instanceof ApiError
            ? error.message
            : "Could not load document types.",
        );
      } finally {
        if (!cancelled) {
          setIsLoadingTypes(false);
        }
      }
    };

    void loadDocumentTypes();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (
    event: ChangeEvent<HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
    setFormError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const documentTypeId = Number(formData.documentTypeId);

    if (!documentTypeId) {
      setFormError("Please choose a document type.");
      return;
    }

    if (!formData.purpose.trim()) {
      setFormError("Please tell us why you need this document.");
      return;
    }

    const { purokClearance, validId } = files;

    if (!purokClearance || !validId) {
      // Every missing image is pointed out at once.
      setFileErrors({
        purokClearance: purokClearance
          ? ""
          : "Please attach your Purok Clearance before submitting.",
        validId: validId ? "" : "Please attach your valid ID before submitting.",
      });
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      // The selected images are uploaded with the request and stored on the
      // server (the blob: preview URLs are only used for the on-page preview).
      await createDocumentRequestWithAttachment(
        documentTypeId,
        formData.purpose.trim(),
        purokClearance,
        validId,
      );
      onRequestSubmitted();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }

      setFormError(
        error instanceof ApiError
          ? error.message
          : "Could not submit your request. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="request-document-layout">
      <Sidebar
        activePage="request-document"
        onDashboard={onBackToDashboard}
        onMyRequests={onMyRequests}
        onRequestHistory={onRequestHistory}
        onNotifications={onNotifications}
        onRequestDocument={() => navigate(RESIDENT_REQUEST_DOCUMENT_PATH)}
        onPotholeDetection={() => navigate(POTHOLE_DETECTION_PATH)}
        onLogout={onLogout}
        firstName={user.first_name}
        lastName={user.last_name}
        role={RESIDENT_ROLE_LABEL}
        isOpen={isDrawerOpen}
        onNavigate={closeDrawer}
        unreadCount={unreadCount}
      />

      {isDrawerOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={closeDrawer}
        />
      )}

      <main className="request-document-page">
        <header className="topbar">
          <div className="topbar-leading">
            <div>
              <p className="topbar-label">Resident Portal</p>
              <h1>Request a Document</h1>
              <p className="topbar-description">
                Submit a document request for review by the Barangay Hall.
              </p>
            </div>
          </div>

          <div className="profile">
            <ThemeToggle />

            <button
              type="button"
              className="notification-button"
              onClick={onNotifications}
              aria-label="Notifications"
            >
              <Bell
                className="notification-icon"
                size={20}
                strokeWidth={1.9}
                aria-hidden="true"
              />
              {unreadCount > 0 && (
                <span className="notification-dot">{unreadCount}</span>
              )}
            </button>

            <MobileLogoutButton onLogout={onLogout} />
          </div>
        </header>

        <section
          className="request-document-card"
          aria-labelledby="document-form-title"
        >
          <div className="request-document-card-header">
            <h2 id="document-form-title">Request details</h2>
            <p>Fields marked with an asterisk are required.</p>
          </div>

          <form className="request-document-form" onSubmit={handleSubmit}>
            <div className="request-document-field">
              <label htmlFor="documentTypeId">Document type *</label>
              <select
                id="documentTypeId"
                name="documentTypeId"
                value={formData.documentTypeId}
                onChange={handleChange}
                disabled={isLoadingTypes || isSubmitting}
              >
                {isLoadingTypes ? (
                  <option>Loading document types…</option>
                ) : documentTypes.length === 0 ? (
                  <option value="">No document types available</option>
                ) : (
                  documentTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.document_name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="request-document-field">
              <label htmlFor="purpose">Purpose of request *</label>
              <textarea
                id="purpose"
                name="purpose"
                value={formData.purpose}
                onChange={handleChange}
                placeholder="Enter the reason for your request"
                rows={5}
                disabled={isSubmitting}
              />
            </div>

            {ATTACHMENT_FIELDS.map((field) => (
              <ImageUploadField
                key={field.key}
                id={field.id}
                label={field.label}
                hint={field.hint}
                file={files[field.key]}
                onChange={(file) =>
                  setFiles((current) => ({ ...current, [field.key]: file }))
                }
                error={fileErrors[field.key]}
                onErrorChange={(error) =>
                  setFileErrors((current) => ({
                    ...current,
                    [field.key]: error,
                  }))
                }
                disabled={isSubmitting}
              />
            ))}

            {formError && (
              <p className="request-document-error" role="alert">
                {formError}
              </p>
            )}

            <div className="request-document-actions">
              <button
                type="button"
                className="request-document-cancel"
                onClick={onBackToDashboard}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="request-document-submit"
                disabled={isSubmitting || isLoadingTypes}
              >
                <Send size={16} strokeWidth={2} aria-hidden="true" />
                {isSubmitting ? "Submitting…" : "Submit request"}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}

export default RequestDocumentPage;
