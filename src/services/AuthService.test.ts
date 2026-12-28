import AuthService, { type LoginError } from "./AuthService";
import API from "./axios";
import { loginCredentialsFactory, loginResponseFactory } from "../test-utils/factories";
import config from "../config/indexConfig";

jest.mock("./axios");
const mockedAPI = API as jest.Mocked<typeof API>;

describe("AuthService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("login", () => {
    const credentials = loginCredentialsFactory();

    it("successfully logs in and returns the token and member", async () => {
      const responseData = loginResponseFactory();
      mockedAPI.post.mockResolvedValueOnce({ data: responseData });

      const result = await AuthService.login(credentials);

      expect(mockedAPI.post).toHaveBeenCalledWith(
        `${config.baseURLs.memberService}${config.endpoints.login}`,
        credentials
      );
      expect(result).toEqual(responseData);
    });

    it("throws an error with message from response on failure", async () => {
      const errorMessage = "Invalid email or password";
      mockedAPI.post.mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 401,
          data: errorMessage,
        },
      });

      await expect(AuthService.login(credentials)).rejects.toThrow(errorMessage);
    });

    it("preserves the response status on the thrown error so callers can distinguish 401s", async () => {
      mockedAPI.post.mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 401,
          data: "Invalid email or password",
        },
      });

      try {
        await AuthService.login(credentials);
        fail("expected AuthService.login to throw");
      } catch (error: unknown) {
        expect((error as LoginError).response?.status).toBe(401);
      }
    });

    it("throws a default error message on failure if no message in response", async () => {
      mockedAPI.post.mockRejectedValueOnce(new Error("Network Error"));

      await expect(AuthService.login(credentials)).rejects.toThrow("Failed to log in");
    });
  });

  describe("getCurrentUser", () => {
    it("fetches the authenticated user context from /auth/me with no-cache header", async () => {
      const responseData = {
        member: loginResponseFactory().member,
        organizations: [
          {
            orgId: 1,
            orgName: "Acme",
            orgMemberRole: "ORG_ADMIN",
            memberAccountStatus: "ACCEPTED",
          },
        ],
      };
      mockedAPI.get.mockResolvedValueOnce({ data: responseData });

      const result = await AuthService.getCurrentUser();

      expect(mockedAPI.get).toHaveBeenCalledWith(
        `${config.baseURLs.memberService}${config.endpoints.me}`,
        { headers: { "Cache-Control": "no-cache" } }
      );
      expect(result).toEqual(responseData);
    });

    it("preserves HTTP status on failure so callers can handle 401", async () => {
      mockedAPI.get.mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 401,
          data: { message: "Session expired" },
        },
      });

      try {
        await AuthService.getCurrentUser();
        fail("expected AuthService.getCurrentUser to throw");
      } catch (error: unknown) {
        expect((error as Error).message).toBe("Session expired");
        expect((error as LoginError).response?.status).toBe(401);
      }
    });
  });

  describe("getPermissions and resolvePlatformRole", () => {
    const createTestJwt = (payload: Record<string, unknown>): string => {
      const encode = (obj: Record<string, unknown>) =>
        btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.sig`;
    };

    it("fetches permissions from /auth/me/permissions", async () => {
      const permissionsPayload = {
        memberId: "123",
        platformRole: config.platformRoles.ADMIN,
        permissions: ["CAN_VIEW_ALL_ORGS"],
      };
      mockedAPI.get.mockResolvedValueOnce({ data: permissionsPayload });

      const result = await AuthService.getPermissions();

      expect(mockedAPI.get).toHaveBeenCalledWith(
        `${config.baseURLs.memberService}${config.endpoints.mePermissions}`
      );
      expect(result).toEqual(permissionsPayload);
    });

    it("resolves platformRole from /auth/me/permissions when available", async () => {
      mockedAPI.get.mockResolvedValueOnce({
        data: {
          memberId: "123",
          platformRole: config.platformRoles.ADMIN,
          permissions: [],
        },
      });

      const role = await AuthService.resolvePlatformRole(
        createTestJwt({ role: config.platformRoles.MEMBER })
      );

      expect(role).toBe(config.platformRoles.ADMIN);
    });

    it("falls back to decoding the JWT role claim if /auth/me/permissions fails", async () => {
      mockedAPI.get.mockRejectedValueOnce(new Error("Network Error"));

      const role = await AuthService.resolvePlatformRole(
        createTestJwt({ role: config.platformRoles.ADMIN })
      );

      expect(role).toBe(config.platformRoles.ADMIN);
    });

    it("defaults to PLATFORM_MEMBER if both /auth/me/permissions and JWT role fail", async () => {
      mockedAPI.get.mockRejectedValueOnce(new Error("Network Error"));

      const role = await AuthService.resolvePlatformRole("invalid.jwt.token");

      expect(role).toBe(config.platformRoles.MEMBER);
    });
  });
});
