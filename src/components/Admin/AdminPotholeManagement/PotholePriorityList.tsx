import { useEffect, useState } from "react";
import PotholeStatusBadge from "./PotholeStatusBadge";
import { fetchAdminPotholePriority } from "../../../Utils/Shared/api";
import { toUtcTimestamp } from "../../../Utils/Admin/AdminDashboardLogic";
import type {
  ApiPotholePriorityItem,
  PotholeReport,
} from "../../../Types/Admin/AdminPotholeManagementType";

const SHORT_LIST_SIZE = 5;
const DAY_MS = 86_400_000;

type PotholePriorityListProps = {
  /** The loaded reports: whenever they change, the order is fetched again. */
  reports: PotholeReport[];
  onViewDetails: (reportId: string) => void;
};

const countLabel = (item: ApiPotholePriorityItem): string => {
  if (item.count_source === "none") {
    return "Not counted";
  }

  const noun = item.pothole_count === 1 ? "pothole" : "potholes";
  const source = item.count_source === "confirmed" ? "confirmed" : "AI count";

  return `${item.pothole_count} ${noun} (${source})`;
};

const waitingLabel = (reportedAt: string): string => {
  const elapsed = Date.now() - Date.parse(toUtcTimestamp(reportedAt));
  const days = Math.max(0, Math.floor(elapsed / DAY_MS));

  if (days === 0) {
    return "Less than a day";
  }

  return days === 1 ? "1 day" : `${days} days`;
};

/** Reports waiting for repair, ranked by the server's priority queue. */
const PotholePriorityList = ({
  reports,
  onViewDetails,
}: PotholePriorityListProps) => {
  const [items, setItems] = useState<ApiPotholePriorityItem[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetchAdminPotholePriority()
      .then((nextItems) => {
        if (!cancelled) {
          setItems(nextItems);
          setHasFailed(false);
        }
      })
      .catch(() => {
        // The last good order stays on screen.
        if (!cancelled) setHasFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [reports]);

  const visibleItems = showAll ? items : items?.slice(0, SHORT_LIST_SIZE);

  return (
    <section className="admin-panel" aria-labelledby="pothole-priority-title">
      <div className="admin-panel-header">
        <h2 id="pothole-priority-title" className="admin-panel-title">
          Repair Priority
        </h2>
        <span className="pothole-purok-hint">
          Suggested order: most potholes, then longest waiting. Covers all
          pending and verified reports.
        </span>
      </div>

      {hasFailed && (
        <p className="pothole-priority-message" role="alert">
          The repair priority list could not be updated. Use Refresh to try
          again.
        </p>
      )}

      {items === null && !hasFailed && (
        <p className="pothole-priority-message">Loading the priority list…</p>
      )}

      {items?.length === 0 && (
        <p className="pothole-priority-message">
          No reports are waiting for repair.
        </p>
      )}

      {visibleItems && visibleItems.length > 0 && (
        <ol className="pothole-priority-list">
          {visibleItems.map((item) => (
            <li key={item.id} className="pothole-priority-row">
              <span className="pothole-priority-rank">{item.rank}</span>
              <span className="pothole-priority-report">
                <strong>{item.report_number}</strong>
                <span>
                  {[item.purok, item.location_description]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span>{countLabel(item)}</span>
              <span>{waitingLabel(item.reported_at)}</span>
              <PotholeStatusBadge status={item.status} />
              <button
                type="button"
                className="pothole-button"
                aria-label={`View ${item.report_number}`}
                onClick={() => onViewDetails(item.report_number)}
              >
                View
              </button>
            </li>
          ))}
        </ol>
      )}

      {items && items.length > SHORT_LIST_SIZE && (
        <button
          type="button"
          className="pothole-button"
          aria-expanded={showAll}
          onClick={() => setShowAll((current) => !current)}
        >
          {showAll ? "Show top 5" : `Show all ${items.length}`}
        </button>
      )}
    </section>
  );
};

export default PotholePriorityList;
