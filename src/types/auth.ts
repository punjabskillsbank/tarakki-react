/**
 * Canonical organization-level roles verified against:
 * - `tarakki-organization-service` `OrgMemberRole.java`
 * - `tarakki-common` `RoleCodes.java`
 * - `tarakki-db-migrations` `TK_164.xml`
 */
export type OrganizationRole =
  | "PLATFORM_ADMIN"
  | "ORG_OWNER"
  | "ORG_ADMIN"
  | "ORG_MEMBER";

/**
 * Canonical board-level roles verified against `TK_164.xml` and `RoleCodes.java`.
 */
export type BoardRole = "BOARD_ADMIN" | "BOARD_MEMBER" | "BOARD_VIEWER";

/**
 * Verified against `MemberAccountStatus.java` in `tarakki-organization-service`.
 */
export type MembershipStatus = "ACCEPTED" | "PENDING" | "REJECTED";

/**
 * Canonical permission codes verified against:
 * - `tarakki-common` `PermissionCodes.java`
 * - `tarakki-organization-service` `OrgPermission.java`
 * - `tarakki-db-migrations` `TK_165_CREATE_PERMISSIONS_TABLE.xml`
 */
export type Permission =
  // Member & Auth
  | "CAN_READ_ANY_MEMBER_PROFILE"
  | "CAN_LIST_ANY_MEMBER"
  | "CAN_REFRESH_SELF_AUTH_SESSION"
  | "CAN_REVOKE_SELF_AUTH_SESSION"
  // Organization
  | "CAN_CREATE_ORGANIZATION"
  | "CAN_READ_ORGANIZATION"
  | "CAN_UPDATE_ORGANIZATION"
  | "CAN_DELETE_ORGANIZATION"
  | "CAN_LIST_ORGANIZATION_MEMBER"
  | "CAN_READ_ORGANIZATION_MEMBER"
  | "CAN_INVITE_ORGANIZATION_MEMBER"
  | "CAN_UPDATE_ORGANIZATION_MEMBER"
  | "CAN_REMOVE_ORGANIZATION_MEMBER"
  | "CAN_ASSIGN_ORGANIZATION_ROLE"
  | "CAN_OVERVIEW_ORGANIZATION_ADMIN"
  // Board
  | "CAN_CREATE_BOARD"
  | "CAN_READ_BOARD"
  | "CAN_LIST_BOARD"
  | "CAN_UPDATE_BOARD"
  | "CAN_DELETE_BOARD"
  | "CAN_LIST_BOARD_MEMBER"
  | "CAN_READ_BOARD_MEMBER"
  | "CAN_ADD_BOARD_MEMBER"
  | "CAN_UPDATE_BOARD_MEMBER"
  | "CAN_REMOVE_BOARD_MEMBER"
  | "CAN_ASSIGN_BOARD_ROLE"
  // Group
  | "CAN_CREATE_GROUP"
  | "CAN_READ_GROUP"
  | "CAN_UPDATE_GROUP"
  | "CAN_DELETE_GROUP"
  // Task
  | "CAN_CREATE_TASK"
  | "CAN_READ_TASK"
  | "CAN_UPDATE_TASK"
  | "CAN_DELETE_TASK"
  | "CAN_ASSIGN_TASK";

export interface AuthenticatedUser {
  memberId: string;
  firstName: string;
  lastName: string;
  email: string;
  profilePhotoS3Key: string;
  accountStatus: string;
}

export interface UserOrganization {
  organizationId: string;
  organizationName: string;
  role: OrganizationRole | null;
  status: MembershipStatus | null;
  orgMemberId?: number;
  joinedAt?: string;
}

/**
 * Shape matching `OrgMemberDTO` in `tarakki-organization-service`
 * (and allowing optional alias fields if a future user-memberships endpoint
 * uses `organizationId`/`organizationName`/`role`/`status`).
 */
export interface RawOrganizationMembership {
  orgId?: string | number;
  organizationId?: string | number;
  orgName?: string;
  organizationName?: string;
  orgMemberRole?: string | null;
  role?: string | null;
  memberAccountStatus?: string | null;
  status?: string | null;
  orgMemberId?: number | null;
  createdAt?: string | null;
  joinedAt?: string | null;
}

/**
 * Actual `GET /api/auth/me` returns `MemberDTO` directly.
 * `organizations` and `memberships` are NOT currently returned by the backend
 * and remain optional until a user-memberships endpoint is exposed.
 */
export interface CurrentUserResponse {
  memberId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  profilePhotoS3Key?: string;
  accountStatus?: string;
  member?: AuthenticatedUser;
  organizations?: RawOrganizationMembership[];
  memberships?: RawOrganizationMembership[];
}

export interface OrganizationContext {
  organizationId: string;
  organizationName: string;
  role: OrganizationRole;
  permissions: readonly Permission[];
}

export interface AuthContextType {
  user: AuthenticatedUser | null;
  organizations: UserOrganization[];
  activeOrganization: UserOrganization | null;
  organizationRole: OrganizationRole | null;
  permissions: readonly Permission[];
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  organizationVersion: number;

  refreshUserContext: () => Promise<UserOrganization[]>;
  switchOrganization: (organizationId: string) => Promise<boolean>;
  logout: () => void;
  hasPermission: (permission: Permission) => boolean;
  hasRole: (role: OrganizationRole | readonly OrganizationRole[]) => boolean;
  canAccessFeature: (
    requiredPermissions: readonly Permission[],
    requireAll?: boolean
  ) => boolean;
  hasOrganizationAccess: (organizationId: string) => boolean;
}
