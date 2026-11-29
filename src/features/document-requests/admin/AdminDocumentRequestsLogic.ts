import type { AdminDocumentRequest } from "@/features/document-requests/AdminDocumentRequestsType";
import { getRequestStatusMeta } from "@/features/residents/AdminResidentsLogic";
import type { ResidentStatusMeta } from "@/features/residents/AdminResidentsLogic";

export type DocumentRequestsFiltersState = {
  search: string;
  status: string;
  document: string;
};

export const DEFAULT_DOCUMENT_REQUESTS_FILTERS: DocumentRequestsFiltersState = {
  search: "",
  status: "all",
  document: "all",
};

export const REQUEST_STATUS_OPTIONS = [
  "Pending",
  "Approved",
  "Processing",
  "Ready for Pickup",
  "Completed",
  "Rejected",
];

export function getDocumentRequestStatusMeta(
  status: string,
): ResidentStatusMeta {
  return getRequestStatusMeta(status);
}

export function getUniqueDocuments(requests: AdminDocumentRequest[]): string[] {
  return Array.from(
    new Set(requests.map((request) => request.document.trim())),
  ).sort((a, b) => a.localeCompare(b));
}

export function filterDocumentRequests(
  requests: AdminDocumentRequest[],
  filters: DocumentRequestsFiltersState,
): AdminDocumentRequest[] {
  const search = filters.search.trim().toLowerCase();

  return requests.filter((request) => {
    if (filters.status !== "all" && request.status !== filters.status) {
      return false;
    }

    if (filters.document !== "all" && request.document !== filters.document) {
      return false;
    }

    if (search) {
      const haystack =
        `${request.resident_name} ${request.request_number}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });
}

/** Hash table of request ID -> the request as it was last shown. */
export type RequestSnapshot = Map<number, AdminDocumentRequest>;

export type RequestChanges = {
  /** New requests and requests whose status changed (rows to highlight). */
  changedIds: number[];
  /** What to tell the user; "" when nothing changed. */
  message: string;
};

export function snapshotRequests(
  requests: AdminDocumentRequest[],
): RequestSnapshot {
  return new Map(requests.map((request) => [request.id, request]));
}

/**
 * Compares a reloaded list with the previous snapshot. Each request is looked
 * up by ID in the hash table (O(1) on average), so this takes O(n) time.
 */
export function findRequestChanges(
  previous: RequestSnapshot,
  next: AdminDocumentRequest[],
): RequestChanges {
  const changedIds: number[] = [];
  const messages: string[] = [];

  for (const request of next) {
    const before = previous.get(request.id);

    if (!before) {
      changedIds.push(request.id);
      messages.push(`New request received: ${request.request_number}.`);
    } else if (before.status !== request.status) {
      changedIds.push(request.id);
      messages.push(
        `${request.request_number} changed from ${before.status} to ${request.status}.`,
      );
    }
  }

  const current = snapshotRequests(next);
  for (const [id, request] of previous) {
    if (!current.has(id)) {
      messages.push(`${request.request_number} was removed.`);
    }
  }

  return {
    changedIds,
    message:
      messages.length > 1
        ? `${messages.length} requests were updated.`
        : (messages[0] ?? ""),
  };
}

export function formatFee(fee: number): string {
  if (!fee) {
    return "Free";
  }

  return `₱${fee.toFixed(2)}`;
}

export function formatSubmittedDateTime(value: string): string {
  return `${value.slice(0, 10)} ${value.slice(11, 16)}`;
}
