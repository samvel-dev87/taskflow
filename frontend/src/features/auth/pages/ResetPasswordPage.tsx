import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Form, Input, Button, Alert, Typography } from "antd";
import { LockOutlined } from "@ant-design/icons";
import { useResetPassword } from "../hooks/useResetPassword";
import { extractApiError } from "@/lib/error.util";
import { notification } from "antd";

const { Text } = Typography;

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") ?? "";
  const { mutate: resetPassword, isPending, error } = useResetPassword();

  useEffect(() => {
    if (!token) navigate("/forgot-password", { replace: true });
  }, [token, navigate]);

  const handleSubmit = (values: { password: string }) => {
    resetPassword(
      { token, password: values.password },
      {
        onSuccess: () => {
          notification.success({
            message: "Password reset successfully",
            description: "You can now sign in with your new password.",
            placement: "topRight",
          });
          navigate("/login", { replace: true });
        },
      },
    );
  };

  return (
    <>
      <Text style={{ display: "block", color: "#6b7280", marginBottom: 24, fontSize: 14 }}>
        Choose a new password for your account.
      </Text>

      {error && (
        <Alert
          message={extractApiError(error)}
          type="error"
          showIcon
          style={{ marginBottom: 20 }}
        />
      )}

      <Form layout="vertical" onFinish={handleSubmit} requiredMark={false} size="large">
        <Form.Item
          name="password"
          label="New password"
          rules={[
            { required: true, message: "Password is required" },
            { min: 8, message: "At least 8 characters" },
            {
              pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
              message: "Must include uppercase, lowercase, and a number",
            },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined style={{ color: "#9ca3af" }} />}
            placeholder="Min. 8 characters"
          />
        </Form.Item>

        <Form.Item
          name="confirmPassword"
          label="Confirm new password"
          dependencies={["password"]}
          rules={[
            { required: true, message: "Please confirm your password" },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue("password") === value) return Promise.resolve();
                return Promise.reject(new Error("Passwords do not match"));
              },
            }),
          ]}
        >
          <Input.Password prefix={<LockOutlined style={{ color: "#9ca3af" }} />} placeholder="••••••••" />
        </Form.Item>

        <Form.Item style={{ marginBottom: 12 }}>
          <Button
            type="primary"
            htmlType="submit"
            loading={isPending}
            block
            style={{ height: 44, fontWeight: 600 }}
          >
            Reset password
          </Button>
        </Form.Item>
      </Form>

      <Link
        to="/login"
        style={{ display: "block", textAlign: "center", color: "#6b7280", fontSize: 14, marginTop: 8 }}
      >
        Back to sign in
      </Link>
    </>
  );
}
