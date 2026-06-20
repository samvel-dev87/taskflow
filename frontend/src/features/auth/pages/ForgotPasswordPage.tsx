import { useState } from "react";
import { Link } from "react-router-dom";
import { Form, Input, Button, Alert, Typography, Result } from "antd";
import { MailOutlined, ArrowLeftOutlined } from "@ant-design/icons";
import { useForgotPassword } from "../hooks/useForgotPassword";
import type { ForgotPasswordPayload } from "../types/auth.types";
import { extractApiError } from "@/lib/error.util";

const { Text } = Typography;

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const { mutate: forgotPassword, isPending, error } = useForgotPassword();

  const handleSubmit = (values: ForgotPasswordPayload) => {
    forgotPassword(values, { onSuccess: () => setSubmitted(true) });
  };

  if (submitted) {
    return (
      <Result
        icon={<MailOutlined style={{ fontSize: 48, color: "#6366f1" }} />}
        title="Check your inbox"
        subTitle="If an account exists for this email, you'll receive a password reset link shortly."
        extra={
          <Link to="/login">
            <Button type="primary" style={{ fontWeight: 600 }}>
              Back to sign in
            </Button>
          </Link>
        }
        style={{ padding: "24px 0 0" }}
      />
    );
  }

  return (
    <>
      <Text style={{ display: "block", color: "#6b7280", marginBottom: 24, fontSize: 14 }}>
        Enter the email address associated with your account and we&apos;ll send you a link to reset
        your password.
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
          name="email"
          label="Email address"
          rules={[
            { required: true, message: "Email is required" },
            { type: "email", message: "Enter a valid email" },
          ]}
        >
          <Input prefix={<MailOutlined style={{ color: "#9ca3af" }} />} placeholder="you@example.com" />
        </Form.Item>

        <Form.Item style={{ marginBottom: 12 }}>
          <Button
            type="primary"
            htmlType="submit"
            loading={isPending}
            block
            style={{ height: 44, fontWeight: 600 }}
          >
            Send reset link
          </Button>
        </Form.Item>
      </Form>

      <Link
        to="/login"
        style={{ display: "flex", alignItems: "center", gap: 6, color: "#6b7280", fontSize: 14, marginTop: 8 }}
      >
        <ArrowLeftOutlined /> Back to sign in
      </Link>
    </>
  );
}
