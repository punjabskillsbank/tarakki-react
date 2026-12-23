import { Navigate, Outlet } from "react-router-dom";
import config from "../config/indexConfig";
import { getToken, resolveEffectivePlatformRole } from "../utils/authStorage";

export function ProtectedRoute() {
  if (!getToken()) {
    return <Navigate to={config.routes.login} replace />;
  }
  return <Outlet />;
}

export function AdminRoute() {
  if (!getToken()) {
    return <Navigate to={config.routes.login} replace />;
  }
  if (resolveEffectivePlatformRole() !== config.platformRoles.ADMIN) {
    return <Navigate to={config.routes.organizationDecision} replace />;
  }
  return <Outlet />;
}
