import {
  canAccessFeature,
  getActiveOrganizations,
  getPermissionsForRole,
  hasPermission,
  hasRole,
  isActiveMembership,
  mapRawMembership,
  normalizeMembershipStatus,
  normalizeOrganizationRole,
  resolvePostLoginRoute,
  ROLE_PERMISSIONS,
  selectActiveOrganization,
} from "./roles";
import config from "./indexConfig";
import type { UserOrganization } from "../types/auth";

describe("roles config (aligned with TK_164/TK_165/TK_166)", () => {
  describe("normalizeOrganizationRole", () => {
    it("accepts all verified backend roles regardless of casing or whitespace", () => {
      expect(normalizeOrganizationRole("PLATFORM_ADMIN")).toBe("PLATFORM_ADMIN");
      expect(normalizeOrganizationRole("ORG_OWNER")).toBe("ORG_OWNER");
      expect(normalizeOrganizationRole("ORG_ADMIN")).toBe("ORG_ADMIN");
      expect(normalizeOrganizationRole(" org_member ")).toBe("ORG_MEMBER");
    });

    it("returns null for unverified, unsupported, or missing roles", () => {
      expect(normalizeOrganizationRole("ORG_MANAGER")).toBeNull();
      expect(normalizeOrganizationRole("SUPER_ADMIN")).toBeNull();
      expect(normalizeOrganizationRole("")).toBeNull();
      expect(normalizeOrganizationRole(undefined)).toBeNull();
      expect(normalizeOrganizationRole(null)).toBeNull();
    });
  });

  describe("normalizeMembershipStatus", () => {
    it("normalizes valid membership statuses", () => {
      expect(normalizeMembershipStatus("ACCEPTED")).toBe("ACCEPTED");
      expect(normalizeMembershipStatus("pending")).toBe("PENDING");
      expect(normalizeMembershipStatus(" rejected ")).toBe("REJECTED");
    });

    it("returns null for unknown statuses", () => {
      expect(normalizeMembershipStatus("UNKNOWN")).toBeNull();
      expect(normalizeMembershipStatus(null)).toBeNull();
    });
  });

  describe("mapRawMembership", () => {
    it("maps OrgMemberDTO fields cleanly", () => {
      expect(
        mapRawMembership({
          orgId: 42,
          orgName: "Acme Corp",
          orgMemberRole: "ORG_OWNER",
          memberAccountStatus: "ACCEPTED",
          orgMemberId: 10,
          createdAt: "2026-01-01T00:00:00Z",
        })
      ).toEqual({
        organizationId: "42",
        organizationName: "Acme Corp",
        role: "ORG_OWNER",
        status: "ACCEPTED",
        orgMemberId: 10,
        joinedAt: "2026-01-01T00:00:00Z",
      });
    });

    it("returns null when organization ID is missing", () => {
      expect(mapRawMembership({ orgName: "No ID" })).toBeNull();
    });

    it("sets role to null when missing or unsupported in response", () => {
      const result = mapRawMembership({
        organizationId: "9",
        organizationName: "Mystery Org",
        status: "ACCEPTED",
      });
      expect(result?.role).toBeNull();
    });
  });

  describe("membership filtering and verified permissions", () => {
    const activePlatformAdmin: UserOrganization = {
      organizationId: "0",
      organizationName: "Platform",
      role: "PLATFORM_ADMIN",
      status: "ACCEPTED",
    };
    const activeOwner: UserOrganization = {
      organizationId: "10",
      organizationName: "Owner Org",
      role: "ORG_OWNER",
      status: "ACCEPTED",
    };
    const activeAdmin: UserOrganization = {
      organizationId: "1",
      organizationName: "Admin Org",
      role: "ORG_ADMIN",
      status: "ACCEPTED",
    };
    const activeMember: UserOrganization = {
      organizationId: "2",
      organizationName: "Member Org",
      role: "ORG_MEMBER",
      status: "ACCEPTED",
    };
    const pendingOrg: UserOrganization = {
      organizationId: "3",
      organizationName: "Pending Org",
      role: "ORG_ADMIN",
      status: "PENDING",
    };
    const rejectedOrg: UserOrganization = {
      organizationId: "4",
      organizationName: "Rejected Org",
      role: "ORG_MEMBER",
      status: "REJECTED",
    };
    const missingRoleOrg: UserOrganization = {
      organizationId: "5",
      organizationName: "No Role Org",
      role: null,
      status: "ACCEPTED",
    };

    it("only considers ACCEPTED memberships with a valid role as active", () => {
      expect(isActiveMembership(activeOwner)).toBe(true);
      expect(isActiveMembership(activeAdmin)).toBe(true);
      expect(isActiveMembership(pendingOrg)).toBe(false);
      expect(isActiveMembership(rejectedOrg)).toBe(false);
      expect(isActiveMembership(missingRoleOrg)).toBe(false);
      expect(
        getActiveOrganizations([
          activeAdmin,
          activeMember,
          pendingOrg,
          rejectedOrg,
          missingRoleOrg,
        ])
      ).toEqual([activeAdmin, activeMember]);
    });

    it("matches backend TK_166 role-permission distinctions", () => {
      const platformPerms = getPermissionsForRole("PLATFORM_ADMIN");
      const ownerPerms = getPermissionsForRole("ORG_OWNER");
      const adminPerms = getPermissionsForRole("ORG_ADMIN");
      const memberPerms = getPermissionsForRole("ORG_MEMBER");

      expect(getPermissionsForRole(null)).toEqual([]);
      expect(platformPerms).toEqual(ROLE_PERMISSIONS.PLATFORM_ADMIN);

      // Only PLATFORM_ADMIN gets CAN_OVERVIEW_ORGANIZATION_ADMIN
      expect(hasPermission(platformPerms, "CAN_OVERVIEW_ORGANIZATION_ADMIN")).toBe(true);
      expect(hasPermission(ownerPerms, "CAN_OVERVIEW_ORGANIZATION_ADMIN")).toBe(false);
      expect(hasPermission(adminPerms, "CAN_OVERVIEW_ORGANIZATION_ADMIN")).toBe(false);

      // ORG_OWNER gets create/update/delete org; ORG_ADMIN does not
      expect(hasPermission(ownerPerms, "CAN_UPDATE_ORGANIZATION")).toBe(true);
      expect(hasPermission(ownerPerms, "CAN_DELETE_ORGANIZATION")).toBe(true);
      expect(hasPermission(ownerPerms, "CAN_CREATE_ORGANIZATION")).toBe(true);
      expect(hasPermission(adminPerms, "CAN_UPDATE_ORGANIZATION")).toBe(false);
      expect(hasPermission(adminPerms, "CAN_DELETE_ORGANIZATION")).toBe(false);
      expect(hasPermission(adminPerms, "CAN_CREATE_ORGANIZATION")).toBe(false);

      // ORG_ADMIN can invite members and create boards; ORG_MEMBER cannot
      expect(hasPermission(adminPerms, "CAN_INVITE_ORGANIZATION_MEMBER")).toBe(true);
      expect(hasPermission(adminPerms, "CAN_CREATE_BOARD")).toBe(true);
      expect(hasPermission(memberPerms, "CAN_INVITE_ORGANIZATION_MEMBER")).toBe(false);
      expect(hasPermission(memberPerms, "CAN_CREATE_BOARD")).toBe(false);
      expect(hasPermission(memberPerms, "CAN_READ_BOARD")).toBe(true);
    });

    it("evaluates hasRole and canAccessFeature", () => {
      const adminPerms = getPermissionsForRole("ORG_ADMIN");
      const memberPerms = getPermissionsForRole("ORG_MEMBER");

      expect(hasRole("ORG_OWNER", ["ORG_OWNER", "ORG_ADMIN"])).toBe(true);
      expect(hasRole("ORG_MEMBER", "ORG_ADMIN")).toBe(false);
      expect(hasRole(null, "ORG_MEMBER")).toBe(false);

      expect(
        canAccessFeature(adminPerms, ["CAN_READ_ORGANIZATION", "CAN_CREATE_BOARD"], true)
      ).toBe(true);
      expect(
        canAccessFeature(memberPerms, ["CAN_READ_ORGANIZATION", "CAN_CREATE_BOARD"], true)
      ).toBe(false);
      expect(
        canAccessFeature(memberPerms, ["CAN_READ_ORGANIZATION", "CAN_CREATE_BOARD"], false)
      ).toBe(true);
    });

    it("selects active org automatically for single active membership", () => {
      expect(selectActiveOrganization([activeMember, pendingOrg], "")).toEqual(
        activeMember
      );
    });

    it("requires explicit match for multiple active memberships", () => {
      expect(selectActiveOrganization([activeAdmin, activeMember], "")).toBeNull();
      expect(
        selectActiveOrganization([activeAdmin, activeMember], "2")
      ).toEqual(activeMember);
      expect(
        selectActiveOrganization([activeAdmin, activeMember], "999")
      ).toBeNull();
    });

    it("resolves post-login route using verified admin authority", () => {
      expect(resolvePostLoginRoute([], null)).toBe(
        config.routes.organizationDecision
      );
      expect(resolvePostLoginRoute([activeAdmin, activeMember], null)).toBe(
        config.routes.organizationDecision
      );
      expect(
        resolvePostLoginRoute([activePlatformAdmin], activePlatformAdmin)
      ).toBe("/admin-dashboard");
      expect(resolvePostLoginRoute([activeOwner], activeOwner)).toBe(
        config.routes.taskBoardRoot
      );
      expect(resolvePostLoginRoute([activeAdmin], activeAdmin)).toBe(
        config.routes.taskBoardRoot
      );
      expect(resolvePostLoginRoute([activeMember], activeMember)).toBe(
        config.routes.taskBoardRoot
      );
    });
  });
});
