import { useLiveRefresh } from "../../../Utils/Shared/liveUpdates";
import "../../../Styles/Admin/Pages/AdminDashboard.css";
import { useCallback, useEffect, useState } from "react";
import type { ApiNotification, AuthUser } from "../../../Utils/Shared/api";
import { fetchAdminDashboard } from "../../../Utils/Shared/api";
import type { AdminDashboardData } from "../../../Types/Admin/AdminDashboardType";
import { getPortalProfileName } from "../../../Utils/Admin/AdminDisplay";
import { isAdministrator } from "../../../Utils/Shared/routePaths";
import type { AdminStatusFilter } from "../../../Utils/Admin/AdminDashboardLogic";
import AdminSidebar from "../../../components/Admin/AdminDashboard/AdminSidebar";
import AdminTopbar from "../../../components/Admin/AdminDashboard/AdminTopbar";
import AdminStatusStrip from "../../../components/Admin/AdminDashboard/AdminStatusStrip";
import AdminStatsGrid from "../../../components/Admin/AdminDashboard/AdminStatsGrid";
import MonthlyRequestsChart from "../../../components/Admin/AdminDashboard/MonthlyRequestsChart";
import DocumentTypeDonut from "../../../components/Admin/AdminDashboard/DocumentTypeDonut";
import AdminRecentRequests from "../../../components/Admin/AdminDashboard/AdminRecentRequests";
import AdminRecentRequestsModal from "../../../components/Admin/AdminDashboard/AdminRecentRequestsModal";
import RecentRegistrations from "../../../components/Admin/AdminDashboard/RecentRegistrations";
import AdminNotificationsCard from "../../../components/Admin/AdminDashboard/AdminNotificationsCard";
import RequestStatusBreakdown from "../../../components/Admin/AdminDashboard/RequestStatusBreakdown";
import PurokDistributionPanel from "../../../components/Admin/AdminDashboard/PurokDistributionPanel";
import {
  formatChange,
  formatCount,
  formatManilaDateTime,
} from "../../../Utils/Admin/AdminAnalyticsDisplay";
import useResponsiveSidebar from "../../../Utils/Shared/useResponsiveSidebar";

type AdminDashboardProps = {
  user: AuthUser;
  unreadNotifications: number;
  /** Live notifications from GET /api/notifications (polled by App). */
  notifications: ApiNotification[];
  onNotifications: () => void;
  onResidents: () => void;
  onDocumentRequests: () => void;
  onRequestHistory: () => void;
  onApprovals: () => void;
  onDocumentManagement: () => void;
  onReports: () => void;
  onActivityLogs: () => void;
  onUserManagement: () => void;
  onLogout: () => void;
  /** Opens a request's details screen (request number passed via router state). */
  onOpenRequest: (requestNumber: string) => void;
};

