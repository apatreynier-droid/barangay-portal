import type { AuthUser } from "@/shared/api";

export const LOGIN_PATH = "/login";
export const CREATE_ACCOUNT_PATH = "/create-account";
export const FORGOT_PASSWORD_PATH = "/forgot-password";
/** Target of the link inside the password-reset email. */
export const RESET_PASSWORD_PATH = "/reset-password";
/** Legal pages: public, readable whether or not someone is signed in. */
export const TERMS_PATH = "/terms";
export const PRIVACY_POLICY_PATH = "/privacy-policy";
export const COOKIE_POLICY_PATH = "/cookie-policy";

export const RESIDENT_HOME_PATH = "/resident/dashboard";
/** Old dashboard URL kept as a redirect target for bookmarks/links. */
export const LEGACY_RESIDENT_HOME_PATH = "/dashboardResident";
export const RESIDENT_MY_REQUESTS_PATH = "/myRequests";
export const RESIDENT_REQUEST_HISTORY_PATH = "/requestHistory";
export const RESIDENT_REQUEST_DOCUMENT_PATH = "/requestDocument";
export const NOTIFICATIONS_PATH = "/notifications";
export const POTHOLE_DETECTION_PATH = "/pothole-detection";
export const RESIDENT_PROFILE_PATH = "/resident/profile";

export const ADMIN_HOME_PATH = "/AdminDashboard";
export const ADMIN_RESIDENTS_PATH = "/AdminResidents";
export const ADMIN_DOCUMENT_REQUESTS_PATH = "/AdminDocumentRequests";
export const ADMIN_REQUEST_HISTORY_PATH = "/AdminRequestHistory";
export const ADMIN_DOCUMENT_MANAGEMENT_PATH = "/AdminDocumentManagement";
export const ADMIN_APPROVALS_PATH = "/AdminApprovals";
export const ADMIN_POTHOLE_MANAGEMENT_PATH = "/AdminPotholeManagement";
export const ADMIN_REPORTS_PATH = "/AdminReports";
export const ADMIN_ACTIVITY_LOGS_PATH = "/AdminLogs";
export const ADMIN_USER_MANAGEMENT_PATH = "/AdminUserManagement";

/**
 * Roles that may sign in to the Admin Portal (Staff and Administrators).
 * Matches ADMIN_PORTAL_ROLES in the backend (app/core/dependencies.py).
 */
const ADMIN_PORTAL_ROLES = ["staff", "admin", "super_admin"];

/**
 * Roles with full administrator privileges (User Management, Reports, Activity
 * Logs, resident editing). Matches ADMINISTRATOR_ROLES in the backend
 * (app/core/dependencies.py); a `staff` account is never part of this list.
 */
const ADMINISTRATOR_ROLES = ["admin", "super_admin"];

/** True for every Admin Portal account: Staff, Administrator, Super Admin. */
export const isAdminPortalUser = (user: AuthUser | null): boolean =>
  user !== null && ADMIN_PORTAL_ROLES.includes(user.role);

/** True for administrators only (administrator-only pages and actions). */
export const isAdministrator = (user: AuthUser | null): boolean =>
  user !== null && ADMINISTRATOR_ROLES.includes(user.role);

/** The authorized landing path for the given user (login when logged out). */
export const getHomePath = (user: AuthUser | null): string => {
  if (!user) {
    return LOGIN_PATH;
  }

  // Staff accounts are operational Admin Portal users: they must never be
  // sent to the Resident Portal.
  return isAdminPortalUser(user) ? ADMIN_HOME_PATH : RESIDENT_HOME_PATH;
};
