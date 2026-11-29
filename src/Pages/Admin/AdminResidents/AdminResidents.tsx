import { useLiveRefresh, useLiveVersion } from "../../../Utils/Shared/liveUpdates";
import "../../../Styles/Admin/Pages/AdminDashboard.css";
import "../../../Styles/Admin/Pages/AdminResidents.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { AuthUser } from "../../../Utils/Shared/api";
import { fetchAdminDashboard, fetchResidents } from "../../../Utils/Shared/api";
import type { AdminResident } from "../../../Types/Admin/AdminResidentsType";
import { getPortalProfileName } from "../../../Utils/Admin/AdminDisplay";
import { isAdministrator } from "../../../Utils/Shared/routePaths";
import AdminSidebar from "../../../components/Admin/AdminDashboard/AdminSidebar";
import useResponsiveSidebar from "../../../Utils/Shared/useResponsiveSidebar";
import AdminTopbar from "../../../components/Admin/AdminDashboard/AdminTopbar";
import ResidentsToolbar from "../../../components/Admin/AdminResidents/ResidentsToolbar";
import ResidentsTable from "../../../components/Admin/AdminResidents/ResidentsTable";
import ResidentDetailsView from "../../../components/Admin/AdminResidents/ResidentDetailsView";
import {
  DEFAULT_RESIDENTS_FILTERS,
  NEXT_RESIDENTS_SORT,
  filterResidents,
  sortResidents,
} from "../../../Utils/Admin/AdminResidentsLogic";
import type {
  ResidentsFiltersState,
  ResidentsSortOrder,
} from "../../../Utils/Admin/AdminResidentsLogic";

type AdminResidentsProps = {
  user: AuthUser;
  unreadNotifications: number;
  onDashboard: () => void;
  onDocumentRequests: () => void;
  onRequestHistory: () => void;
  onApprovals: () => void;
  onDocumentManagement: () => void;
  onNotifications: () => void;
  onReports: () => void;
  onActivityLogs: () => void;
  onUserManagement: () => void;
  onLogout: () => void;
};

const AdminResidents = ({
  user,
  unreadNotifications,
  onDashboard,
  onDocumentRequests,
  onRequestHistory,
  onApprovals,
  onDocumentManagement,
  onNotifications,
  onReports,
  onActivityLogs,
  onUserManagement,
  onLogout,
}: AdminResidentsProps) => {
  const [residents, setResidents] = useState<AdminResident[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState<ResidentsFiltersState>(
    DEFAULT_RESIDENTS_FILTERS,
  );
  const [sortOrder, setSortOrder] = useState<ResidentsSortOrder>("default");
  const [selectedResidentId, setSelectedResidentId] = useState<number | null>(
    null,
  );
  const [sidebarStats, setSidebarStats] = useState({
    pending: 0,
    approved: 0,
    pendingRegistrations: 0,
  });

  const loadResidents = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      setResidents(await fetchResidents());
    } catch {
      setError("Could not load the residents. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResidents();
  }, [loadResidents]);

  // Live update: reload without a spinner; keep the current list on failure.
  useLiveRefresh(() => {
    fetchResidents()
      .then(setResidents)
      .catch(() => undefined);
  });

  const liveVersion = useLiveVersion();

  // Sidebar badges stay consistent with the dashboard without blocking the page.
  useEffect(() => {
    let cancelled = false;

    fetchAdminDashboard()
      .then((data) => {
        if (!cancelled) {
          setSidebarStats({
            pending: data.stats.pending,
            pendingRegistrations: data.stats.pending_registrations,
            approved: data.stats.approved,
          });
        }
      })
      .catch(() => {
        // Badges are optional here; the residents list still loads.
      });

    return () => {
      cancelled = true;
    };
  }, [liveVersion]);

  const filteredResidents = useMemo(
    () => filterResidents(residents, filters),
    [residents, filters],
  );
  const sortedResidents = useMemo(
    () => sortResidents(filteredResidents, sortOrder),
    [filteredResidents, sortOrder],
  );

  const fullName = getPortalProfileName(user);

  const { isDrawerOpen, closeDrawer, toggleDrawer } = useResponsiveSidebar();

  return (
    <div className="admin-dashboard">
      <AdminSidebar
        pendingRequests={sidebarStats.pending}
        pendingApprovals={
          sidebarStats.pending + sidebarStats.pendingRegistrations
        }
        unreadNotifications={unreadNotifications}
        user={user}
        activeItem="residents"
        onDashboard={onDashboard}
        onResidents={() => undefined}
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
          title="Residents"
          subtitle="Manage registered residents of Barangay Lagab."
        />

        {selectedResidentId !== null ? (
          <ResidentDetailsView
            residentId={selectedResidentId}
            canManage={isAdministrator(user)}
            onBack={() => setSelectedResidentId(null)}
            onResidentChanged={() => void loadResidents()}
          />
        ) : (
          <>
            {error && (
              <div className="admin-error-banner" role="alert">
                <span>{error}</span>
                <button type="button" onClick={() => void loadResidents()}>
                  Retry
                </button>
              </div>
            )}

            <ResidentsToolbar
              residents={residents}
              search={filters.search}
              purok={filters.purok}
              status={filters.status}
              sortOrder={sortOrder}
              onSortToggle={() =>
                setSortOrder((previous) => NEXT_RESIDENTS_SORT[previous])
              }
              resultCount={filteredResidents.length}
              totalCount={residents.length}
              onSearchChange={(search) =>
                setFilters((previous) => ({ ...previous, search }))
              }
              onPurokChange={(purok) =>
                setFilters((previous) => ({ ...previous, purok }))
              }
              onStatusChange={(status) =>
                setFilters((previous) => ({ ...previous, status }))
              }
            />

            {isLoading && residents.length === 0 ? (
              <p className="admin-loading-state">Loading the residents…</p>
            ) : (
              <ResidentsTable
                residents={sortedResidents}
                onView={(resident) => setSelectedResidentId(resident.id)}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default AdminResidents;
