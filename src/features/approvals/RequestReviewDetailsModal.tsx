import { useCallback, useEffect, useRef, useState } from "react";
import "@/shared/styles/admin/ResidentStatusConfirmModal.css";
import type {
  AdminDocumentRequest,
  AdminDocumentRequestDetail,
} from "@/features/document-requests/AdminDocumentRequestsType";
import { fetchAdminDocumentRequestDetail } from "@/shared/api";
import {
  formatFee,
  formatSubmittedDateTime,
} from "@/features/document-requests/admin/AdminDocumentRequestsLogic";
import useModalBehavior from "@/shared/hooks/useModalBehavior";
import RequestAttachmentCard from "@/features/document-requests/admin/RequestAttachmentCard";
import { ApprovalStatusPill, ApproveIcon, RejectIcon } from "./ApprovalIcons";
import { DetailSection } from "./RegistrationDetailsModal";

type RequestReviewDetailsModalProps = {
  request: AdminDocumentRequest;
  isSubmitting: boolean;
  /** Why the last approve/reject failed, if it did. */
  error: string;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
};

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

/**
 * "View" dialog of a pending document request: the request, the resident's
 * information and the attached image, with Approve/Reject at the bottom.
 */
const RequestReviewDetailsModal = ({
  request,
  isSubmitting,
  error,
  onClose,
  onApprove,
  onReject,
}: RequestReviewDetailsModalProps) => {
  const dialogRef = useRef<HTMLElement | null>(null);
  const [detail, setDetail] = useState<AdminDocumentRequestDetail | null>(null);
  const [loadError, setLoadError] = useState("");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // While the larger image is open, Escape closes only the image.
  useModalBehavior(dialogRef, onClose, !isPreviewOpen);

  const loadDetail = useCallback(async () => {
    setLoadError("");

    try {
      setDetail(await fetchAdminDocumentRequestDetail(request.id));
    } catch {
      setLoadError("Could not load the request details. Please try again.");
    }
  }, [request.id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const resident = detail?.resident;

  return (
    <div
      className="residents-confirm-backdrop"
      onClick={onClose}
      role="presentation"
    >
      <section
        ref={dialogRef}
        className="registration-details-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-review-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="registration-details-header">
          <div>
            <h2 id="request-review-title">{request.resident_name}</h2>
            <span className="approvals-card-id">{request.request_number}</span>
          </div>
          <ApprovalStatusPill
            status="pending"
            label="Pending"
            className="status-pending"
          />
        </header>

        <DetailSection
          title="Request"
          fields={[
            { label: "Document Type", value: request.document },
            { label: "Purpose", value: request.purpose },
            { label: "Fee", value: formatFee(request.fee) },
            {
              label: "Submitted",
              value: formatSubmittedDateTime(request.submitted_at),
            },
          ]}
        />

        {loadError ? (
          <div className="admin-error-banner" role="alert">
            <span>{loadError}</span>
            <button type="button" onClick={() => void loadDetail()}>
              Retry
            </button>
          </div>
        ) : !detail ? (
          <p className="admin-loading-state">
            Loading the resident’s information…
          </p>
        ) : (
          <>
            {resident && (
              <>
                <DetailSection
                  title="Resident Information"
                  fields={[
                    { label: "Full Name", value: resident.full_name },
                    { label: "Resident ID", value: resident.resident_code },
                    {
                      label: "Account Status",
                      value: capitalize(resident.account_status),
                    },
                    { label: "Date of Birth", value: resident.date_of_birth },
                    {
                      label: "Place of Birth",
                      value: resident.place_of_birth,
                    },
                    { label: "Sex", value: resident.sex },
                    { label: "Civil Status", value: resident.civil_status },
                    { label: "Nationality", value: resident.nationality },
                    { label: "Voter Status", value: resident.voter_status },
                    { label: "Occupation", value: resident.occupation },
                  ]}
                />
                <DetailSection
                  title="Address and Contact"
                  fields={[
                    { label: "Full Address", value: resident.address },
                    { label: "Purok", value: resident.purok },
                    {
                      label: "Years of Residency",
                      value: resident.years_of_residency,
                    },
                    { label: "Contact Number", value: resident.contact_number },
                    { label: "Email Address", value: detail.email },
                  ]}
                />
              </>
            )}

            <RequestAttachmentCard
              requestId={detail.id}
              kind="purok_clearance"
              title="Purok Clearance"
              attachment={detail.attachment}
              onPreviewChange={setIsPreviewOpen}
            />
            <RequestAttachmentCard
              requestId={detail.id}
              kind="valid_id"
              title="Valid ID"
              attachment={detail.valid_id_attachment}
              onPreviewChange={setIsPreviewOpen}
            />
          </>
        )}

        {error && (
          <p className="approvals-card-error" role="alert">
            {error}
          </p>
        )}

        <div className="approvals-card-actions registration-details-actions">
          <button
            type="button"
            className="approvals-secondary-button"
            onClick={onClose}
          >
            Close
          </button>
          {/* Enabled only once the details are on screen to be checked. */}
          <button
            type="button"
            className="approvals-approve-button"
            disabled={isSubmitting || !detail}
            onClick={onApprove}
          >
            <ApproveIcon />
            <span>Approve</span>
          </button>
          <button
            type="button"
            className="approvals-reject-button"
            disabled={isSubmitting || !detail}
            onClick={onReject}
          >
            <RejectIcon />
            <span>Reject</span>
          </button>
        </div>
      </section>
    </div>
  );
};

export default RequestReviewDetailsModal;
