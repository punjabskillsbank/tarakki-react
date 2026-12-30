import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import AuthService from "../services/AuthService";
import OrganizationService from "../services/OrganizationServices";
import {
  clearAuth,
  getActiveOrganizationId,
  getToken,
  setToken,
} from "../utils/authStorage";
import { loginResponseFactory, MOCK_TOKEN } from "../test-utils/factories";

jest.mock("../services/AuthService", () => ({
  __esModule: true,
  default: {
    login: jest.fn(),
    getCurrentUser: jest.fn(),
  },
}));

jest.mock("../services/OrganizationServices", () => ({
  __esModule: true,
  default: {
    getMyOrganizations: jest.fn(),
  },
}));

const mockGetCurrentUser = AuthService.getCurrentUser as jest.Mock;
const mockGetMyOrganizations = OrganizationService.getMyOrganizations as jest.Mock;

function TestConsumer() {
  const {
    user,
    organizations,
    activeOrganization,
    organizationRole,
    isAuthenticated,
    isLoading,
    error,
    hasPermission,
    switchOrganization,
    establishSession,
    logout,
    refreshUserContext,
  } = useAuth();

  return (
    <div>
      <div data-testid="loading">{String(isLoading)}</div>
      <div data-testid="authenticated">{String(isAuthenticated)}</div>
      <div data-testid="user">{user?.email ?? "none"}</div>
      <div data-testid="org-count">{organizations.length}</div>
      <div data-testid="active-org">
        {activeOrganization?.organizationId ?? "none"}
      </div>
      <div data-testid="role">{organizationRole ?? "none"}</div>
      <div data-testid="can-invite">
        {String(hasPermission("CAN_INVITE_ORGANIZATION_MEMBER"))}
      </div>
      <div data-testid="error">{error ?? "none"}</div>
      <button
        type="button"
        onClick={() => void establishSession(loginResponseFactory())}
      >
        Establish Session
      </button>
      <button type="button" onClick={() => void switchOrganization("2")}>
        Switch to Org 2
      </button>
      <button type="button" onClick={() => void switchOrganization("3")}>
        Switch to Pending Org
      </button>
      <button type="button" onClick={() => void switchOrganization("999")}>
        Switch to Invalid Org
      </button>
      <button type="button" onClick={() => void refreshUserContext()}>
        Refresh
      </button>
      <button
        type="button"
        onClick={async () => {
          await refreshUserContext();
          await switchOrganization("2");
        }}
      >
        Refresh and Switch to Org 2
      </button>
      <button type="button" onClick={logout}>
        Logout
      </button>
    </div>
  );
}

