import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import {
  ADMIN_HOME_PATH,
  getHomePath,
  isAdminPortalUser,
  isAdministrator,
  LOGIN_PATH,
  RESIDENT_HOME_PATH,
  RESIDENT_MY_REQUESTS_PATH,
} from "@/shared/lib/routePaths";
import type { AuthUser } from "@/shared/api";

type GuardProps = {
  user: AuthUser | null;
  children: (authUser: AuthUser) => ReactNode;
};

/**
 * Allows access to any authenticated user, regardless of role.
 * Logged-out visitors are redirected to the Login page.
 */
export function RequireAuth({ user, children }: GuardProps) {
  if (!user) {
    return <Navigate to={LOGIN_PATH} replace />;
  }

  return <>{children(user)}</>;
}

/**
 * Allows access to the Admin Portal pages shared by Staff and Administrators
 * (dashboard, residents, document requests, request history...).
 * Logged-out visitors go to Login; residents are sent back to their own
 * dashboard instead of the requested Admin page.
 */
export function RequireAdminPortal({ user, children }: GuardProps) {
  if (!user) {
    return <Navigate to={LOGIN_PATH} replace />;
  }

  if (!isAdminPortalUser(user)) {
    return <Navigate to={RESIDENT_HOME_PATH} replace />;
  }

  return <>{children(user)}</>;
}

/**
 * Allows access to administrator-only pages (User Management, Reports,
 * Activity Logs). A Staff account is redirected to the Admin Dashboard, never
 * to the Resident Portal.
 */
export function RequireAdministrator({ user, children }: GuardProps) {
  if (!user) {
    return <Navigate to={LOGIN_PATH} replace />;
  }

  if (!isAdministrator(user)) {
    return (
      <Navigate
        to={isAdminPortalUser(user) ? ADMIN_HOME_PATH : RESIDENT_HOME_PATH}
        replace
      />
    );
  }

  return <>{children(user)}</>;
}

/**
 * Allows access to residents only.
 * Logged-out visitors go to Login (which remembers the requested page, see
 * PublicOnly); Staff and Administrators are sent to the Admin Portal instead of
 * the requested Resident page, unless `adminFallback` says what to show them.
 */
export function RequireResident({
  user,
  children,
  adminFallback,
}: GuardProps & { adminFallback?: (adminUser: AuthUser) => ReactNode }) {
  const { pathname } = useLocation();

  if (!user) {
    return <Navigate to={LOGIN_PATH} replace state={{ from: pathname }} />;
  }

  if (isAdminPortalUser(user)) {
    return adminFallback ? (
      <>{adminFallback(user)}</>
    ) : (
      <Navigate to={ADMIN_HOME_PATH} replace />
    );
  }

  return <>{children(user)}</>;
}

/**
 * Public pages (Login, Create Account, Forgot Password).
 * Authenticated users are redirected to their role's home dashboard. A
 * resident who followed the My Requests link in an email goes there after
 * signing in.
 */
export function PublicOnly({
  user,
  children,
}: {
  user: AuthUser | null;
  children: ReactNode;
}) {
  const from = (useLocation().state as { from?: string } | null)?.from;

  if (user) {
    // Only this known page is honoured, and only for residents.
    const followsEmailLink =
      from === RESIDENT_MY_REQUESTS_PATH && !isAdminPortalUser(user);

    return (
      <Navigate
        to={followsEmailLink ? from : getHomePath(user)}
        replace
      />
    );
  }

  return <>{children}</>;
}

/**
 * Root ("/") and any unknown URL: always Login when logged out,
 * otherwise the role's home dashboard.
 */
export function HomeRoute({ user }: { user: AuthUser | null }) {
  return <Navigate to={getHomePath(user)} replace />;
}
