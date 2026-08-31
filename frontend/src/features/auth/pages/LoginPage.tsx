import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Form, Input, Button, Divider, Alert, Typography } from "antd";
import { MailOutlined, LockOutlined } from "@ant-design/icons";
import { useLogin } from "../hooks/useLogin";
import { useAuth } from "@hooks/useAuth";
import type { LoginPayload } from "../types/auth.types";
import { extractApiError } from "@/lib/error.util";
import { GOOGLE_AUTH_ENABLED, GOOGLE_AUTH_URL } from "../constants";

const { Text } = Typography;

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const { mutate: login, isPending, error } = useLogin();

  useEffect(() => {
    if (isAuthenticated) navigate("/dashboard", { replace: true });
  }, [isAuthenticated, navigate]);

  const handleSubmit = (values: LoginPayload) => {
    login(values, { onSuccess: () => navigate("/dashboard", { replace: true }) });
  };

  const oauthError = searchParams.get("error");

  return (
    <>
      {GOOGLE_AUTH_ENABLED && oauthError && (
        <Alert
          message="Google sign-in failed. Please try again."
          type="error"
          showIcon
          closable
          style={{ marginBottom: 20 }}
        />
      )}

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
          name="email"
          label="Email address"
          rules={[
            { required: true, message: "Email is required" },
            { type: "email", message: "Enter a valid email" },
          ]}
        >
          <Input prefix={<MailOutlined style={{ color: "#9ca3af" }} />} placeholder="you@example.com" />
        </Form.Item>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <label htmlFor="login-password" style={{ fontSize: 14, color: "rgba(0, 0, 0, 0.88)" }}>
            Password
          </label>
          <Link
            to="/forgot-password"
            style={{ fontSize: 13, color: "#6366f1", fontWeight: 500 }}
          >
            Forgot password?
          </Link>
        </div>

        <Form.Item
          name="password"
          rules={[{ required: true, message: "Password is required" }]}
        >
          <Input.Password
            id="login-password"
            prefix={<LockOutlined style={{ color: "#9ca3af" }} />}
            placeholder="••••••••"
          />
        </Form.Item>

        <Form.Item style={{ marginBottom: 12 }}>
          <Button
            type="primary"
            htmlType="submit"
            loading={isPending}
            block
            style={{ height: 44, fontWeight: 600 }}
          >
            Sign in
          </Button>
        </Form.Item>
      </Form>

      {GOOGLE_AUTH_ENABLED && (
        <>
          <Divider style={{ color: "#9ca3af", fontSize: 13 }}>or continue with</Divider>

          <Button
            block
            size="large"
            icon={
              <img
                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                alt="Google"
                width={18}
                height={18}
              />
            }
            href={GOOGLE_AUTH_URL}
            style={{ height: 44, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontWeight: 500 }}
          >
            Sign in with Google
          </Button>
        </>
      )}

      <Text
        style={{ display: "block", textAlign: "center", marginTop: 24, color: "#6b7280", fontSize: 14 }}
      >
        Don&apos;t have an account?{" "}
        <Link to="/register" style={{ color: "#6366f1", fontWeight: 600 }}>
          Sign up
        </Link>
      </Text>
    </>
  );
}
