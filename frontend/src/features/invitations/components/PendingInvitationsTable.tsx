import { Button, Popconfirm, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { DeleteOutlined, MailOutlined } from "@ant-design/icons";
import type { WorkspaceInvitation } from "../api/invitation.api";
import { useCancelInvitation, useResendInvitation } from "../hooks/useInvitations";

const roleColors: Record<string, string> = {
  ADMIN: "blue",
  MEMBER: "green",
  VIEWER: "default",
};

interface PendingInvitationsTableProps {
  workspaceId: string;
  invitations: WorkspaceInvitation[];
}

export default function PendingInvitationsTable({
  workspaceId,
  invitations,
}: PendingInvitationsTableProps) {
  const { mutate: cancelInvitation, isPending: isCancelling } = useCancelInvitation(workspaceId);
  const { mutate: resendInvitation, isPending: isResending } = useResendInvitation(workspaceId);

  const columns: ColumnsType<WorkspaceInvitation> = [
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: (role: string) => <Tag color={roleColors[role] ?? "default"}>{role}</Tag>,
    },
    {
      title: "Expires",
      dataIndex: "expiresAt",
      key: "expiresAt",
      render: (date: string) => new Date(date).toLocaleDateString(),
    },
    {
      title: "Invited by",
      key: "invitedBy",
      render: (_, record) => record.invitedBy.name,
    },
    {
      title: "",
      key: "actions",
      width: 120,
      render: (_, record) => (
        <div style={{ display: "flex", gap: 4 }}>
          <Button
            type="text"
            icon={<MailOutlined />}
            loading={isResending}
            onClick={() => resendInvitation(record.id)}
            title="Resend invitation"
          />
          <Popconfirm
            title="Cancel this invitation?"
            onConfirm={() => cancelInvitation(record.id)}
            okText="Cancel invite"
            okButtonProps={{ danger: true }}
          >
            <Button type="text" danger icon={<DeleteOutlined />} loading={isCancelling} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  if (invitations.length === 0) {
    return null;
  }

  return (
    <div style={{ marginBottom: 24 }}>
      <h4 style={{ marginBottom: 12, color: "#374151" }}>Pending invitations</h4>
      <Table rowKey="id" columns={columns} dataSource={invitations} pagination={false} size="small" scroll={{ x: "max-content" }} />
    </div>
  );
}
