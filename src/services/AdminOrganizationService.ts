import API from "./axios";
import type { AdminDataSource, Member, Organization, Role } from "../types/admin";
import config from "../config/indexConfig";
import { getStoredMemberId } from "../utils/authStorage";
import type { MembershipStatus, OrganizationRole } from "../types/auth";

interface AdminOrganizationResponse {
  orgId: number;
  orgName: string;
  orgDesc: string;
  owner?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  } | null;
  orgAddress: string;
  orgCity: string;
  orgState: string;
  orgPostalCode?: string;
  orgCountry: string;
  totalMemberCount: number;
}

interface OrgMemberResponse {
  orgId: number;
  memberId: string;
  email?: string;
  memberAccountStatus: MembershipStatus;
  orgMemberRole: OrganizationRole;
  createdAt?: string;
  updatedAt?: string;
}

const BACKEND_ROLE_TO_DISPLAY: Record<OrganizationRole, Role> = {
  PLATFORM_ADMIN: "Platform Admin",
  ORG_OWNER: "Owner",
  ORG_ADMIN: "Admin",
  ORG_MEMBER: "Member",
};

const getInitials = (firstName = "", lastName = "") =>
  `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "NA";

const mapOrganization = (
  org: AdminOrganizationResponse
): Organization => {
  const firstName = org.owner?.firstName ?? "";
  const lastName = org.owner?.lastName ?? "";

  return {
    id: String(org.orgId),
    name: org.orgName,
    description: org.orgDesc,
    owner: {
      name: `${firstName} ${lastName}`.trim() || "Unknown Owner",
      email: org.owner?.email ?? "",
      initials: getInitials(firstName, lastName),
    },
    address: org.orgAddress,
    location: {
      city: org.orgCity,
      state: org.orgState,
      country: org.orgCountry,
      postalCode: org.orgPostalCode,
    },
    memberCount: org.totalMemberCount ?? 0,
    addedAt: "",
  };
};

const mapMember = (member: OrgMemberResponse): Member => {
  const email = member.email ?? "";
  const displayName = email || member.memberId;

  return {
    id: member.memberId,
    organizationId: String(member.orgId),
    // OrgMemberServiceImpl.getMembersByOrgId currently omits email.
    name: displayName,
    email,
    initials: displayName.slice(0, 2).toUpperCase() || "NA",
    role: BACKEND_ROLE_TO_DISPLAY[member.orgMemberRole] ?? "Member",
    status: member.memberAccountStatus === "ACCEPTED" ? "Active" : "Inactive",
    joinedAt: member.createdAt ?? "",
    updatedAt: member.updatedAt ?? "",
  };
};

export const adminOrganizationService: AdminDataSource = {
  async listOrganizations() {
    const baseURL = config.baseURLs.organizationService || "";
    const response = await API.get<AdminOrganizationResponse[]>(
      `${baseURL}${config.endpoints.all_organizations}`
    );

    return response.data.map(mapOrganization);
  },

  async getOrganization(organizationId) {
    const baseURL = config.baseURLs.organizationService || "";
    const response = await API.get<AdminOrganizationResponse>(
      `${baseURL}${config.endpoints.organizations}/${organizationId}`,
      { params: { memberId: getStoredMemberId() } }
    );

    return mapOrganization(response.data);
  },

  async listMembers(organizationId) {
    const baseURL = config.baseURLs.organizationService || "";
    const response = await API.get<OrgMemberResponse[]>(
      `${baseURL}${config.endpoints.organizations}/${organizationId}/members`
    );

    return response.data.map(mapMember);
  },
};


