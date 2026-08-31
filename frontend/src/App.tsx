import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ConfigProvider, App as AntdApp } from "antd";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

import AuthLayout from "@layouts/AuthLayout";
import AppLayout from "@layouts/AppLayout";
import PrivateRoute from "./routes/PrivateRoute";
import PublicRoute from "./routes/PublicRoute";

import LoginPage from "@features/auth/pages/LoginPage";
import RegisterPage from "@features/auth/pages/RegisterPage";
import ForgotPasswordPage from "@features/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "@features/auth/pages/ResetPasswordPage";
import VerifyEmailPage from "@features/auth/pages/VerifyEmailPage";
import AcceptInvitationPage from "@features/invitations/pages/AcceptInvitationPage";
import DashboardPage from "@features/dashboard/pages/DashboardPage";
import WorkspacesPage from "@features/workspaces/pages/WorkspacesPage";
import WorkspaceSettingsPage from "@features/workspaces/pages/WorkspaceSettingsPage";
import ProjectsPage from "@features/projects/pages/ProjectsPage";
import ProjectTasksPage from "@features/tasks/pages/ProjectTasksPage";
import TaskDetailPage from "@features/tasks/pages/TaskDetailPage";
import NotificationsPage from "@features/notifications/pages/NotificationsPage";
import ProfilePage from "@features/users/pages/ProfilePage";
import FriendsPage from "@features/friends/pages/FriendsPage";
import MessagesPage from "@features/chat/pages/MessagesPage";
import { ChatCallProvider } from "@features/chat/context/ChatCallProvider";
import { WorkspaceProvider } from "@features/workspaces/context/WorkspaceContext";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
});

const theme = {
  token: {
    colorPrimary: "#6366f1",
    colorPrimaryHover: "#4f46e5",
    borderRadius: 8,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
  components: {
    Button: {
      primaryColor: "#ffffff",
    },
    Input: {
      paddingBlock: 9,
    },
  },
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider theme={theme}>
        <AntdApp>
          <BrowserRouter>
            <WorkspaceProvider>
            <Routes>
              {/* ── Public (redirect to /dashboard if authenticated) ── */}
              <Route element={<PublicRoute />}>
                <Route
                  path="/login"
                  element={
                    <AuthLayout title="Sign in to TaskFlow" subtitle="Welcome back! Please enter your details.">
                      <LoginPage />
                    </AuthLayout>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <AuthLayout title="Create your account" subtitle="Start managing tasks with your team.">
                      <RegisterPage />
                    </AuthLayout>
                  }
                />
                <Route
                  path="/forgot-password"
                  element={
                    <AuthLayout title="Forgot your password?" subtitle="We'll help you get back in.">
                      <ForgotPasswordPage />
                    </AuthLayout>
                  }
                />
                <Route
                  path="/reset-password"
                  element={
                    <AuthLayout title="Set a new password" subtitle="Choose a strong password for your account.">
                      <ResetPasswordPage />
                    </AuthLayout>
                  }
                />
              </Route>

              {/* ── Email verification (accessible when logged in or out) ── */}
              <Route
                path="/verify-email"
                element={
                  <AuthLayout title="Verify your email">
                    <VerifyEmailPage />
                  </AuthLayout>
                }
              />

              {/* ── Workspace invitation accept (accessible when logged in or out) ── */}
              <Route
                path="/invitations/accept"
                element={
                  <AuthLayout title="Workspace invitation">
                    <AcceptInvitationPage />
                  </AuthLayout>
                }
              />

              {/* ── Protected ── */}
              <Route element={<PrivateRoute />}>
                <Route
                  element={
                    <ChatCallProvider>
                      <AppLayout />
                    </ChatCallProvider>
                  }
                >
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/friends" element={<FriendsPage />} />
                  <Route path="/messages" element={<MessagesPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/workspaces" element={<WorkspacesPage />} />
                  <Route path="/workspaces/:workspaceId/projects" element={<ProjectsPage />} />
                  <Route
                    path="/workspaces/:workspaceId/projects/:projectId/tasks"
                    element={<ProjectTasksPage />}
                  />
                  <Route
                    path="/workspaces/:workspaceId/projects/:projectId/tasks/:taskId"
                    element={<TaskDetailPage />}
                  />
                  <Route path="/workspaces/:workspaceId/settings" element={<WorkspaceSettingsPage />} />
                </Route>
              </Route>

              {/* ── Default redirect ── */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
            </WorkspaceProvider>
          </BrowserRouter>
        </AntdApp>
      </ConfigProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
