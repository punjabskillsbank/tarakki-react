import type {
  MembershipStatus,
  OrganizationRole,
  Permission,
  RawOrganizationMembership,
  UserOrganization,
} from "../types/auth";
import config from "./indexConfig";

export const ORGANIZATION_ROLES: readonly OrganizationRole[] = [
  "PLATFORM_ADMIN",
  "ORG_OWNER",
  "ORG_ADMIN",
  "ORG_MEMBER",
] as const;

export const ROLE_LABELS: Record<OrganizationRole, string> = {
  PLATFORM_ADMIN: "Platform Admin",
  ORG_OWNER: "Owner",
  ORG_ADMIN: "Admin",
  ORG_MEMBER: "Member",
};

/**
 * Exact role-to-permission mapping verified against Liquibase seed data in:
 * `tarakki-db-migrations/db/changelog/auth/TK_166_ROLE_PERMISSIONS_TABLE.xml`
 *
 * NOTE:
 * - `ORG_MANAGER` does not exist in the backend database or enums.
 * - `CAN_OVERVIEW_ORGANIZATION_ADMIN` is granted ONLY to `PLATFORM_ADMIN`.
 * - `CAN_CREATE_ORGANIZATION`, `CAN_UPDATE_ORGANIZATION`, and
 *   `CAN_DELETE_ORGANIZATION` are granted to `ORG_OWNER` but NOT `ORG_ADMIN`.
 */
export const ROLE_PERMISSIONS: Record<OrganizationRole, readonly Permission[]> = {
  PLATFORM_ADMIN: [
    "CAN_READ_ANY_MEMBER_PROFILE",
    "CAN_LIST_ANY_MEMBER",
    "CAN_READ_ORGANIZATION",
    "CAN_DELETE_ORGANIZATION",
    "CAN_LIST_ORGANIZATION_MEMBER",
    "CAN_READ_ORGANIZATION_MEMBER",
    "CAN_REMOVE_ORGANIZATION_MEMBER",
    "CAN_OVERVIEW_ORGANIZATION_ADMIN",
    "CAN_READ_BOARD",
    "CAN_LIST_BOARD",
    "CAN_DELETE_BOARD",
    "CAN_LIST_BOARD_MEMBER",
    "CAN_READ_BOARD_MEMBER",
    "CAN_REMOVE_BOARD_MEMBER",
    "CAN_READ_GROUP",
    "CAN_DELETE_GROUP",
    "CAN_READ_TASK",
    "CAN_DELETE_TASK",
  ],
  ORG_OWNER: [
    "CAN_CREATE_ORGANIZATION",
    "CAN_READ_ORGANIZATION",
    "CAN_UPDATE_ORGANIZATION",
    "CAN_DELETE_ORGANIZATION",
    "CAN_LIST_ORGANIZATION_MEMBER",
    "CAN_READ_ORGANIZATION_MEMBER",
    "CAN_INVITE_ORGANIZATION_MEMBER",
    "CAN_UPDATE_ORGANIZATION_MEMBER",
    "CAN_REMOVE_ORGANIZATION_MEMBER",
    "CAN_ASSIGN_ORGANIZATION_ROLE",
    "CAN_CREATE_BOARD",
    "CAN_READ_BOARD",
    "CAN_LIST_BOARD",
    "CAN_UPDATE_BOARD",
    "CAN_DELETE_BOARD",
    "CAN_LIST_BOARD_MEMBER",
    "CAN_READ_BOARD_MEMBER",
    "CAN_ADD_BOARD_MEMBER",
    "CAN_UPDATE_BOARD_MEMBER",
    "CAN_REMOVE_BOARD_MEMBER",
    "CAN_ASSIGN_BOARD_ROLE",
    "CAN_CREATE_GROUP",
    "CAN_READ_GROUP",
    "CAN_UPDATE_GROUP",
    "CAN_DELETE_GROUP",
    "CAN_CREATE_TASK",
    "CAN_READ_TASK",
    "CAN_UPDATE_TASK",
    "CAN_DELETE_TASK",
    "CAN_ASSIGN_TASK",
  ],
  ORG_ADMIN: [
    "CAN_READ_ORGANIZATION",
    "CAN_LIST_ORGANIZATION_MEMBER",
    "CAN_READ_ORGANIZATION_MEMBER",
    "CAN_INVITE_ORGANIZATION_MEMBER",
    "CAN_UPDATE_ORGANIZATION_MEMBER",
    "CAN_REMOVE_ORGANIZATION_MEMBER",
    "CAN_ASSIGN_ORGANIZATION_ROLE",
    "CAN_CREATE_BOARD",
    "CAN_READ_BOARD",
    "CAN_LIST_BOARD",
    "CAN_UPDATE_BOARD",
    "CAN_DELETE_BOARD",
    "CAN_LIST_BOARD_MEMBER",
    "CAN_READ_BOARD_MEMBER",
    "CAN_ADD_BOARD_MEMBER",
    "CAN_UPDATE_BOARD_MEMBER",
    "CAN_REMOVE_BOARD_MEMBER",
    "CAN_ASSIGN_BOARD_ROLE",
    "CAN_CREATE_GROUP",
    "CAN_READ_GROUP",
    "CAN_UPDATE_GROUP",
    "CAN_DELETE_GROUP",
    "CAN_CREATE_TASK",
    "CAN_READ_TASK",
    "CAN_UPDATE_TASK",
    "CAN_DELETE_TASK",
    "CAN_ASSIGN_TASK",
  ],
  ORG_MEMBER: [
    "CAN_READ_ORGANIZATION",
    "CAN_LIST_ORGANIZATION_MEMBER",
    "CAN_READ_ORGANIZATION_MEMBER",
    "CAN_READ_BOARD",
    "CAN_LIST_BOARD",
    "CAN_LIST_BOARD_MEMBER",
    "CAN_READ_BOARD_MEMBER",
    "CAN_READ_GROUP",
    "CAN_READ_TASK",
  ],
} as const;

