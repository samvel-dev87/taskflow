import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Button, Result, Spin, Typography } from "antd";
import { useAuth } from "@hooks/useAuth";
import { useInvitationPreview } from "../hooks/useInvitations";
import { invitationApi } from "../api/invitation.api";
import { extractApiError } from "@/lib/error.util";

const { Text } = Typography;

type Status = "loading" | "accepting" | "success" | "error" | "auth_required";

export default function AcceptInvitationPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { data: preview, isLoading: previewLoading, error: previewError } = useInvitationPreview(token);
  const [status, setStatus] = useState<Status>("loading");
  const [acceptError, setAcceptError] = useState<unknown>(null);
  const acceptStarted = useRef(false);

  useEffect(() => {
    if (!token) {
      setStatus("error");
      return;
    }

    if (authLoading || previewLoading) {
      setStatus("loading");
      return;
    }

    if (previewError || !preview) {
      setStatus("error");
      return;
    }

    if (preview.isAccepted) {
      setStatus("success");
      return;
    }

    if (preview.isExpired) {
      setStatus("error");
      return;
    }

    if (!isAuthenticated) {
      setStatus("auth_required");
      return;
    }

    if (user?.email.toLowerCase() !== preview.email.toLowerCase()) {
      setStatus("error");
      return;
    }

    const sessionKey = `invite-accept:${token}`;
    if (sessionStorage.getItem(sessionKey) === "done") {
      setStatus("success");
      return;
    }

    if (acceptStarted.current) return;
    acceptStarted.current = true;
    setStatus("accepting");

    invitationApi
      .accept(token)
      .then(() => {
        sessionStorage.setItem(sessionKey, "done");
        setStatus("success");
      })
      .catch((err) => {
        setAcceptError(err);
        setStatus("error");
      });
  }, [token, authLoading, previewLoading, previewError, preview, isAuthenticated, user]);

  if (status === "loading" || status === "accepting") {
    return (
      <div style={{ textAlign: "center", padding: "40px 0" }}>
        <Spin size="large" />
        <p style={{ marginTop: 16, color: "#6b7280" }}>
          {status === "accepting" ? "Joining workspace…" : "Loading invitation…"}
        </p>
      </div>
    );
  }

  if (status === "auth_required" && preview) {
    const redirect = encodeURIComponent(`/invitations/accept?token=${token}`);
    return (
      <div style={{ padding: "8px 0" }}>
        <Alert
          type="info"
          showIcon
          message={`You've been invited to join ${preview.workspace.name}`}
          description={
            <div>
              <Text>
                <strong>{preview.invitedBy.name}</strong> invited you as a{" "}
                <strong>{preview.role.toLowerCase()}</strong>. Sign in or create an account with{" "}
                <strong>{preview.email}</strong> to accept.
              </Text>
              <div style={{ marginTop: 20, display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                <Link to={`/login?redirect=${redirect}`}>
                  <Button type="primary" style={{ fontWeight: 600 }}>
                    Sign in
                  </Button>
                </Link>
                <Link to={`/register?redirect=${redirect}&email=${encodeURIComponent(preview.email)}`}>
                  <Button style={{ fontWeight: 600 }}>Create account</Button>
                </Link>
              </div>
            </div>
          }
        />
      </div>
    );
  }

  if (status === "success") {
    const workspaceName = preview?.workspace.name ?? "the workspace";
    return (
      <Result
        status="success"
        title="You're in!"
        subTitle={`You've joined ${workspaceName}. You can now collaborate with your team.`}
        extra={
          <Button
            type="primary"
            style={{ fontWeight: 600 }}
            onClick={() => navigate(preview ? `/workspaces/${preview.workspace.id}/settings` : "/workspaces")}
          >
            Go to workspace
          </Button>
        }
        style={{ padding: "24px 0 0" }}
      />
    );
  }

  const errorMessage =
    acceptError
      ? extractApiError(acceptError)
      : preview?.isExpired
        ? "This invitation has expired. Ask a workspace admin to send a new one."
        : isAuthenticated && preview && user?.email.toLowerCase() !== preview.email.toLowerCase()
          ? `This invitation was sent to ${preview.email}. Please sign in with that email address.`
          : "This invitation link is invalid or has already been used.";

  return (
    <Result
      status="error"
      title="Unable to accept invitation"
      subTitle={errorMessage}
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
