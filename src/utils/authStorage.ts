import config from "../config/indexConfig";
import type { PlatformRole } from "../config/commonConfig";

const TOKEN_KEY = "token";
const MEMBER_ID_KEY = "memberId";
const FIRST_NAME_KEY = "firstName";
const LAST_NAME_KEY = "lastName";
const ACTIVE_ORG_ID_KEY = "activeOrganizationId";
const PLATFORM_ROLE_KEY = "platformRole";

type MemberIdentity = {
  memberId: string;
  firstName: string;
  lastName: string;
};

const isBrowser = () => typeof window !== "undefined";

export const getToken = (): string => {
  if (!isBrowser()) return "";
  return localStorage.getItem(TOKEN_KEY) ?? "";
};

export const setToken = (token: string): void => {
  if (!isBrowser()) return;
  localStorage.setItem(TOKEN_KEY, token);
};

export const getStoredMemberId = (): string => {
  if (!isBrowser()) return "";
  return localStorage.getItem(MEMBER_ID_KEY) ?? "";
};

export const setMemberIdentity = ({ memberId, firstName, lastName }: MemberIdentity): void => {
  if (!isBrowser()) return;
  localStorage.setItem(MEMBER_ID_KEY, memberId);
  localStorage.setItem(FIRST_NAME_KEY, firstName);
  localStorage.setItem(LAST_NAME_KEY, lastName);
};

/**
 * Stores only the user's selected organization ID preference.
 * Organization roles and permissions are NEVER stored in browser storage.
 */
export const getActiveOrganizationId = (): string => {
  if (!isBrowser()) return "";
  return localStorage.getItem(ACTIVE_ORG_ID_KEY) ?? "";
};

export const setActiveOrganizationId = (organizationId: string): void => {
  if (!isBrowser()) return;
  localStorage.setItem(ACTIVE_ORG_ID_KEY, organizationId);
};

export const clearActiveOrganizationId = (): void => {
  if (!isBrowser()) return;
  localStorage.removeItem(ACTIVE_ORG_ID_KEY);
};

export const clearAuth = (): void => {
  if (!isBrowser()) return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(MEMBER_ID_KEY);
  localStorage.removeItem(FIRST_NAME_KEY);
  localStorage.removeItem(LAST_NAME_KEY);
  localStorage.removeItem(ACTIVE_ORG_ID_KEY);
  localStorage.removeItem(PLATFORM_ROLE_KEY);
};

export const normalizePlatformRole = (
  role?: string | null
): PlatformRole | null => {
  if (role === config.platformRoles.ADMIN) {
    return config.platformRoles.ADMIN;
  }
  if (role === config.platformRoles.MEMBER) {
    return config.platformRoles.MEMBER;
  }
  return null;
};

export const getStoredPlatformRole = (): string => {
  if (!isBrowser()) return "";
  return localStorage.getItem(PLATFORM_ROLE_KEY) ?? "";
};

export const setPlatformRole = (role: string): void => {
  if (!isBrowser()) return;
  localStorage.setItem(PLATFORM_ROLE_KEY, role);
};

export const decodeJwtPlatformRole = (token: string): PlatformRole | null => {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3 || !parts[1]) return null;

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const binary = atob(padded);
    const utf8Json = decodeURIComponent(
      Array.from(binary, (char) =>
        `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`
      ).join("")
    );
    const payload = JSON.parse(utf8Json) as { role?: unknown };
    return typeof payload.role === "string"
      ? normalizePlatformRole(payload.role)
      : null;
  } catch {
    return null;
  }
};

export const resolveEffectivePlatformRole = (): PlatformRole | null =>
  normalizePlatformRole(getStoredPlatformRole()) ??
  decodeJwtPlatformRole(getToken());

export const resolveHomeRouteForRole = (role?: string | null): string => {
  const normalized = normalizePlatformRole(role);
  if (normalized) {
    return config.roleHomeRoutes[normalized];
  }
  return config.routes.organizationDecision;
};
