import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import AuthService, { type LoginResponse } from "../services/AuthService";
import OrganizationService from "../services/OrganizationServices";
import {
  canAccessFeature as canAccessFeatureUtil,
  getActiveOrganizations,
  getPermissionsForRole,
  hasPermission as hasPermissionUtil,
  hasRole as hasRoleUtil,
  isActiveMembership,
  mapRawMembership,
  selectActiveOrganization,
} from "../config/roles";
import type {
  AuthContextType,
  AuthenticatedUser,
  CurrentUserResponse,
  OrganizationRole,
  Permission,
  RawOrganizationMembership,
  UserOrganization,
} from "../types/auth";
import {
  clearActiveOrganizationId,
  clearAuth,
  getActiveOrganizationId,
  getToken,
  setActiveOrganizationId,
  setMemberIdentity,
  setToken,
} from "../utils/authStorage";

interface InternalAuthContextType extends AuthContextType {
  establishSession: (loginResponse: LoginResponse) => Promise<{
    organizations: UserOrganization[];
    activeOrganization: UserOrganization | null;
    error: string | null;
  }>;
}

const AuthContext = createContext<InternalAuthContextType | null>(null);

function extractAuthenticatedUser(
  payload: CurrentUserResponse,
  fallbackUser: AuthenticatedUser | null = null
): AuthenticatedUser | null {
  if (payload.member?.memberId) {
    return payload.member;
  }

  if (payload.memberId) {
    return {
      memberId: payload.memberId,
      firstName: payload.firstName ?? fallbackUser?.firstName ?? "",
      lastName: payload.lastName ?? fallbackUser?.lastName ?? "",
      email: payload.email ?? fallbackUser?.email ?? "",
      profilePhotoS3Key:
        payload.profilePhotoS3Key ?? fallbackUser?.profilePhotoS3Key ?? "",
      accountStatus: payload.accountStatus ?? fallbackUser?.accountStatus ?? "",
    };
  }

  return fallbackUser;
}

