import type { AdminYearlyPoint } from "./AdminDashboardType";
import {
  REQUEST_STATUS_COLORS,
  changeTone,
  formatChange,
  formatCount,
} from "./AdminAnalyticsDisplay";

type YearlyRequestsProps = {
  /** One point per year, oldest first (from the backend analytics). */
  points: AdminYearlyPoint[];
};

/** Neutral: it groups several statuses, so it borrows none of their colours. */
const IN_PROGRESS_COLOR = "#64748b";

/**
 * Yearly request totals, newest year first. Each year shows its total, the
 * change from the year before, and how many requests are completed, still in
 * progress or rejected.
 */
const YearlyRequests = ({ points }: YearlyRequestsProps) => (
  <div className="analytics-yearly">
    <h4 className="analytics-subtitle">Yearly Requests</h4>

    <ul>
      {points
        .map((point, index) => {
          const previous = index > 0 ? points[index - 1] : null;
          const change = previous ? point.requests - previous.requests : 0;
          const outcomes = [
            {
              label: "Completed",
              count: point.completed,
              color: REQUEST_STATUS_COLORS.Completed,
            },
            {
              label: "In progress",
              count: point.requests - point.completed - point.rejected,
              color: IN_PROGRESS_COLOR,
            },
            {
              label: "Rejected",
              count: point.rejected,
              color: REQUEST_STATUS_COLORS.Rejected,
            },
          ];

          return (
            <li key={point.year} className="analytics-year-card">
              <div className="analytics-year-top">
                <span className="analytics-year-label">{point.year}</span>
                <span
                  className={`analytics-year-change ${
                    previous ? changeTone(change) : "is-flat"
                  }`}
                >
                  {previous
                    ? `${formatChange(change, point.change_percentage)} vs ${previous.year}`
                    : "First year"}
                </span>
              </div>

              <p className="analytics-year-total">
                <strong>{formatCount(point.requests)}</strong>
                {point.requests === 1 ? "request" : "requests"}
              </p>

              {/* Decorative: the same numbers are listed just below. */}
              <div className="analytics-year-bar" aria-hidden="true">
                {outcomes
                  .filter((outcome) => outcome.count > 0)
                  .map((outcome) => (
                    <span
                      key={outcome.label}
                      style={{
                        flexGrow: outcome.count,
                        background: outcome.color,
                      }}
                    />
                  ))}
              </div>

              <dl className="analytics-year-outcomes">
                {outcomes.map((outcome) => (
                  <div key={outcome.label}>
                    <dt>
                      <span
                        className="admin-legend-dot"
                        style={{ background: outcome.color }}
                        aria-hidden="true"
                      />
                      {outcome.label}
                    </dt>
                    <dd>{formatCount(outcome.count)}</dd>
                  </div>
                ))}
              </dl>
            </li>
          );
        })
        .reverse()}
    </ul>
  </div>
);

export default YearlyRequests;
