const commonConfig = {
  baseURLs: {
    apiRoot: "/api",
  },
  routes: {
    onboarding: "/",
    login: "/login",
    organizationDecision: "/organization-decision",
    adminDashboard: "/admin-dashboard",
    createOrganization: "/create-organization",
    createBoard: "/create-board/:orgId",
    addBoardMembers: "/add-board-members/:boardId",
    taskBoardRoot: "/task-board",
    taskBoard: "/task-board/:boardId",
    createBoardWithOrgId: (orgId: string | number) => `/create-board/${orgId}`,
    addBoardMembersWithBoardId: (boardId: string | number) =>
      `/add-board-members/${boardId}`,
    organizationMembers: "/organization-members/:orgId",
    organizationMembersWithOrgId: (orgId: string | number) =>
      `/organization-members/${orgId}`,
    userSupport: "/user-support",
    userSupportHistory: "/user-support-history",
  },
  endpoints: {
    boards: "/boards",
    boardMembers: "/board-members",
    boardMembersForBoard: (boardId: string | number) =>
      `/boards/${boardId}/members`,
    boardMember: (boardId: string | number, orgMemberId: string | number) =>
      `/boards/${boardId}/members/${orgMemberId}`,
    members: "/members",
    organizations: "/organizations",
    myOrganizations: "/organizations/me",
    all_organizations: "/admin/organizations/",
    organizationMember: (orgId: string | number) =>
      `/organizations/${orgId}/members`,
    login: "/auth/login",
    me: "/auth/me",
    mePermissions: "/auth/me/permissions",
    supportTickets: "/support/tickets",
    supportTicketMessages: "/support/tickets/messages",
    memberSupportTickets: (memberId: string | number) =>
      `/support/tickets/${memberId}`,
  },
  platformRoles: {
    ADMIN: "PLATFORM_ADMIN",
    MEMBER: "PLATFORM_MEMBER",
  } as const,
  roleHomeRoutes: {
    PLATFORM_ADMIN: "/admin-dashboard",
    PLATFORM_MEMBER: "/organization-decision",
  } as const,
};

export type PlatformRole =
  (typeof commonConfig.platformRoles)[keyof typeof commonConfig.platformRoles];

export default commonConfig;
