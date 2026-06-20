import { useMutation } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";
import { notification } from "antd";

export function useResendVerification() {
  return useMutation({
    mutationFn: () => authApi.resendVerification(),
    onSuccess: () => {
      notification.success({
        message: "Verification email sent",
        description: "Check your Mailtrap inbox for the new link.",
        placement: "topRight",
      });
    },
    onError: () => {
      notification.error({
        message: "Could not send verification email",
        placement: "topRight",
      });
    },
  });
}
