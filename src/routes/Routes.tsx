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
import { AdminRoute, ProtectedRoute } from "./RouteGuards";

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
    Component: ProtectedRoute,
    children: [
      {
        path: config.routes.organizationDecision,
        Component: OrganizationDecision,
      },
      {
        path: config.routes.createOrganization,
        Component: CreateOrganizationForm,
      },
      {
        path: "/user-profile",
        Component: UserProfile,
      },
      {
        path: config.routes.createBoard,
        Component: CreateBoard,
      },
      {
        path: config.routes.addBoardMembers,
        Component: AddBoardMembers,
      },
      {
        path: config.routes.taskBoardRoot,
        Component: TaskBoard,
      },
      {
        path: config.routes.taskBoard,
        Component: TaskBoard,
      },
      {
        path: config.routes.organizationMembers,
        Component: OrgMembers,
      },
      {
        path: config.routes.userSupport,
        Component: UserSupportPage,
      },
      {
        path: config.routes.userSupportHistory,
        Component: UserSupportHistoryPage,
      },
    ],
  },
]);
