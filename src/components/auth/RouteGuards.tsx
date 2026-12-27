import type { ReactNode } from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { LoadingScreen } from "../LoadingScreen";
import config from "../../config/indexConfig";
import type { OrganizationRole, Permission } from "../../types/auth";

interface AccessDeniedProps {
  title?: string;
  message?: string;
  fallbackPath?: string;
}

export function AccessDenied({
  title = "Access Denied",
  message = "You do not have permission to access this resource.",
  fallbackPath = config.routes.organizationDecision,
}: AccessDeniedProps) {
  return (
    <div
      className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center"
      role="alert"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-gray-600">{message}</p>
      <a
        href={fallbackPath}
        className="mt-6 rounded-lg bg-[#0073EA] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#005FCC] transition-colors"
      >
        Return to Workspace
      </a>
    </div>
  );
}

interface ProtectedRouteProps {
  children: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={config.routes.login}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <>{children}</>;
}

interface OrganizationRouteProps {
  children: ReactNode;
}

export function OrganizationRoute({ children }: OrganizationRouteProps) {
  const {
    isAuthenticated,
    isLoading,
    activeOrganization,
    error,
    hasOrganizationAccess,
  } = useAuth();
  const { orgId } = useParams<{ orgId?: string }>();
  const location = useLocation();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={config.routes.login}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  if (error) {
    return (
      <AccessDenied
        title="Unable to verify organization access"
        message={error}
      />
    );
  }

  if (orgId) {
    if (!hasOrganizationAccess(orgId)) {
      return (
        <AccessDenied
          title="Organization Access Denied"
          message="You do not have an active membership in the requested organization."
        />
      );
    }
    return <>{children}</>;
  }

  if (!activeOrganization) {
    return (
      <Navigate
        to={config.routes.organizationDecision}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <>{children}</>;
}

interface RoleGuardProps {
  allowedRoles: OrganizationRole | readonly OrganizationRole[];
  children: ReactNode;
  fallback?: ReactNode;
}

export function RoleGuard({
  allowedRoles,
  children,
  fallback,
}: RoleGuardProps) {
  const { isLoading, hasRole } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!hasRole(allowedRoles)) {
    return (
      <>
        {fallback !== undefined ? (
          fallback
        ) : (
          <AccessDenied message="Your organization role does not allow access to this area." />
        )}
      </>
    );
  }

  return <>{children}</>;
}

interface PermissionGuardProps {
  permissions: readonly Permission[];
  requireAll?: boolean;
  children: ReactNode;
  fallback?: ReactNode;
}

export function PermissionGuard({
  permissions,
  requireAll = true,
  children,
  fallback,
}: PermissionGuardProps) {
  const { isLoading, canAccessFeature } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!canAccessFeature(permissions, requireAll)) {
    return (
      <>
        {fallback !== undefined ? (
          fallback
        ) : (
          <AccessDenied message="You do not have the required permissions to view this feature." />
        )}
      </>
    );
  }

  return <>{children}</>;
}
