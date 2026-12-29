import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import "@testing-library/jest-dom";
import { AdminRoute, ProtectedRoute } from "./RouteGuards";
import config from "../config/indexConfig";
import { setPlatformRole, setToken } from "../utils/authStorage";

const createTestJwt = (payload: Record<string, unknown>): string => {
  const encode = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.sig`;
};

const renderGuardRouter = (initialPath: string) =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path={config.routes.login} element={<div>Login Page</div>} />
        <Route element={<AdminRoute />}>
          <Route path={config.routes.adminDashboard} element={<div>Admin Dashboard</div>} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route
            path={config.routes.organizationDecision}
            element={<div>Organization Decision</div>}
          />
        </Route>
      </Routes>
    </MemoryRouter>
  );

describe("RouteGuards", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("ProtectedRoute", () => {
    it("redirects unauthenticated users to /login", () => {
      renderGuardRouter(config.routes.organizationDecision);
      expect(screen.getByText("Login Page")).toBeInTheDocument();
    });

    it("allows authenticated PLATFORM_MEMBER users", () => {
      setToken(createTestJwt({ role: config.platformRoles.MEMBER }));
      setPlatformRole(config.platformRoles.MEMBER);

      renderGuardRouter(config.routes.organizationDecision);
      expect(screen.getByText("Organization Decision")).toBeInTheDocument();
    });

    it("allows authenticated PLATFORM_ADMIN users to access normal routes if needed", () => {
      setToken(createTestJwt({ role: config.platformRoles.ADMIN }));
      setPlatformRole(config.platformRoles.ADMIN);

      renderGuardRouter(config.routes.organizationDecision);
      expect(screen.getByText("Organization Decision")).toBeInTheDocument();
    });
  });

  describe("AdminRoute", () => {
    it("redirects unauthenticated users to /login", () => {
      renderGuardRouter(config.routes.adminDashboard);
      expect(screen.getByText("Login Page")).toBeInTheDocument();
    });

    it("redirects PLATFORM_MEMBER users to /organization-decision", () => {
      setToken(createTestJwt({ role: config.platformRoles.MEMBER }));
      setPlatformRole(config.platformRoles.MEMBER);

      renderGuardRouter(config.routes.adminDashboard);
      expect(screen.getByText("Organization Decision")).toBeInTheDocument();
    });

    it("allows PLATFORM_ADMIN users based on stored platformRole", () => {
      setToken(createTestJwt({ role: config.platformRoles.ADMIN }));
      setPlatformRole(config.platformRoles.ADMIN);

      renderGuardRouter(config.routes.adminDashboard);
      expect(screen.getByText("Admin Dashboard")).toBeInTheDocument();
    });

    it("allows PLATFORM_ADMIN users using JWT role claim fallback when platformRole is not stored", () => {
      setToken(createTestJwt({ role: config.platformRoles.ADMIN }));

      renderGuardRouter(config.routes.adminDashboard);
      expect(screen.getByText("Admin Dashboard")).toBeInTheDocument();
    });
  });
});
