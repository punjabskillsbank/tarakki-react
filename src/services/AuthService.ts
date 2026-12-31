import API from "./axios";
import config from "../config/indexConfig";
import type { PlatformRole } from "../config/commonConfig";
import {
  decodeJwtPlatformRole,
  normalizePlatformRole,
} from "../utils/authStorage";
import { isAxiosError, type AxiosResponse } from "axios";
import type { CurrentUserResponse } from "../types/auth";

export type LoginCredentials = {
  email: string;
  password: string;
};

export type MemberSummary = {
  memberId: string;
  firstName: string;
  lastName: string;
  email: string;
  profilePhotoS3Key: string;
  accountStatus: string;
};

export type LoginResponse = {
  token: string;
  tokenType: string;
  expiresIn: number;
  member: MemberSummary;
};

export type AuthPermissionsResponse = {
  memberId: string;
  platformRole: string;
  permissions: string[];
};

export type LoginError = Error & { response?: AxiosResponse };

export default class AuthService {
  static async login(credentials: LoginCredentials): Promise<LoginResponse> {
    try {
      const baseURL = config.baseURLs.memberService || "";
      const response = await API.post(
        `${baseURL}${config.endpoints.login}`,
        credentials
      );
      return response.data;
    } catch (error: unknown) {
      const axiosError = isAxiosError(error) ? error : undefined;
      const message =
        axiosError?.response?.data?.message ||
        axiosError?.response?.data ||
        "Failed to log in";

      const customError: LoginError = new Error(
        typeof message === "string" ? message : "Failed to log in"
      );
      customError.response = axiosError?.response;
      throw customError;
    }
  }

  static async getPermissions(): Promise<AuthPermissionsResponse> {
    const baseURL = config.baseURLs.memberService || "";
    const response = await API.get<AuthPermissionsResponse>(
      `${baseURL}${config.endpoints.mePermissions}`
    );
    return response.data;
  }

  static async resolvePlatformRole(token: string): Promise<PlatformRole> {
    const fallbackRole =
      decodeJwtPlatformRole(token) ?? config.platformRoles.MEMBER;
    try {
      const permissionsResponse = await AuthService.getPermissions();
      return (
        normalizePlatformRole(permissionsResponse?.platformRole) ?? fallbackRole
      );
    } catch {
      return fallbackRole;
    }
  }

  /**
   * Fetches the authenticated user's profile from `/auth/me`.
   */
  static async getCurrentUser(): Promise<CurrentUserResponse> {
    try {
      const baseURL = config.baseURLs.memberService || "";
      const response = await API.get<CurrentUserResponse>(
        `${baseURL}${config.endpoints.me}`,
        { headers: { "Cache-Control": "no-cache" } }
      );
      return response.data;
    } catch (error: unknown) {
      const axiosError = isAxiosError(error) ? error : undefined;
      const message =
        axiosError?.response?.data?.message ||
        axiosError?.response?.data ||
        "Failed to load authenticated user context";

      const customError: LoginError = new Error(
        typeof message === "string"
          ? message
          : "Failed to load authenticated user context"
      );
      customError.response = axiosError?.response;
      throw customError;
    }
  }
}
