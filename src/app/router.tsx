import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "./layout";
import { RequireAuth } from "./RequireAuth";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { TasksPage } from "../features/tasks/TasksPage";
import { ApplicationsPage } from "../features/applications/ApplicationsPage";
import { ApplicationDetailPage } from "../features/applications/ApplicationDetailPage";
import { EnglishPage } from "../features/english/EnglishPage";
import { InterviewsPage } from "../features/interviews/InterviewsPage";
import { MarketplacePage } from "../features/marketplace/MarketplacePage";
import { ObjectivesPage } from "../features/objectives/ObjectivesPage";
import { LoginPage } from "../features/auth/LoginPage";
import { ForgotPasswordPage } from "../features/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "../features/auth/ResetPasswordPage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/forgot-password", element: <ForgotPasswordPage /> },
  { path: "/reset-password", element: <ResetPasswordPage /> },
  {
    path: "/",
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "tareas", element: <TasksPage /> },
      { path: "postulaciones", element: <ApplicationsPage /> },
      { path: "postulaciones/:id", element: <ApplicationDetailPage /> },
      { path: "ingles", element: <EnglishPage /> },
      { path: "entrevistas", element: <InterviewsPage /> },
      { path: "marketplace", element: <MarketplacePage /> },
      { path: "objetivos", element: <ObjectivesPage /> },
    ],
  },
]);
