import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import LoginPage from "@/features/auth/login/LoginPage";
import CreateAccount from "@/features/auth/create-account/CreateAccount";
import Dashboard from "@/features/dashboard/resident/Dashboard";
import AdminDashboard from "@/features/dashboard/admin/AdminDashboard";
import AdminResidents from "@/features/residents/AdminResidents";
import AdminDocumentRequests from "@/features/document-requests/admin/AdminDocumentRequests";
import AdminRequestHistory from "@/features/document-requests/admin-history/AdminRequestHistory";
import AdminDocumentManagement from "@/features/official-documents/AdminDocumentManagement";
import AdminApprovals from "@/features/approvals/AdminApprovals";
import AdminReports from "@/features/reports/AdminReports";
import AdminLogs from "@/features/activity-logs/AdminLogs";
import AdminUserManagement from "@/features/staff/AdminUserManagement";
import AdminNotification from "@/features/notifications/admin/AdminNotification";
import MyRequests from "@/features/document-requests/my-requests/MyRequests";
import RequestHistory from "@/features/document-requests/request-history/RequestHistory";
import NotificationPage from "@/features/notifications/resident/NotificationPage";
import RequestDocumentPage from "@/features/document-requests/request-document/RequestDocumentPage";
import PotholeDetection from "@/features/potholes/resident/PotholeDetection";
import ResidentProfilePage from "@/features/profile/ResidentProfilePage";
import ForgotPasswordPage from "@/features/auth/forgot-password/ForgotPasswordPage";
import ResetPasswordPage from "@/features/auth/reset-password/ResetPasswordPage";
import CookiePolicyPage from "@/features/legal/CookiePolicyPage";
import PrivacyPolicyPage from "@/features/legal/PrivacyPolicyPage";
import TermsPage from "@/features/legal/TermsPage";
import {
  clearSession,
  fetchNotifications,
  fetchRequests,
  getSessionUser,
  logoutUser,
  mapApiRequest,
  watchForChanges,
  type ApiNotification,
  type AuthUser,
} from "@/shared/api";
import type { Request } from "@/features/document-requests/DashboardType";
import {
  ADMIN_APPROVALS_PATH,
  ADMIN_DOCUMENT_MANAGEMENT_PATH,
  ADMIN_DOCUMENT_REQUESTS_PATH,
  ADMIN_HOME_PATH,
  ADMIN_REQUEST_HISTORY_PATH,
  ADMIN_REPORTS_PATH,
  ADMIN_RESIDENTS_PATH,
  ADMIN_ACTIVITY_LOGS_PATH,
  ADMIN_POTHOLE_MANAGEMENT_PATH,
  ADMIN_USER_MANAGEMENT_PATH,
  COOKIE_POLICY_PATH,
  CREATE_ACCOUNT_PATH,
  FORGOT_PASSWORD_PATH,
  getHomePath,
  isAdminPortalUser,
  LEGACY_RESIDENT_HOME_PATH,
  LOGIN_PATH,
  NOTIFICATIONS_PATH,
  RESIDENT_HOME_PATH,
  RESIDENT_MY_REQUESTS_PATH,
  RESIDENT_PROFILE_PATH,
  RESIDENT_REQUEST_DOCUMENT_PATH,
  RESIDENT_REQUEST_HISTORY_PATH,
  RESET_PASSWORD_PATH,
  POTHOLE_DETECTION_PATH,
  PRIVACY_POLICY_PATH,
  TERMS_PATH,
} from "@/shared/lib/routePaths";
import { announceLiveUpdate } from "@/shared/lib/liveUpdates";
import {
  HomeRoute,
  PublicOnly,
  RequireAdministrator,
  RequireAdminPortal,
  RequireAuth,
  RequireResident,
} from "./guards";
import ResidentLinkNotice from "./ResidentLinkNotice";

// Loaded on demand so the map library is only downloaded by those who open it.
const AdminPotholeManagement = lazy(
  () => import("@/features/potholes/admin/AdminPotholeManagement"),
);

/**
 * Fallback polling interval (GET /api/notifications) while signed in. Changes
 * normally arrive within seconds through the live update stream; this covers
 * networks that block it.
 */
const NOTIFICATION_REFRESH_MS = 30000;

