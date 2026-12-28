import {
  getToken,
  setToken,
  getStoredMemberId,
  setMemberIdentity,
  getActiveOrganizationId,
  setActiveOrganizationId,
  clearActiveOrganizationId,
  getStoredPlatformRole,
  setPlatformRole,
  decodeJwtPlatformRole,
  resolveEffectivePlatformRole,
  resolveHomeRouteForRole,
  clearAuth,
} from "./authStorage";
import config from "../config/indexConfig";
import { MOCK_TOKEN, MOCK_MEMBER_ID, MOCK_FIRST_NAME, MOCK_LAST_NAME } from "../test-utils/factories";

const createTestJwt = (payload: Record<string, unknown>): string => {
  const encodeBase64Url = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${encodeBase64Url({ alg: "HS256", typ: "JWT" })}.${encodeBase64Url(payload)}.signature`;
};

describe("authStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns an empty string when no token is stored", () => {
    expect(getToken()).toBe("");
  });

  it("round-trips the token through localStorage", () => {
    setToken(MOCK_TOKEN);
    expect(getToken()).toBe(MOCK_TOKEN);
  });

  it("returns an empty string when no member id is stored", () => {
    expect(getStoredMemberId()).toBe("");
  });

  it("round-trips the member identity through localStorage", () => {
    setMemberIdentity({ memberId: MOCK_MEMBER_ID, firstName: MOCK_FIRST_NAME, lastName: MOCK_LAST_NAME });

    expect(getStoredMemberId()).toBe(MOCK_MEMBER_ID);
    expect(localStorage.getItem("firstName")).toBe(MOCK_FIRST_NAME);
    expect(localStorage.getItem("lastName")).toBe(MOCK_LAST_NAME);
  });

  it("round-trips and clears activeOrganizationId", () => {
    expect(getActiveOrganizationId()).toBe("");
    setActiveOrganizationId("org-123");
    expect(getActiveOrganizationId()).toBe("org-123");
    clearActiveOrganizationId();
    expect(getActiveOrganizationId()).toBe("");
  });

  it("clears the token, member identity, activeOrganizationId, and platform role", () => {
    setToken(MOCK_TOKEN);
    setMemberIdentity({ memberId: MOCK_MEMBER_ID, firstName: MOCK_FIRST_NAME, lastName: MOCK_LAST_NAME });
    setActiveOrganizationId("org-123");
    setPlatformRole(config.platformRoles.ADMIN);

    clearAuth();

    expect(getToken()).toBe("");
    expect(getStoredMemberId()).toBe("");
    expect(getActiveOrganizationId()).toBe("");
    expect(getStoredPlatformRole()).toBe("");
    expect(localStorage.getItem("firstName")).toBeNull();
    expect(localStorage.getItem("lastName")).toBeNull();
  });

  it("returns an empty string when no platform role is stored and round-trips setPlatformRole", () => {
    expect(getStoredPlatformRole()).toBe("");
    setPlatformRole(config.platformRoles.ADMIN);
    expect(getStoredPlatformRole()).toBe(config.platformRoles.ADMIN);
  });

  it("decodes valid platform roles from JWT payloads and ignores malformed tokens", () => {
    expect(decodeJwtPlatformRole(createTestJwt({ role: config.platformRoles.ADMIN }))).toBe(
      config.platformRoles.ADMIN
    );
    expect(decodeJwtPlatformRole(createTestJwt({ role: config.platformRoles.MEMBER }))).toBe(
      config.platformRoles.MEMBER
    );
    expect(decodeJwtPlatformRole(createTestJwt({ role: "UNKNOWN_ROLE" }))).toBeNull();
    expect(decodeJwtPlatformRole("not-a-jwt")).toBeNull();
    expect(decodeJwtPlatformRole("")).toBeNull();
  });

  it("resolves effective platform role from storage first, then JWT claim fallback", () => {
    setToken(createTestJwt({ role: config.platformRoles.ADMIN }));
    expect(resolveEffectivePlatformRole()).toBe(config.platformRoles.ADMIN);

    setPlatformRole(config.platformRoles.MEMBER);
    expect(resolveEffectivePlatformRole()).toBe(config.platformRoles.MEMBER);
  });

  it("maps platform roles to their configured home routes", () => {
    expect(resolveHomeRouteForRole(config.platformRoles.ADMIN)).toBe(config.routes.adminDashboard);
    expect(resolveHomeRouteForRole(config.platformRoles.MEMBER)).toBe(
      config.routes.organizationDecision
    );
    expect(resolveHomeRouteForRole(null)).toBe(config.routes.organizationDecision);
  });
});