const VALID_ROLES = new Set<string>(ORGANIZATION_ROLES);
const VALID_STATUSES = new Set<MembershipStatus>([
  "ACCEPTED",
  "PENDING",
  "REJECTED",
]);

export function normalizeOrganizationRole(
  rawRole: unknown
): OrganizationRole | null {
  if (typeof rawRole !== "string") {
    return null;
  }
  const normalized = rawRole.trim().toUpperCase();
  return VALID_ROLES.has(normalized) ? (normalized as OrganizationRole) : null;
}

export function normalizeMembershipStatus(
  rawStatus: unknown
): MembershipStatus | null {
  if (typeof rawStatus !== "string") {
    return null;
  }
  const normalized = rawStatus.trim().toUpperCase();
  return VALID_STATUSES.has(normalized as MembershipStatus)
    ? (normalized as MembershipStatus)
    : null;
}

export function mapRawMembership(
  raw: RawOrganizationMembership
): UserOrganization | null {
  const id = raw.organizationId ?? raw.orgId;
  if (id === undefined || id === null || String(id).trim() === "") {
    return null;
  }

  const name = raw.organizationName ?? raw.orgName ?? "";
  const role = normalizeOrganizationRole(raw.orgMemberRole ?? raw.role);
  const status = normalizeMembershipStatus(
    raw.memberAccountStatus ?? raw.status
  );

  return {
    organizationId: String(id),
    organizationName: name,
    role,
    status,
    orgMemberId: raw.orgMemberId ?? undefined,
    joinedAt: raw.joinedAt ?? raw.createdAt ?? undefined,
  };
}

export function isActiveMembership(org: UserOrganization): boolean {
  return org.status === "ACCEPTED" && org.role !== null;
}

export function getActiveOrganizations(
  organizations: readonly UserOrganization[]
): UserOrganization[] {
  return organizations.filter(isActiveMembership);
}

export function getPermissionsForRole(
  role: OrganizationRole | null
): readonly Permission[] {
  if (!role) {
    return [];
  }
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasRole(
  userRole: OrganizationRole | null,
  requiredRole: OrganizationRole | readonly OrganizationRole[]
): boolean {
  if (!userRole) {
    return false;
  }
  if (Array.isArray(requiredRole)) {
    return requiredRole.includes(userRole);
  }
  return userRole === requiredRole;
}

export function hasPermission(
  permissions: readonly Permission[],
  permission: Permission
): boolean {
  return permissions.includes(permission);
}

export function canAccessFeature(
  permissions: readonly Permission[],
  requiredPermissions: readonly Permission[],
  requireAll = true
): boolean {
  if (requiredPermissions.length === 0) {
    return true;
  }
  return requireAll
    ? requiredPermissions.every((permission) =>
        permissions.includes(permission)
      )
    : requiredPermissions.some((permission) =>
        permissions.includes(permission)
      );
}

export function selectActiveOrganization(
  organizations: readonly UserOrganization[],
  preferredOrganizationId: string
): UserOrganization | null {
  const activeOrgs = getActiveOrganizations(organizations);
  if (activeOrgs.length === 0) {
    return null;
  }
  if (activeOrgs.length === 1) {
    return activeOrgs[0];
  }
  if (preferredOrganizationId) {
    return (
      activeOrgs.find(
        (org) => org.organizationId === preferredOrganizationId
      ) ?? null
    );
  }
  return null;
}

export function resolvePostLoginRoute(
  organizations: readonly UserOrganization[],
  activeOrganization: UserOrganization | null
): string {
  const activeOrgs = getActiveOrganizations(organizations);

  if (activeOrgs.length === 0 || !activeOrganization) {
    return config.routes.organizationDecision;
  }

  // Only PLATFORM_ADMIN holds CAN_OVERVIEW_ORGANIZATION_ADMIN for /admin-dashboard
  if (activeOrganization.role === "PLATFORM_ADMIN") {
    return "/admin-dashboard";
  }

  return config.routes.taskBoardRoot;
}
