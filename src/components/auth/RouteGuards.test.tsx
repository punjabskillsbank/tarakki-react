import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import "@testing-library/jest-dom";
import { AuthProvider } from "../../context/AuthContext";
import {
  OrganizationRoute,
  PermissionGuard,
  ProtectedRoute,
  RoleGuard,
} from "./RouteGuards";
import AuthService from "../../services/AuthService";
import OrganizationService from "../../services/OrganizationServices";
import { clearAuth, setToken } from "../../utils/authStorage";
import { loginResponseFactory, MOCK_TOKEN } from "../../test-utils/factories";

jest.mock("../../services/AuthService", () => ({
  __esModule: true,
  default: {
    login: jest.fn(),
    getCurrentUser: jest.fn(),
  },
}));

jest.mock("../../services/OrganizationServices", () => ({
  __esModule: true,
  default: {
    getMyOrganizations: jest.fn(),
  },
}));

const mockGetCurrentUser = AuthService.getCurrentUser as jest.Mock;
const mockGetMyOrganizations = OrganizationService.getMyOrganizations as jest.Mock;

describe("RouteGuards", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearAuth();
    localStorage.clear();
  });

  it("redirects unauthenticated users from ProtectedRoute to /login", async () => {
    render(
      <MemoryRouter initialEntries={["/protected"]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route
              path="/protected"
              element={
                <ProtectedRoute>
                  <div>Secret Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Login Page")).toBeInTheDocument();
  });

  it("blocks direct URL access to an organization the user does not belong to", async () => {
    setToken(MOCK_TOKEN);
    const loginResp = loginResponseFactory();
    mockGetCurrentUser.mockResolvedValueOnce(loginResp.member);
    mockGetMyOrganizations.mockResolvedValueOnce([
      {
        orgId: 1,
        orgName: "Org 1",
        orgMemberId: 10,
        orgMemberRole: "ORG_ADMIN",
        memberAccountStatus: "ACCEPTED",
      },
    ]);

    render(
      <MemoryRouter initialEntries={["/organization-members/999"]}>
        <AuthProvider>
          <Routes>
            <Route
              path="/organization-members/:orgId"
              element={
                <OrganizationRoute>
                  <div>Org Members Content</div>
                </OrganizationRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(
      await screen.findByText("Organization Access Denied")
    ).toBeInTheDocument();
  });

  it("denies RoleGuard and PermissionGuard access for ORG_MEMBER", async () => {
    setToken(MOCK_TOKEN);
    const loginResp = loginResponseFactory();
    mockGetCurrentUser.mockResolvedValueOnce(loginResp.member);
    mockGetMyOrganizations.mockResolvedValueOnce([
      {
        orgId: 1,
        orgName: "Org 1",
        orgMemberId: 10,
        orgMemberRole: "ORG_MEMBER",
        memberAccountStatus: "ACCEPTED",
      },
    ]);

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <AuthProvider>
          <Routes>
            <Route
              path="/admin"
              element={
                <RoleGuard allowedRoles={["ORG_ADMIN"]}>
                  <div>Admin Only</div>
                </RoleGuard>
              }
            />
            <Route
              path="/perm"
              element={
                <PermissionGuard permissions={["CAN_INVITE_ORGANIZATION_MEMBER"]}>
                  <div>Invite Only</div>
                </PermissionGuard>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Access Denied")).toBeInTheDocument();
    });
    expect(screen.queryByText("Admin Only")).not.toBeInTheDocument();
  });
});