describe("AuthContext", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearAuth();
    localStorage.clear();
  });

  it("initializes as unauthenticated when no token exists", async () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    expect(screen.getByTestId("role")).toHaveTextContent("none");
    expect(mockGetCurrentUser).not.toHaveBeenCalled();
    expect(mockGetMyOrganizations).not.toHaveBeenCalled();
  });

  it("auto-selects a single active organization from GET /api/organizations/me", async () => {
    setToken(MOCK_TOKEN);
    const loginResp = loginResponseFactory();
    mockGetCurrentUser.mockResolvedValueOnce(loginResp.member);
    mockGetMyOrganizations.mockResolvedValueOnce([
      {
        orgId: 1,
        orgName: "Acme",
        orgMemberId: 10,
        orgMemberRole: "ORG_ADMIN",
        memberAccountStatus: "ACCEPTED",
      },
    ]);

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("authenticated")).toHaveTextContent("true");
    expect(screen.getByTestId("active-org")).toHaveTextContent("1");
    expect(screen.getByTestId("role")).toHaveTextContent("ORG_ADMIN");
    expect(screen.getByTestId("can-invite")).toHaveTextContent("true");
    expect(localStorage.getItem("role")).toBeNull();
  });

  it("reuses login member profile and calls only getMyOrganizations on establishSession", async () => {
    const user = userEvent.setup();
    mockGetMyOrganizations.mockResolvedValueOnce([
      {
        orgId: 5,
        orgName: "Owner Corp",
        orgMemberId: 20,
        orgMemberRole: "ORG_OWNER",
        memberAccountStatus: "ACCEPTED",
      },
    ]);

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await user.click(screen.getByRole("button", { name: "Establish Session" }));

    await waitFor(() => {
      expect(screen.getByTestId("active-org")).toHaveTextContent("5");
    });
    expect(mockGetCurrentUser).not.toHaveBeenCalled();
    expect(mockGetMyOrganizations).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("role")).toHaveTextContent("ORG_OWNER");
    expect(screen.getByTestId("can-invite")).toHaveTextContent("true");
  });

  it("handles multiple organizations with different roles and switches cleanly", async () => {
    const user = userEvent.setup();
    setToken(MOCK_TOKEN);
    const loginResp = loginResponseFactory();
    mockGetCurrentUser.mockResolvedValueOnce(loginResp.member);
    mockGetMyOrganizations.mockResolvedValueOnce([
      {
        orgId: 1,
        orgName: "Admin Org",
        orgMemberId: 10,
        orgMemberRole: "ORG_ADMIN",
        memberAccountStatus: "ACCEPTED",
      },
      {
        orgId: 2,
        orgName: "Member Org",
        orgMemberId: 11,
        orgMemberRole: "ORG_MEMBER",
        memberAccountStatus: "ACCEPTED",
      },
      {
        orgId: 3,
        orgName: "Pending Org",
        orgMemberId: 12,
        orgMemberRole: "ORG_ADMIN",
        memberAccountStatus: "PENDING",
      },
    ]);

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });

    expect(screen.getByTestId("active-org")).toHaveTextContent("none");
    expect(screen.getByTestId("role")).toHaveTextContent("none");
    expect(screen.getByTestId("can-invite")).toHaveTextContent("false");

    await user.click(screen.getByRole("button", { name: "Switch to Org 2" }));
    expect(screen.getByTestId("active-org")).toHaveTextContent("2");
    expect(screen.getByTestId("role")).toHaveTextContent("ORG_MEMBER");
    expect(screen.getByTestId("can-invite")).toHaveTextContent("false");
    expect(getActiveOrganizationId()).toBe("2");

    await user.click(
      screen.getByRole("button", { name: "Switch to Pending Org" })
    );
    expect(screen.getByTestId("active-org")).toHaveTextContent("2");

    await user.click(
      screen.getByRole("button", { name: "Switch to Invalid Org" })
    );
    expect(screen.getByTestId("active-org")).toHaveTextContent("2");
  });

  it("handles failed membership fetch without assigning a default role", async () => {
    setToken(MOCK_TOKEN);
    const loginResp = loginResponseFactory();
    mockGetCurrentUser.mockResolvedValueOnce(loginResp.member);
    mockGetMyOrganizations.mockRejectedValueOnce(
      new Error("Service unavailable")
    );

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("role")).toHaveTextContent("none");
    expect(screen.getByTestId("can-invite")).toHaveTextContent("false");
    expect(screen.getByTestId("error")).toHaveTextContent("Service unavailable");
  });

  it("clears auth state on 401 response from getMyOrganizations", async () => {
    setToken(MOCK_TOKEN);
    const loginResp = loginResponseFactory();
    mockGetCurrentUser.mockResolvedValueOnce(loginResp.member);
    mockGetMyOrganizations.mockRejectedValueOnce({
      message: "Unauthorized",
      response: { status: 401 },
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(getToken()).toBe("");
    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
  });

  it("clears context on logout", async () => {
    const user = userEvent.setup();
    setToken(MOCK_TOKEN);
    const loginResp = loginResponseFactory();
    mockGetCurrentUser.mockResolvedValueOnce(loginResp.member);
    mockGetMyOrganizations.mockResolvedValueOnce([
      {
        orgId: 1,
        orgName: "Acme",
        orgMemberId: 10,
        orgMemberRole: "ORG_ADMIN",
        memberAccountStatus: "ACCEPTED",
      },
    ]);

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("authenticated")).toHaveTextContent("true");
    });

    await user.click(screen.getByRole("button", { name: "Logout" }));

    expect(getToken()).toBe("");
    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    expect(screen.getByTestId("active-org")).toHaveTextContent("none");
    expect(screen.getByTestId("role")).toHaveTextContent("none");
  });

  it("switches to a newly fetched organization immediately after refreshUserContext", async () => {
    const user = userEvent.setup();
    setToken(MOCK_TOKEN);
    const loginResp = loginResponseFactory();

    mockGetCurrentUser.mockResolvedValueOnce(loginResp.member);
    mockGetMyOrganizations.mockResolvedValueOnce([]);

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("active-org")).toHaveTextContent("none");

    mockGetCurrentUser.mockResolvedValueOnce(loginResp.member);
    mockGetMyOrganizations.mockResolvedValueOnce([
      {
        orgId: 1,
        orgName: "Org 1",
        orgMemberId: 10,
        orgMemberRole: "ORG_ADMIN",
        memberAccountStatus: "ACCEPTED",
      },
      {
        orgId: 2,
        orgName: "Org 2",
        orgMemberId: 11,
        orgMemberRole: "ORG_OWNER",
        memberAccountStatus: "ACCEPTED",
      },
    ]);

    await user.click(
      screen.getByRole("button", { name: "Refresh and Switch to Org 2" })
    );

    await waitFor(() => {
      expect(screen.getByTestId("active-org")).toHaveTextContent("2");
    });
    expect(screen.getByTestId("role")).toHaveTextContent("ORG_OWNER");
  });
});
