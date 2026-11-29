import { useState } from "react";
import { Eye } from "lucide-react";
import type { AdminDocumentRequest } from "@/features/document-requests/AdminDocumentRequestsType";
import {
  formatFee,
  formatSubmittedDateTime,
} from "@/features/document-requests/admin/AdminDocumentRequestsLogic";
import { updateAdminDocumentRequest } from "@/shared/api";
import { ApprovalStatusPill, ApproveIcon, RejectIcon } from "./ApprovalIcons";
import RequestReviewDetailsModal from "./RequestReviewDetailsModal";

type ApprovalRequestCardProps = {
  request: AdminDocumentRequest;
  /** Place in the first-come, first-served line (1 is the front). */
  queuePosition: number;
  onProcessed: (requestId: number) => void;
};

const ApprovalRequestCard = ({
  request,
  queuePosition,
  onProcessed,
}: ApprovalRequestCardProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isViewing, setIsViewing] = useState(false);

  const processRequest = async (status: "Approved" | "Rejected") => {
    setIsSubmitting(true);
    setError("");

    try {
      await updateAdminDocumentRequest(request.id, { status });
      onProcessed(request.id);
    } catch (submitError) {
      setError(
        submitError instanceof Error && submitError.message
          ? submitError.message
          : `Could not ${status.toLowerCase()} the request. Please try again.`,
      );
      setIsSubmitting(false);
    }
  };

  return (
    <section className="approvals-card">
      <div className="approvals-card-header">
        <span className="approvals-card-id">{request.request_number}</span>
        <ApprovalStatusPill
          status="pending"
          label="Pending"
          className="status-pending"
        />
        <span className="approvals-card-position">
          {queuePosition === 1 ? "Next in line" : `#${queuePosition} in line`}
        </span>
      </div>

      <dl className="approvals-card-grid">
        <div className="approvals-card-field">
          <dt>Resident</dt>
          <dd>{request.resident_name}</dd>
        </div>
        <div className="approvals-card-field">
          <dt>Document Type</dt>
          <dd>{request.document}</dd>
        </div>
        <div className="approvals-card-field">
          <dt>Purpose</dt>
          <dd>{request.purpose}</dd>
        </div>
        <div className="approvals-card-field">
          <dt>Fee</dt>
          <dd className="approvals-card-fee">{formatFee(request.fee)}</dd>
        </div>
        <div className="approvals-card-field">
          <dt>Submitted Date</dt>
          <dd>{formatSubmittedDateTime(request.submitted_at)}</dd>
        </div>
        <div className="approvals-card-field">
          <dt>Reference Number</dt>
          <dd>{request.request_number}</dd>
        </div>
      </dl>

      {error && (
        <p className="approvals-card-error" role="alert">
          {error}
        </p>
      )}

      <div className="approvals-card-actions">
        <button
          type="button"
          className="approvals-secondary-button approvals-view-button"
          onClick={() => setIsViewing(true)}
        >
          <Eye size={16} strokeWidth={2} aria-hidden="true" />
          <span>View</span>
        </button>
        <button
          type="button"
          className="approvals-approve-button"
          disabled={isSubmitting}
          onClick={() => void processRequest("Approved")}
        >
          <ApproveIcon />
          <span>Approve</span>
        </button>
        <button
          type="button"
          className="approvals-reject-button"
          disabled={isSubmitting}
          onClick={() => void processRequest("Rejected")}
        >
          <RejectIcon />
          <span>Reject</span>
        </button>
      </div>

      {isViewing && (
        <RequestReviewDetailsModal
          request={request}
          isSubmitting={isSubmitting}
          error={error}
          onClose={() => setIsViewing(false)}
          onApprove={() => void processRequest("Approved")}
          onReject={() => void processRequest("Rejected")}
        />
      )}
    </section>
  );
};

export default ApprovalRequestCard;
