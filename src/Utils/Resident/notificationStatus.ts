import type { ApiNotification } from "../Shared/api";
import { STATUS_DISPLAY } from "@/features/potholes/resident/potholeReportDisplay";

export type NotificationStatusTone = "success" | "info" | "warning" | "error";

export type NotificationStatus = {
  label: string;
  tone: NotificationStatusTone;
};

/** Keyed by notification title (see backend/app/routers/). */
const STATUS_BY_TITLE: Record<string, NotificationStatus> = {
  "Request Approved": { label: "Approved", tone: "success" },
  "Request Processing": { label: "Processing", tone: "info" },
  "Your Document Is Ready for Pickup!": {
    label: "Ready for pickup",
    tone: "warning",
  },
  "Request Ready for Pickup": { label: "Ready for pickup", tone: "warning" },
  "Request Completed": { label: "Completed", tone: "success" },
  "Request Rejected": { label: "Rejected", tone: "error" },
  "Registration approved": { label: "Approved", tone: "success" },
  "Registration rejected": { label: "Rejected", tone: "error" },
};

/**
 * Pothole updates share one title, so the status is read from the message
 * ("... is now Verified."). The pill uses the same wording as "My reports".
 */
const POTHOLE_STATUSES: [string, NotificationStatus][] = [
  ["Verified", { label: STATUS_DISPLAY.verified.label, tone: "info" }],
  [
    "Under Maintenance",
    { label: STATUS_DISPLAY.under_maintenance.label, tone: "warning" },
  ],
  ["Resolved", { label: STATUS_DISPLAY.resolved.label, tone: "success" }],
  ["Rejected", { label: STATUS_DISPLAY.rejected.label, tone: "error" }],
];

/** The status a notification announces, or `null` when it announces none. */
export const getNotificationStatus = (
  notification: ApiNotification,
): NotificationStatus | null => {
  if (notification.title === "Pothole report update") {
    const match = POTHOLE_STATUSES.find(([name]) =>
      notification.message.includes(` is now ${name}.`),
    );
    return match ? match[1] : null;
  }

  return STATUS_BY_TITLE[notification.title] ?? null;
};
