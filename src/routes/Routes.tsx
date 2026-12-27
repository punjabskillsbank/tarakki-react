import { createBrowserRouter } from "react-router-dom";
import { AdminDashboard } from "../pages/admin/AdminDashboard";
import { OnboardingFlow } from "../pages/onboarding/OnboardingFlow";
import { LoginPage } from "../pages/auth/LoginPage";
import { OrganizationDecision } from "../pages/organization/organizationDecision/OrganizationDecision";
import CreateOrganizationForm from "../pages/organization/createOrganisation/CreateOrganizationForm";
import { UserProfile } from "../pages/user/UserProfile";
import { CreateBoard } from "../pages/board/CreateBoard";
import TaskBoard from "../pages/taskBoard/TaskBoard";
import config from "../config/indexConfig";
import { OrgMembers } from "../pages/organization/organizationMembers/OrgMembers";
import { AddBoardMembers } from "../pages/board/AddBoardMembers";
import { UserSupportPage } from "../pages/support/UserSupportPage";
import { UserSupportHistoryPage } from "../pages/support/UserSupportHistoryPage";
import {
  OrganizationRoute,
  PermissionGuard,
  ProtectedRoute,
} from "../components/auth/RouteGuards";
import { AdminRoute } from "./RouteGuards";

export const Router = createBrowserRouter([
  {
    path: config.routes.onboarding,
    Component: OnboardingFlow,
  },
  {
    path: config.routes.login,
    Component: LoginPage,
  },
  {
    Component: AdminRoute,
    children: [
      {
        path: config.routes.adminDashboard,
        Component: AdminDashboard,
      },
    ],
  },
  {
    path: config.routes.organizationDecision,
    element: (
      <ProtectedRoute>
        <OrganizationDecision />
      </ProtectedRoute>
    ),
  },
  {
    path: config.routes.createOrganization,
    element: (
      <ProtectedRoute>
        <CreateOrganizationForm />
      </ProtectedRoute>
    ),
  },
  {
    path: "/user-profile",
    element: (
      <ProtectedRoute>
        <UserProfile />
      </ProtectedRoute>
    ),
  },
  {
    path: config.routes.createBoard,
    element: (
      <OrganizationRoute>
        <PermissionGuard permissions={["CAN_CREATE_BOARD"]}>
          <CreateBoard />
        </PermissionGuard>
      </OrganizationRoute>
    ),
  },
  {
    path: config.routes.addBoardMembers,
    element: (
      <OrganizationRoute>
        <PermissionGuard permissions={["CAN_ADD_BOARD_MEMBER"]}>
          <AddBoardMembers />
        </PermissionGuard>
      </OrganizationRoute>
    ),
  },
  {
    path: config.routes.taskBoardRoot,
    element: (
      <OrganizationRoute>
        <PermissionGuard permissions={["CAN_READ_BOARD"]}>
          <TaskBoard />
        </PermissionGuard>
      </OrganizationRoute>
    ),
  },
  {
    path: config.routes.taskBoard,
    element: (
      <OrganizationRoute>
        <PermissionGuard permissions={["CAN_READ_BOARD"]}>
          <TaskBoard />
        </PermissionGuard>
      </OrganizationRoute>
    ),
  },
  {
    path: config.routes.organizationMembers,
    element: (
      <OrganizationRoute>
        <PermissionGuard permissions={["CAN_INVITE_ORGANIZATION_MEMBER"]}>
          <OrgMembers />
        </PermissionGuard>
      </OrganizationRoute>
    ),
  },
  {
    path: config.routes.userSupport,
    element: (
      <ProtectedRoute>
        <UserSupportPage />
      </ProtectedRoute>
    ),
  },
  {
    path: config.routes.userSupportHistory,
    element: (
      <ProtectedRoute>
        <UserSupportHistoryPage />
      </ProtectedRoute>
    ),
  },
]);
