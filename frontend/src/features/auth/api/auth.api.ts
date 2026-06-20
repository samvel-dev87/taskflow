import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";
import type {
  AuthResponse,
  AuthUser,
  ForgotPasswordPayload,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
} from "../types/auth.types";

export const authApi = {
  register(payload: RegisterPayload): Promise<ApiSuccessResponse<AuthResponse>> {
    return apiClient
      .post<ApiSuccessResponse<AuthResponse>>("/auth/register", payload)
      .then((r) => r.data);
  },

  login(payload: LoginPayload): Promise<ApiSuccessResponse<AuthResponse>> {
    return apiClient
      .post<ApiSuccessResponse<AuthResponse>>("/auth/login", payload)
      .then((r) => r.data);
  },

  logout(): Promise<void> {
    return apiClient.post("/auth/logout").then(() => undefined);
  },

  getMe(): Promise<AuthUser> {
    return apiClient
      .get<ApiSuccessResponse<AuthResponse>>("/auth/me")
      .then((r) => r.data.data.user);
  },

  verifyEmail(token: string): Promise<void> {
    return apiClient
      .get("/auth/verify-email", { params: { token } })
      .then(() => undefined);
  },

  resendVerification(): Promise<void> {
    return apiClient.post("/auth/resend-verification").then(() => undefined);
  },

  forgotPassword(payload: ForgotPasswordPayload): Promise<void> {
    return apiClient.post("/auth/forgot-password", payload).then(() => undefined);
  },

  resetPassword(payload: ResetPasswordPayload): Promise<void> {
    return apiClient.post("/auth/reset-password", payload).then(() => undefined);
  },
};
