import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Result, Button, Spin } from "antd";
import { authApi } from "../api/auth.api";

type Status = "loading" | "success" | "error";

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [status, setStatus] = useState<Status>("loading");
  const verifyStarted = useRef(false);

  useEffect(() => {
    if (!token) {
      setStatus("error");
      return;
    }

    // Prevent duplicate API calls within the same page session
    const sessionKey = `verify:${token}`;
    if (sessionStorage.getItem(sessionKey) === "done") {
      setStatus("success");
      return;
    }

    if (verifyStarted.current) return;
    verifyStarted.current = true;

    authApi
      .verifyEmail(token)
      .then(() => {
        sessionStorage.setItem(sessionKey, "done");
        setStatus("success");
      })
      .catch(() => setStatus("error"));
  }, [token]);

  if (status === "loading") {
    return (
      <div style={{ textAlign: "center", padding: "40px 0" }}>
        <Spin size="large" />
        <p style={{ marginTop: 16, color: "#6b7280" }}>Verifying your email address…</p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <Result
        status="success"
        title="Email verified!"
        subTitle="Your email address has been verified. You're all set to use TaskFlow."
        extra={
          <Link to="/dashboard">
            <Button type="primary" style={{ fontWeight: 600 }}>
              Go to Dashboard
            </Button>
          </Link>
        }
        style={{ padding: "24px 0 0" }}
      />
    );
  }

  return (
    <Result
      status="error"
      title="Verification failed"
      subTitle="This verification link is invalid or has expired. Log in and use “Resend verification email” on your dashboard."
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
