/** Admin document requests, request history and attachments. */

import type {
  AdminDocumentRequest,
  AdminDocumentRequestActionPayload,
  AdminDocumentRequestDetail,
  AdminRequestAttachmentKind,
} from "@/features/document-requests/AdminDocumentRequestsType";
import type {
  AdminRequestHistoryEntry,
} from "@/features/document-requests/AdminRequestHistoryType";
import { ApiError, authedFetch, parseErrorMessage } from "./client";

export const fetchAdminDocumentRequests = async (): Promise<
  AdminDocumentRequest[]
> => {
  const response = await authedFetch("/api/admin/document-requests");
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      parseErrorMessage(body, "Could not load the document requests."),
    );
  }

  return (body as AdminDocumentRequest[]) ?? [];
};

/** Pending requests only, oldest first (the server's FIFO queue). */
export const fetchPendingRequestQueue = async (): Promise<
  AdminDocumentRequest[]
> => {
  const response = await authedFetch("/api/admin/document-requests/queue");
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      parseErrorMessage(body, "Could not load the request queue."),
    );
  }

  return (body as AdminDocumentRequest[]) ?? [];
};

export const fetchAdminRequestHistory = async (): Promise<
  AdminRequestHistoryEntry[]
> => {
  const response = await authedFetch("/api/admin/request-history");
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      parseErrorMessage(body, "Could not load the request history."),
    );
  }

  return (body as AdminRequestHistoryEntry[]) ?? [];
};

export const fetchAdminDocumentRequestDetail = async (
  requestId: number,
): Promise<AdminDocumentRequestDetail> => {
  const response = await authedFetch(
    `/api/admin/document-requests/${requestId}`,
  );
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      parseErrorMessage(body, "Could not load the request details."),
    );
  }

  return body as AdminDocumentRequestDetail;
};

export const updateAdminDocumentRequest = async (
  requestId: number,
  payload: AdminDocumentRequestActionPayload,
): Promise<AdminDocumentRequestDetail> => {
  const response = await authedFetch(
    `/api/admin/document-requests/${requestId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      parseErrorMessage(body, "Could not update the document request."),
    );
  }

  return body as AdminDocumentRequestDetail;
};

/**
 * Downloads one of a request's images as a Blob (authenticated endpoint only).
 * Callers display it via an object URL and revoke it when done.
 */
export const fetchAdminRequestAttachment = async (
  requestId: number,
  kind: AdminRequestAttachmentKind,
): Promise<Blob> => {
  const response = await authedFetch(
    `/api/admin/document-requests/${requestId}/attachment?kind=${kind}`,
  );

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      parseErrorMessage(body, "Could not load the attachment."),
    );
  }

  return response.blob();
};