function AppRoutes() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<AuthUser | null>(getSessionUser);
  const [requests, setRequests] = useState<Request[]>([]);
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState("");

  const loadUserData = useCallback(async () => {
    setIsLoadingData(true);
    setDataError("");

    try {
      const [apiRequests, apiNotifications] = await Promise.all([
        fetchRequests(),
        fetchNotifications(),
      ]);

      setRequests(apiRequests.map(mapApiRequest));
      setNotifications(apiNotifications);
    } catch {
      setDataError("Could not load your data. Please try again.");
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      setNotifications(await fetchNotifications());
    } catch {
      // Background refresh only: a transient failure must not disturb the page
      // the user is looking at (the badge simply keeps its last value).
    }
  }, []);

  const refreshRequests = useCallback(async () => {
    try {
      setRequests((await fetchRequests()).map(mapApiRequest));
    } catch {
      // Background refresh only, like refreshNotifications.
    }
  }, []);

  // Live updates: reload as soon as the server reports a change.
  useEffect(() => {
    if (!user) {
      return;
    }

    return watchForChanges(() => {
      void refreshNotifications();
      if (!isAdminPortalUser(user)) {
        void refreshRequests();
      }
      announceLiveUpdate();
    });
  }, [user, refreshNotifications, refreshRequests]);

  useEffect(() => {
    if (user) {
      void loadUserData();
    }
  }, [user, loadUserData]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const timer = window.setInterval(() => {
      void refreshNotifications();
    }, NOTIFICATION_REFRESH_MS);
    const handleWindowFocus = () => {
      void refreshNotifications();
    };
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [user, refreshNotifications]);

  const handleRequestCreated = () => {
    void loadUserData();
    navigate(RESIDENT_MY_REQUESTS_PATH);
  };

  const handleLogout = () => {
    void logoutUser();
    setUser(null);
    setRequests([]);
    setNotifications([]);
    navigate(LOGIN_PATH, { replace: true });
  };

  /** Signs out but stays on the page, so signing in returns to it. */
  const handleSwitchAccount = () => {
    void logoutUser();
    setUser(null);
    setRequests([]);
    setNotifications([]);
  };

  const handleSessionExpired = () => {
    clearSession();
    setUser(null);
    setRequests([]);
    setNotifications([]);
    navigate(LOGIN_PATH, { replace: true });
  };

  /** Back button of the legal pages. */
  const goBack = () => {
    // Opened directly (new tab or typed address): there is no earlier portal
    // page to return to.
    if (location.key === "default") {
      navigate("/");
    } else {
      navigate(-1);
    }
  };

  const unreadCount = user
    ? notifications.filter((notification) => !notification.is_read).length
    : 0;

  return (
    <Routes>
      <Route path="/" element={<HomeRoute user={user} />} />
      <Route path="*" element={<HomeRoute user={user} />} />

      {/* Old resident dashboard URL: send visitors to the new address.
          The role guards on the new route still apply after redirect. */}
      <Route
        path={LEGACY_RESIDENT_HOME_PATH}
        element={<Navigate to={RESIDENT_HOME_PATH} replace />}
      />

      <Route
        path={LOGIN_PATH}
        element={
          <PublicOnly user={user}>
            <LoginPage
              onLoginSuccess={() => setUser(getSessionUser())}
              onCreateAccount={() => navigate(CREATE_ACCOUNT_PATH)}
              onForgotPassword={() => navigate(FORGOT_PASSWORD_PATH)}
            />
          </PublicOnly>
        }
      />

      <Route
        path={CREATE_ACCOUNT_PATH}
        element={
          <PublicOnly user={user}>
            <CreateAccount onBackToLogin={() => navigate(LOGIN_PATH)} />
          </PublicOnly>
        }
      />

      <Route
        path={FORGOT_PASSWORD_PATH}
        element={
          <PublicOnly user={user}>
            <ForgotPasswordPage onBackToLogin={() => navigate(LOGIN_PATH)} />
          </PublicOnly>
        }
      />

      {/* Target of the link inside the password-reset email. Reachable while
          signed out on purpose (the token itself is validated by the API). */}
      <Route
        path={RESET_PASSWORD_PATH}
        element={
          <ResetPasswordPage
            onBackToLogin={() => navigate(LOGIN_PATH)}
            onRequestNewLink={() => navigate(FORGOT_PASSWORD_PATH)}
          />
        }
      />

      {/* No guard: visitors and signed-in users can both read these. */}
      <Route path={TERMS_PATH} element={<TermsPage onBack={goBack} />} />
      <Route
        path={PRIVACY_POLICY_PATH}
        element={<PrivacyPolicyPage onBack={goBack} />}
      />
      <Route
        path={COOKIE_POLICY_PATH}
        element={<CookiePolicyPage onBack={goBack} />}
      />

      <Route
        path={RESIDENT_HOME_PATH}
        element={
          <RequireResident user={user}>
            {(authUser) => (
              <Dashboard
                user={authUser}
                requests={requests}
                notifications={notifications}
                isLoadingData={isLoadingData}
                dataError={dataError}
                onRetry={() => void loadUserData()}
                onMyRequests={() => navigate(RESIDENT_MY_REQUESTS_PATH)}
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onRequestDocument={() =>
                  navigate(RESIDENT_REQUEST_DOCUMENT_PATH)
                }
                onLogout={handleLogout}
              />
            )}
          </RequireResident>
        }
      />

      <Route
        path={RESIDENT_MY_REQUESTS_PATH}
        element={
          // The status emails link here, so admins get an explanation.
          <RequireResident
            user={user}
            adminFallback={(adminUser) => (
              <ResidentLinkNotice
                user={adminUser}
                onSwitchAccount={handleSwitchAccount}
                onStay={() => navigate(ADMIN_HOME_PATH, { replace: true })}
              />
            )}
          >
            {(authUser) => (
              <MyRequests
                user={authUser}
                unreadCount={unreadCount}
                requests={requests}
                isLoadingData={isLoadingData}
                dataError={dataError}
                onRetry={() => void loadUserData()}
                onBackToDashboard={() => navigate(RESIDENT_HOME_PATH)}
                onMyRequests={() => navigate(RESIDENT_MY_REQUESTS_PATH)}
                onRequestHistory={() => navigate(RESIDENT_REQUEST_HISTORY_PATH)}
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onRequestDocument={() =>
                  navigate(RESIDENT_REQUEST_DOCUMENT_PATH)
                }
                onLogout={handleLogout}
              />
            )}
          </RequireResident>
        }
      />

      <Route
        path={RESIDENT_REQUEST_HISTORY_PATH}
        element={
          <RequireResident user={user}>
            {(authUser) => (
              <RequestHistory
                user={authUser}
                unreadCount={unreadCount}
                requests={requests}
                isLoadingData={isLoadingData}
                dataError={dataError}
                onRetry={() => void loadUserData()}
                onBackToDashboard={() => navigate(RESIDENT_HOME_PATH)}
                onMyRequests={() => navigate(RESIDENT_MY_REQUESTS_PATH)}
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onRequestDocument={() =>
                  navigate(RESIDENT_REQUEST_DOCUMENT_PATH)
                }
                onLogout={handleLogout}
              />
            )}
          </RequireResident>
        }
      />

      <Route
        path={RESIDENT_REQUEST_DOCUMENT_PATH}
        element={
          <RequireResident user={user}>
            {(authUser) => (
              <RequestDocumentPage
                user={authUser}
                unreadCount={unreadCount}
                onBackToDashboard={() => navigate(RESIDENT_HOME_PATH)}
                onMyRequests={() => navigate(RESIDENT_MY_REQUESTS_PATH)}
                onRequestHistory={() => navigate(RESIDENT_REQUEST_HISTORY_PATH)}
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onRequestSubmitted={handleRequestCreated}
                onSessionExpired={handleSessionExpired}
                onLogout={handleLogout}
              />
            )}
          </RequireResident>
        }
      />

      <Route
        path={RESIDENT_PROFILE_PATH}
        element={
          <RequireResident user={user}>
            {(authUser) => (
              <ResidentProfilePage
                user={authUser}
                unreadCount={unreadCount}
                onBackToDashboard={() => navigate(RESIDENT_HOME_PATH)}
                onMyRequests={() => navigate(RESIDENT_MY_REQUESTS_PATH)}
                onSessionExpired={handleSessionExpired}
                onLogout={handleLogout}
              />
            )}
          </RequireResident>
        }
      />

      <Route
        path={POTHOLE_DETECTION_PATH}
        element={
          <RequireResident user={user}>
            {(authUser) => (
              <PotholeDetection
                user={authUser}
                unreadCount={unreadCount}
                onBackToDashboard={() => navigate(RESIDENT_HOME_PATH)}
                onLogout={handleLogout}
              />
            )}
          </RequireResident>
        }
      />

      <Route
        path={NOTIFICATIONS_PATH}
        element={
          <RequireAuth user={user}>
            {(authUser) =>
              isAdminPortalUser(authUser) ? (
                <AdminNotification
                  user={authUser}
                  notifications={notifications}
                  unreadNotifications={unreadCount}
                  onUserManagement={() => navigate(ADMIN_USER_MANAGEMENT_PATH)}
                  onNotificationsChanged={loadUserData}
                  onSessionExpired={handleSessionExpired}
                  onDashboard={() => navigate(ADMIN_HOME_PATH)}
                  onResidents={() => navigate(ADMIN_RESIDENTS_PATH)}
                  onDocumentRequests={() =>
                    navigate(ADMIN_DOCUMENT_REQUESTS_PATH)
                  }
                  onRequestHistory={() => navigate(ADMIN_REQUEST_HISTORY_PATH)}
                  onApprovals={() => navigate(ADMIN_APPROVALS_PATH)}
                  onDocumentManagement={() =>
                    navigate(ADMIN_DOCUMENT_MANAGEMENT_PATH)
                  }
                  onReports={() => navigate(ADMIN_REPORTS_PATH)}
                  onActivityLogs={() => navigate(ADMIN_ACTIVITY_LOGS_PATH)}
                  onLogout={handleLogout}
                />
              ) : (
                <NotificationPage
                  user={authUser}
                  notifications={notifications}
                  onNotificationsChanged={loadUserData}
                  onSessionExpired={handleSessionExpired}
                  onBackToDashboard={() => navigate(getHomePath(user))}
                  onMyRequests={() => navigate(RESIDENT_MY_REQUESTS_PATH)}
                  onRequestHistory={() =>
                    navigate(RESIDENT_REQUEST_HISTORY_PATH)
                  }
                  onRequestDocument={() =>
                    navigate(RESIDENT_REQUEST_DOCUMENT_PATH)
                  }
                  onLogout={handleLogout}
                />
              )
            }
          </RequireAuth>
        }
      />

      <Route
        path={ADMIN_HOME_PATH}
        element={
          <RequireAdminPortal user={user}>
            {(authUser) => (
              <AdminDashboard
                user={authUser}
                unreadNotifications={unreadCount}
                notifications={notifications}
                onUserManagement={() => navigate(ADMIN_USER_MANAGEMENT_PATH)}
                onReports={() => navigate(ADMIN_REPORTS_PATH)}
                onActivityLogs={() => navigate(ADMIN_ACTIVITY_LOGS_PATH)}
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onResidents={() => navigate(ADMIN_RESIDENTS_PATH)}
                onDocumentRequests={() =>
                  navigate(ADMIN_DOCUMENT_REQUESTS_PATH)
                }
                onRequestHistory={() => navigate(ADMIN_REQUEST_HISTORY_PATH)}
                onApprovals={() => navigate(ADMIN_APPROVALS_PATH)}
                onDocumentManagement={() =>
                  navigate(ADMIN_DOCUMENT_MANAGEMENT_PATH)
                }
                onOpenRequest={(requestNumber) =>
                  navigate(ADMIN_DOCUMENT_REQUESTS_PATH, {
                    state: { requestNumber },
                  })
                }
                onLogout={handleLogout}
              />
            )}
          </RequireAdminPortal>
        }
      />

      <Route
        path={ADMIN_RESIDENTS_PATH}
        element={
          <RequireAdminPortal user={user}>
            {(authUser) => (
              <AdminResidents
                user={authUser}
                unreadNotifications={unreadCount}
                onUserManagement={() => navigate(ADMIN_USER_MANAGEMENT_PATH)}
                onDashboard={() => navigate(ADMIN_HOME_PATH)}
                onReports={() => navigate(ADMIN_REPORTS_PATH)}
                onActivityLogs={() => navigate(ADMIN_ACTIVITY_LOGS_PATH)}
                onDocumentRequests={() =>
                  navigate(ADMIN_DOCUMENT_REQUESTS_PATH)
                }
                onRequestHistory={() => navigate(ADMIN_REQUEST_HISTORY_PATH)}
                onApprovals={() => navigate(ADMIN_APPROVALS_PATH)}
                onDocumentManagement={() =>
                  navigate(ADMIN_DOCUMENT_MANAGEMENT_PATH)
                }
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onLogout={handleLogout}
              />
            )}
          </RequireAdminPortal>
        }
      />

      <Route
        path={ADMIN_APPROVALS_PATH}
        element={
          <RequireAdministrator user={user}>
            {(authUser) => (
              <AdminApprovals
                user={authUser}
                unreadNotifications={unreadCount}
                onUserManagement={() => navigate(ADMIN_USER_MANAGEMENT_PATH)}
                onDashboard={() => navigate(ADMIN_HOME_PATH)}
                onResidents={() => navigate(ADMIN_RESIDENTS_PATH)}
                onReports={() => navigate(ADMIN_REPORTS_PATH)}
                onActivityLogs={() => navigate(ADMIN_ACTIVITY_LOGS_PATH)}
                onDocumentRequests={() =>
                  navigate(ADMIN_DOCUMENT_REQUESTS_PATH)
                }
                onRequestHistory={() => navigate(ADMIN_REQUEST_HISTORY_PATH)}
                onDocumentManagement={() =>
                  navigate(ADMIN_DOCUMENT_MANAGEMENT_PATH)
                }
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onLogout={handleLogout}
              />
            )}
          </RequireAdministrator>
        }
      />

      <Route
        path={ADMIN_DOCUMENT_REQUESTS_PATH}
        element={
          <RequireAdminPortal user={user}>
            {(authUser) => (
              <AdminDocumentRequests
                user={authUser}
                unreadNotifications={unreadCount}
                onUserManagement={() => navigate(ADMIN_USER_MANAGEMENT_PATH)}
                onDashboard={() => navigate(ADMIN_HOME_PATH)}
                onResidents={() => navigate(ADMIN_RESIDENTS_PATH)}
                onReports={() => navigate(ADMIN_REPORTS_PATH)}
                onActivityLogs={() => navigate(ADMIN_ACTIVITY_LOGS_PATH)}
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onRequestHistory={() => navigate(ADMIN_REQUEST_HISTORY_PATH)}
                onApprovals={() => navigate(ADMIN_APPROVALS_PATH)}
                onDocumentManagement={() =>
                  navigate(ADMIN_DOCUMENT_MANAGEMENT_PATH)
                }
                onLogout={handleLogout}
              />
            )}
          </RequireAdminPortal>
        }
      />

      <Route
        path={ADMIN_REQUEST_HISTORY_PATH}
        element={
          <RequireAdminPortal user={user}>
            {(authUser) => (
              <AdminRequestHistory
                user={authUser}
                unreadNotifications={unreadCount}
                onUserManagement={() => navigate(ADMIN_USER_MANAGEMENT_PATH)}
                onDashboard={() => navigate(ADMIN_HOME_PATH)}
                onResidents={() => navigate(ADMIN_RESIDENTS_PATH)}
                onDocumentRequests={() =>
                  navigate(ADMIN_DOCUMENT_REQUESTS_PATH)
                }
                onReports={() => navigate(ADMIN_REPORTS_PATH)}
                onActivityLogs={() => navigate(ADMIN_ACTIVITY_LOGS_PATH)}
                onApprovals={() => navigate(ADMIN_APPROVALS_PATH)}
                onDocumentManagement={() =>
                  navigate(ADMIN_DOCUMENT_MANAGEMENT_PATH)
                }
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onLogout={handleLogout}
              />
            )}
          </RequireAdminPortal>
        }
      />

      <Route
        path={ADMIN_DOCUMENT_MANAGEMENT_PATH}
        element={
          <RequireAdminPortal user={user}>
            {(authUser) => (
              <AdminDocumentManagement
                user={authUser}
                unreadNotifications={unreadCount}
                onUserManagement={() => navigate(ADMIN_USER_MANAGEMENT_PATH)}
                onDashboard={() => navigate(ADMIN_HOME_PATH)}
                onResidents={() => navigate(ADMIN_RESIDENTS_PATH)}
                onDocumentRequests={() =>
                  navigate(ADMIN_DOCUMENT_REQUESTS_PATH)
                }
                onReports={() => navigate(ADMIN_REPORTS_PATH)}
                onActivityLogs={() => navigate(ADMIN_ACTIVITY_LOGS_PATH)}
                onRequestHistory={() => navigate(ADMIN_REQUEST_HISTORY_PATH)}
                onApprovals={() => navigate(ADMIN_APPROVALS_PATH)}
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onLogout={handleLogout}
              />
            )}
          </RequireAdminPortal>
        }
      />

      <Route
        path={ADMIN_POTHOLE_MANAGEMENT_PATH}
        element={
          <RequireAdminPortal user={user}>
            {(authUser) => (
              <Suspense
                fallback={
                  <p style={{ padding: 48, textAlign: "center" }}>
                    Loading Pothole Management…
                  </p>
                }
              >
                <AdminPotholeManagement
                  user={authUser}
                  unreadNotifications={unreadCount}
                  onDashboard={() => navigate(ADMIN_HOME_PATH)}
                  onResidents={() => navigate(ADMIN_RESIDENTS_PATH)}
                  onDocumentRequests={() =>
                    navigate(ADMIN_DOCUMENT_REQUESTS_PATH)
                  }
                  onRequestHistory={() => navigate(ADMIN_REQUEST_HISTORY_PATH)}
                  onApprovals={() => navigate(ADMIN_APPROVALS_PATH)}
                  onDocumentManagement={() =>
                    navigate(ADMIN_DOCUMENT_MANAGEMENT_PATH)
                  }
                  onReports={() => navigate(ADMIN_REPORTS_PATH)}
                  onActivityLogs={() => navigate(ADMIN_ACTIVITY_LOGS_PATH)}
                  onUserManagement={() => navigate(ADMIN_USER_MANAGEMENT_PATH)}
                  onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                  onLogout={handleLogout}
                />
              </Suspense>
            )}
          </RequireAdminPortal>
        }
      />

      <Route
        path={ADMIN_ACTIVITY_LOGS_PATH}
        element={
          <RequireAdministrator user={user}>
            {(authUser) => (
              <AdminLogs
                user={authUser}
                unreadNotifications={unreadCount}
                onUserManagement={() => navigate(ADMIN_USER_MANAGEMENT_PATH)}
                onDashboard={() => navigate(ADMIN_HOME_PATH)}
                onResidents={() => navigate(ADMIN_RESIDENTS_PATH)}
                onDocumentRequests={() =>
                  navigate(ADMIN_DOCUMENT_REQUESTS_PATH)
                }
                onRequestHistory={() => navigate(ADMIN_REQUEST_HISTORY_PATH)}
                onApprovals={() => navigate(ADMIN_APPROVALS_PATH)}
                onDocumentManagement={() =>
                  navigate(ADMIN_DOCUMENT_MANAGEMENT_PATH)
                }
                onReports={() => navigate(ADMIN_REPORTS_PATH)}
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onLogout={handleLogout}
              />
            )}
          </RequireAdministrator>
        }
      />

      <Route
        path={ADMIN_USER_MANAGEMENT_PATH}
        element={
          <RequireAdministrator user={user}>
            {(authUser) => (
              <AdminUserManagement
                user={authUser}
                unreadNotifications={unreadCount}
                onDashboard={() => navigate(ADMIN_HOME_PATH)}
                onResidents={() => navigate(ADMIN_RESIDENTS_PATH)}
                onDocumentRequests={() =>
                  navigate(ADMIN_DOCUMENT_REQUESTS_PATH)
                }
                onRequestHistory={() => navigate(ADMIN_REQUEST_HISTORY_PATH)}
                onApprovals={() => navigate(ADMIN_APPROVALS_PATH)}
                onDocumentManagement={() =>
                  navigate(ADMIN_DOCUMENT_MANAGEMENT_PATH)
                }
                onReports={() => navigate(ADMIN_REPORTS_PATH)}
                onActivityLogs={() => navigate(ADMIN_ACTIVITY_LOGS_PATH)}
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onLogout={handleLogout}
              />
            )}
          </RequireAdministrator>
        }
      />

      <Route
        path={ADMIN_REPORTS_PATH}
        element={
          <RequireAdministrator user={user}>
            {(authUser) => (
              <AdminReports
                user={authUser}
                unreadNotifications={unreadCount}
                onUserManagement={() => navigate(ADMIN_USER_MANAGEMENT_PATH)}
                onDashboard={() => navigate(ADMIN_HOME_PATH)}
                onResidents={() => navigate(ADMIN_RESIDENTS_PATH)}
                onDocumentRequests={() =>
                  navigate(ADMIN_DOCUMENT_REQUESTS_PATH)
                }
                onRequestHistory={() => navigate(ADMIN_REQUEST_HISTORY_PATH)}
                onApprovals={() => navigate(ADMIN_APPROVALS_PATH)}
                onDocumentManagement={() =>
                  navigate(ADMIN_DOCUMENT_MANAGEMENT_PATH)
                }
                onActivityLogs={() => navigate(ADMIN_ACTIVITY_LOGS_PATH)}
                onNotifications={() => navigate(NOTIFICATIONS_PATH)}
                onLogout={handleLogout}
              />
            )}
          </RequireAdministrator>
        }
      />
    </Routes>
  );
}

export default AppRoutes;
