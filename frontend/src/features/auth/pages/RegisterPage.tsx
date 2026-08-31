import { useEffect, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Form, Input, Button, Divider, Alert, Typography } from "antd";
import { UserOutlined, MailOutlined, LockOutlined, TeamOutlined } from "@ant-design/icons";
import { useRegister } from "../hooks/useRegister";
import { useAuth } from "@hooks/useAuth";
import { usePendingInvitationsByEmail } from "@features/invitations/hooks/useInvitations";
import type { RegisterPayload } from "../types/auth.types";
import { extractApiError } from "@/lib/error.util";
import { GOOGLE_AUTH_ENABLED, GOOGLE_AUTH_URL } from "../constants";

const { Text } = Typography;

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect");
  const prefilledEmail = searchParams.get("email") ?? undefined;
  const { isAuthenticated } = useAuth();
  const { mutate: register, isPending, error } = useRegister();
  const [form] = Form.useForm<RegisterPayload>();
  const watchedEmail = Form.useWatch("email", form);
  const emailForLookup = watchedEmail || prefilledEmail;
  const { data: pendingInvites } = usePendingInvitationsByEmail(emailForLookup);

  const inviteHint = useMemo(() => {
    if (!pendingInvites?.length) return null;
    if (pendingInvites.length === 1) {
      const invite = pendingInvites[0]!;
      return `${invite.invitedByName} invited you to join ${invite.workspaceName}. Create your account to accept from your dashboard.`;
    }
    return `You have ${pendingInvites.length} workspace invitations waiting. Create your account to accept them from your dashboard.`;
  }, [pendingInvites]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirect ?? "/dashboard", { replace: true });
    }
  }, [isAuthenticated, navigate, redirect]);

  const handleSubmit = (values: RegisterPayload) => {
    register(values, {
      onSuccess: () => navigate(redirect ?? "/dashboard", { replace: true }),
    });
  };

  return (
    <>
      {error && (
        <Alert
          message={extractApiError(error)}
          type="error"
          showIcon
          style={{ marginBottom: 20 }}
        />
      )}

      {inviteHint && (
        <Alert
          type="info"
          showIcon
          icon={<TeamOutlined />}
          message="Workspace invitation pending"
          description={inviteHint}
          style={{ marginBottom: 20 }}
        />
      )}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        requiredMark={false}
        size="large"
        initialValues={prefilledEmail ? { email: prefilledEmail } : undefined}
      >
        <Form.Item
          name="name"
          label="Full name"
          rules={[
            { required: true, message: "Name is required" },
            { min: 2, message: "Name must be at least 2 characters" },
          ]}
        >
          <Input prefix={<UserOutlined style={{ color: "#9ca3af" }} />} placeholder="Jane Doe" />
        </Form.Item>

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

        <Form.Item
          name="password"
          label="Password"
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
          label="Confirm password"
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
          <Input.Password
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
            Create account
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
            Sign up with Google
          </Button>
        </>
      )}

      <Text
        style={{ display: "block", textAlign: "center", marginTop: 24, color: "#6b7280", fontSize: 14 }}
      >
        Already have an account?{" "}
        <Link to="/login" style={{ color: "#6366f1", fontWeight: 600 }}>
          Sign in
        </Link>
      </Text>
    </>
  );
}
