import { useMutation } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";
import type { ForgotPasswordPayload } from "../types/auth.types";

export function useForgotPassword() {
  return useMutation({
    mutationFn: (payload: ForgotPasswordPayload) => authApi.forgotPassword(payload),
  });
}
