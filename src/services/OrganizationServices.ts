import API from "./axios";
import { isAxiosError, type AxiosResponse } from "axios";
import config from "../config/indexConfig";
import { getAxiosErrorMessage } from "../utils/errorUtils";
import type { MembershipStatus, OrganizationRole } from "../types/auth";

type CreateOrganizationData = {
  orgName: string;
  orgDesc: string;
  ownerId: string;
  orgAddress: string;
  orgCity: string;
  orgState: string;
  orgPostalCode: string;
  orgCountry: string;
};

type OrganizationMember = {
  orgId: string;
  email: string;
  orgMemberRole: OrganizationRole | "";
};

export type OrganizationMemberResponse = {
  orgMemberId: number;
  orgId?: number;
  memberId: string;
  email: string;
  memberAccountStatus?: MembershipStatus;
  orgMemberRole?: OrganizationRole;
  createdAt?: string;
  updatedAt?: string;
};

/**
 * Matches `UserOrganizationDTO` returned by
 * `GET /api/organizations/me` in `tarakki-organization-service`.
 */
export type UserOrganizationResponse = {
  orgId: number;
  orgName: string;
  orgMemberId?: number | null;
  orgMemberRole: OrganizationRole | null;
  memberAccountStatus: MembershipStatus | null;
  createdAt?: string | null;
};

export type OrganizationServiceError = Error & { response?: AxiosResponse };

export default class OrganizationService {
  static async createOrganization(data: CreateOrganizationData) {
    try {
      const baseURL = config.baseURLs.organizationService || "";
      const response = await API.post(
        `${baseURL}${config.endpoints.organizations}`,
        data
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        getAxiosErrorMessage(error, "Failed to create organization"),
      );
    }
  }
  static async inviteMember(orgId: string, data: OrganizationMember) {
    try {
      const baseURL = config.baseURLs.organizationService || "";
      const response = await API.post(
        `${baseURL}${config.endpoints.organizationMember(orgId)}`,
        data
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        getAxiosErrorMessage(error, "Failed to invite members"),
      );
    }
  }

  static async getOrganizationMembers(
    orgId: number,
  ): Promise<OrganizationMemberResponse[]> {
    try {
      const baseURL = config.baseURLs.organizationService || "";
      const response = await API.get<OrganizationMemberResponse[]>(
        `${baseURL}${config.endpoints.organizationMember(orgId)}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw new Error(
        getAxiosErrorMessage(error, "Failed to fetch organization members"),
      );
    }
  }

  /**
   * Fetches the authenticated user's organization memberships and roles
   * from `GET /api/organizations/me` (`tarakki-organization-service`).
   */
  static async getMyOrganizations(): Promise<UserOrganizationResponse[]> {
    try {
      const baseURL = config.baseURLs.organizationService || "";
      const response = await API.get<UserOrganizationResponse[]>(
        `${baseURL}${config.endpoints.myOrganizations}`,
        { headers: { "Cache-Control": "no-cache" } },
      );
      return response.data;
    } catch (error: unknown) {
      const axiosError = isAxiosError(error) ? error : undefined;
      const customError: OrganizationServiceError = new Error(
        getAxiosErrorMessage(error, "Failed to fetch user organizations"),
      );
      customError.response = axiosError?.response;
      throw customError;
    }
  }
}