function mapOrganizationList(
  rawList: readonly RawOrganizationMembership[]
): UserOrganization[] {
  if (!Array.isArray(rawList)) {
    return [];
  }

  return rawList
    .map(mapRawMembership)
    .filter((org): org is UserOrganization => org !== null);
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [organizations, setOrganizations] = useState<UserOrganization[]>([]);
  const [activeOrganization, setActiveOrganization] =
    useState<UserOrganization | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getToken()));
  const [error, setError] = useState<string | null>(null);
  const [organizationVersion, setOrganizationVersion] = useState<number>(0);

  const inFlightRefreshRef = useRef<Promise<UserOrganization[]> | null>(null);
  const organizationsRef = useRef<UserOrganization[]>([]);

  const organizationRole: OrganizationRole | null = useMemo(() => {
    if (!activeOrganization || !isActiveMembership(activeOrganization)) {
      return null;
    }
    return activeOrganization.role;
  }, [activeOrganization]);

  const permissions: readonly Permission[] = useMemo(
    () => getPermissionsForRole(organizationRole),
    [organizationRole]
  );

  const resetAuthState = useCallback(() => {
    organizationsRef.current = [];
    setUser(null);
    setOrganizations([]);
    setActiveOrganization(null);
    setError(null);
    setIsLoading(false);
    setOrganizationVersion((v) => v + 1);
  }, []);

  const applyResolvedContext = useCallback(
    (
      resolvedUser: AuthenticatedUser | null,
      resolvedOrganizations: UserOrganization[]
    ): UserOrganization | null => {
      const preferredOrgId = getActiveOrganizationId();
      const nextActiveOrg = selectActiveOrganization(
        resolvedOrganizations,
        preferredOrgId
      );

      if (nextActiveOrg) {
        setActiveOrganizationId(nextActiveOrg.organizationId);
      } else if (preferredOrgId) {
        clearActiveOrganizationId();
      }

      if (resolvedUser) {
        setMemberIdentity({
          memberId: resolvedUser.memberId,
          firstName: resolvedUser.firstName,
          lastName: resolvedUser.lastName,
        });
      }

      organizationsRef.current = resolvedOrganizations;
      setUser(resolvedUser);
      setOrganizations(resolvedOrganizations);
      setActiveOrganization(nextActiveOrg);
      setError(null);
      setOrganizationVersion((v) => v + 1);

      return nextActiveOrg;
    },
    []
  );

  const refreshUserContext = useCallback(async (): Promise<UserOrganization[]> => {
    const token = getToken();
    if (!token) {
      resetAuthState();
      return [];
    }

    if (inFlightRefreshRef.current) {
      return inFlightRefreshRef.current;
    }

    const request = (async () => {
      setIsLoading(true);
      setError(null);

      try {
        const [userResponse, rawOrganizations] = await Promise.all([
          AuthService.getCurrentUser(),
          OrganizationService.getMyOrganizations(),
        ]);
        const resolvedUser = extractAuthenticatedUser(userResponse);
        if (!resolvedUser) {
          throw new Error("Unable to identify authenticated user.");
        }

        const resolvedOrganizations = mapOrganizationList(rawOrganizations);
        applyResolvedContext(resolvedUser, resolvedOrganizations);
        return resolvedOrganizations;
      } catch (err: unknown) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : "Failed to load user authorization context.";
        const status = (err as { response?: { status?: number } })?.response
          ?.status;

        if (status === 401) {
          clearAuth();
          resetAuthState();
        } else {
          // Never assign a default role on context failure
          organizationsRef.current = [];
          setOrganizations([]);
          setActiveOrganization(null);
          setError(message);
        }
        return [];
      } finally {
        setIsLoading(false);
        inFlightRefreshRef.current = null;
      }
    })();

    inFlightRefreshRef.current = request;
    return request;
  }, [applyResolvedContext, resetAuthState]);

  const establishSession = useCallback(
    async (loginResponse: LoginResponse) => {
      setToken(loginResponse.token);
      setMemberIdentity({
        memberId: loginResponse.member.memberId,
        firstName: loginResponse.member.firstName,
        lastName: loginResponse.member.lastName,
      });

      // Clear any previous session's active organization selection before resolving
      clearActiveOrganizationId();
      organizationsRef.current = [];
      setActiveOrganization(null);
      setOrganizations([]);
      setUser(loginResponse.member);
      setError(null);
      setIsLoading(true);

      try {
        // Reuse the verified member profile from login and fetch only org memberships
        const rawOrganizations = await OrganizationService.getMyOrganizations();
        const resolvedOrganizations = mapOrganizationList(rawOrganizations);
        const nextActiveOrg = applyResolvedContext(
          loginResponse.member,
          resolvedOrganizations
        );

        return {
          organizations: resolvedOrganizations,
          activeOrganization: nextActiveOrg,
          error: null,
        };
      } catch (err: unknown) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : "Failed to load organization memberships.";
        const status = (err as { response?: { status?: number } })?.response
          ?.status;

        if (status === 401) {
          clearAuth();
          resetAuthState();
          return {
            organizations: [],
            activeOrganization: null,
            error: message,
          };
        }

        // Keep the user authenticated with their verified login profile,
        // but grant NO organization role or permissions on failure.
        organizationsRef.current = [];
        setOrganizations([]);
        setActiveOrganization(null);
        setError(message);
        setOrganizationVersion((v) => v + 1);
        return {
          organizations: [],
          activeOrganization: null,
          error: message,
        };
      } finally {
        setIsLoading(false);
      }
    },
    [applyResolvedContext, resetAuthState]
  );

  const switchOrganization = useCallback(
    async (organizationId: string): Promise<boolean> => {
      const target = getActiveOrganizations(organizationsRef.current).find(
        (org) => org.organizationId === organizationId
      );

      if (!target) {
        return false;
      }

      // Atomically swap active organization; role and permissions are derived
      // via useMemo from activeOrganization so stale permissions cannot persist.
      setActiveOrganizationId(target.organizationId);
      setActiveOrganization(target);
      setOrganizationVersion((v) => v + 1);
      return true;
    },
    []
  );

  const logout = useCallback(() => {
    clearAuth();
    resetAuthState();
  }, [resetAuthState]);

  const hasPermission = useCallback(
    (permission: Permission) => hasPermissionUtil(permissions, permission),
    [permissions]
  );

  const hasRole = useCallback(
    (role: OrganizationRole | readonly OrganizationRole[]) =>
      hasRoleUtil(organizationRole, role),
    [organizationRole]
  );

  const canAccessFeature = useCallback(
    (requiredPermissions: readonly Permission[], requireAll = true) =>
      canAccessFeatureUtil(permissions, requiredPermissions, requireAll),
    [permissions]
  );

  const hasOrganizationAccess = useCallback(
    (organizationId: string) =>
      getActiveOrganizations(organizations).some(
        (org) => org.organizationId === organizationId
      ),
    [organizations]
  );

  useEffect(() => {
    if (getToken()) {
      void refreshUserContext();
    } else {
      setIsLoading(false);
    }
  }, [refreshUserContext]);

  const isAuthenticated = Boolean(getToken() && user);

  const value = useMemo<InternalAuthContextType>(
    () => ({
      user,
      organizations,
      activeOrganization,
      organizationRole,
      permissions,
      isAuthenticated,
      isLoading,
      error,
      organizationVersion,
      refreshUserContext,
      establishSession,
      switchOrganization,
      logout,
      hasPermission,
      hasRole,
      canAccessFeature,
      hasOrganizationAccess,
    }),
    [
      user,
      organizations,
      activeOrganization,
      organizationRole,
      permissions,
      isAuthenticated,
      isLoading,
      error,
      organizationVersion,
      refreshUserContext,
      establishSession,
      switchOrganization,
      logout,
      hasPermission,
      hasRole,
      canAccessFeature,
      hasOrganizationAccess,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): InternalAuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function useOptionalAuth(): InternalAuthContextType | null {
  return useContext(AuthContext);
}