const AdminDashboard = ({
  user,
  unreadNotifications,
  notifications,
  onNotifications,
  onResidents,
  onDocumentRequests,
  onRequestHistory,
  onApprovals,
  onDocumentManagement,
  onReports,
  onActivityLogs,
  onUserManagement,
  onLogout,
  onOpenRequest,
}: AdminDashboardProps) => {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  /** Status shown in the Recent Requests modal; null while it is closed. */
  const [modalFilter, setModalFilter] = useState<AdminStatusFilter | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      setData(await fetchAdminDashboard());
    } catch {
      setError("Could not load the dashboard data. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  // Live update: reload without a spinner; keep the current list on failure.
  useLiveRefresh(() => {
    fetchAdminDashboard()
      .then(setData)
      .catch(() => undefined);
  });

  const fullName = getPortalProfileName(user);

  const { isDrawerOpen, closeDrawer, toggleDrawer } = useResponsiveSidebar();

  return (
    <div className="admin-dashboard">
      <AdminSidebar
        pendingRequests={data?.stats.pending ?? 0}
        pendingApprovals={
          (data?.stats.pending ?? 0) + (data?.stats.pending_registrations ?? 0)
        }
        unreadNotifications={unreadNotifications}
        user={user}
        activeItem="dashboard"
        onDashboard={() => undefined}
        onResidents={onResidents}
        onDocumentRequests={onDocumentRequests}
        onRequestHistory={onRequestHistory}
        onApprovals={onApprovals}
        onDocumentManagement={onDocumentManagement}
        onReports={onReports}
        onActivityLogs={onActivityLogs}
        onUserManagement={onUserManagement}
        onNotifications={onNotifications}
        onLogout={onLogout}
        isOpen={isDrawerOpen}
        onNavigate={closeDrawer}
      />

      {isDrawerOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={closeDrawer}
        />
      )}

      <main className="admin-main">
        <AdminTopbar
          fullName={fullName || "Administrator"}
          onMenuToggle={toggleDrawer}
        />

        {error && (
          <div className="admin-error-banner" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => void loadDashboard()}>
              Retry
            </button>
          </div>
        )}

        {isAdministrator(user) && Boolean(data?.stats.pending_registrations) && (
          <div className="admin-registrations-callout" role="status">
            <span>
              {data?.stats.pending_registrations} resident registration
              {data?.stats.pending_registrations === 1 ? " is" : "s are"} waiting
              for your approval.
            </span>
            <button type="button" onClick={onApprovals}>
              Review
            </button>
          </div>
        )}

        {isLoading && !data ? (
          <p className="admin-loading-state">Loading the dashboard…</p>
        ) : (
          data && (
            /* Mobile-first order: status summary → Pending/Approved →
               Recent Requests → remaining stats → charts → registrations →
               notifications. The desktop grid in AdminDashboard.css places
               these same sections back into the analytics-oriented layout. */
            <div className="admin-dashboard-layout">
              <AdminStatusStrip
                requests={data.recent_requests}
                onOpenStatus={setModalFilter}
              />

              {modalFilter && (
                <AdminRecentRequestsModal
                  requests={data.recent_requests}
                  filter={modalFilter}
                  onFilterChange={setModalFilter}
                  onClose={() => setModalFilter(null)}
                  onOpenRequest={onOpenRequest}
                  onViewAll={onDocumentRequests}
                />
              )}

              <AdminStatsGrid stats={data.stats} group="highlights" />

              <AdminRecentRequests
                requests={data.recent_requests}
                onViewAll={onDocumentRequests}
                onOpenRequest={onOpenRequest}
              />

              <AdminStatsGrid stats={data.stats} group="remaining" />

              <div className="admin-charts-grid">
                <MonthlyRequestsChart data={data.monthly} />
                <DocumentTypeDonut data={data.document_types} />
              </div>

              {/* Analytics computed by the backend (Pandas) from live records. */}
              <div className="admin-analytics-grid">
                <RequestStatusBreakdown
                  items={data.request_status}
                  scope="All document requests, by current status"
                >
                  {data.yearly.length > 0 && (
                    <div className="analytics-yearly">
                      <h4 className="analytics-subtitle">Yearly Requests</h4>
                      <ul>
                        {data.yearly.map((point, index) => (
                          <li key={point.year}>
                            <span>{point.year}</span>
                            <strong>{formatCount(point.requests)}</strong>
                            <span className="analytics-yearly-change">
                              {index === 0
                                ? "First year"
                                : `${formatChange(
                                    point.requests - data.yearly[index - 1].requests,
                                    point.change_percentage,
                                  )} vs ${data.yearly[index - 1].year}`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </RequestStatusBreakdown>
                <PurokDistributionPanel
                  summary={data.resident_summary}
                  puroks={data.purok_distribution}
                />
                <p className="analytics-generated-note">
                  Statistics from live records · updated{" "}
                  {formatManilaDateTime(data.generated_at)} (Philippine time)
                  {isLoading ? " · refreshing…" : ""}
                </p>
              </div>

              <div className="admin-side-stack">
                <RecentRegistrations
                  registrations={data.recent_registrations}
                />
                <AdminNotificationsCard
                  notifications={notifications}
                  activities={data.recent_activity}
                  onOpen={onNotifications}
                />
              </div>
            </div>
          )
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
