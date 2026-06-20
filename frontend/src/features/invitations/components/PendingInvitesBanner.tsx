import { Alert, Button, Space } from "antd";
import { TeamOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useMyInvitations, useAcceptInvitationById } from "../hooks/useInvitations";
import { extractApiError } from "@/lib/error.util";
import { useWorkspaceContext } from "@features/workspaces/context/WorkspaceContext";

export default function PendingInvitesBanner() {
  const navigate = useNavigate();
  const { setActiveWorkspace } = useWorkspaceContext();
  const { data: invitations, isLoading } = useMyInvitations();
  const { mutate: acceptInvitation, isPending, error, variables: acceptingId } =
    useAcceptInvitationById();

  if (isLoading || !invitations?.length) {
    return null;
  }

  const handleAccept = (invitationId: string): void => {
    acceptInvitation(invitationId, {
      onSuccess: (result) => {
        setActiveWorkspace({
          id: result.workspace.id,
          name: result.workspace.name,
          slug: result.workspace.slug,
          description: null,
          logoUrl: null,
          ownerId: "",
          isActive: true,
          createdAt: "",
          updatedAt: "",
        });
        navigate(`/workspaces/${result.workspace.id}/settings`);
      },
    });
  };

  if (invitations.length === 1) {
    const invitation = invitations[0]!;
    return (
      <Alert
        type="info"
        showIcon
        icon={<TeamOutlined />}
        message="You have a workspace invitation"
        description={
          <>
            <strong>{invitation.invitedBy.name}</strong> invited you to join{" "}
            <strong>{invitation.workspace.name}</strong> as a{" "}
            <strong>{invitation.role.toLowerCase()}</strong>.
            {error && (
              <div style={{ marginTop: 8, color: "#ef4444" }}>{extractApiError(error)}</div>
            )}
          </>
        }
        action={
          <Button
            type="primary"
            loading={isPending && acceptingId === invitation.id}
            onClick={() => handleAccept(invitation.id)}
          >
            Accept invitation
          </Button>
        }
        style={{ marginBottom: 24, borderRadius: 8 }}
      />
    );
  }

  return (
    <Alert
      type="info"
      showIcon
      icon={<TeamOutlined />}
      message={`You have ${invitations.length} workspace invitations`}
      description={
        <Space direction="vertical" style={{ width: "100%" }}>
          {invitations.map((invitation) => (
            <div
              key={invitation.id}
              className="responsive-card-row"
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}
            >
              <span>
                Join <strong>{invitation.workspace.name}</strong> as{" "}
                <strong>{invitation.role.toLowerCase()}</strong> — invited by{" "}
                {invitation.invitedBy.name}
              </span>
              <Button
                type="primary"
                size="small"
                loading={isPending && acceptingId === invitation.id}
                onClick={() => handleAccept(invitation.id)}
              >
                Accept
              </Button>
            </div>
          ))}
          {error && <div style={{ color: "#ef4444" }}>{extractApiError(error)}</div>}
        </Space>
      }
      style={{ marginBottom: 24, borderRadius: 8 }}
    />
  );
}
