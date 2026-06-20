import { Select, Table, Button, Popconfirm, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { DeleteOutlined } from "@ant-design/icons";
import UserAvatar from "@features/users/components/UserAvatar";
import { usePresence } from "@features/presence/context/PresenceProvider";
import type { WorkspaceMember, WorkspaceRole } from "../types/workspace.types";
import {
  useRemoveMember,
  useUpdateMemberRole,
} from "../hooks/useWorkspaceMembers";

const roleOptions: { value: WorkspaceRole; label: string }[] = [
  { value: "ADMIN", label: "Admin" },
  { value: "MEMBER", label: "Member" },
  { value: "VIEWER", label: "Viewer" },
];

const roleColors: Record<WorkspaceRole, string> = {
  OWNER: "purple",
  ADMIN: "blue",
  MEMBER: "green",
  VIEWER: "default",
};

interface MembersTableProps {
  workspaceId: string;
  members: WorkspaceMember[];
  currentUserRole?: WorkspaceRole;
  currentUserId?: string;
}

export default function MembersTable({
  workspaceId,
  members,
  currentUserRole,
  currentUserId,
}: MembersTableProps) {
  const { isOnline } = usePresence();
  const { mutate: updateRole, isPending: isUpdating } = useUpdateMemberRole(workspaceId);
  const { mutate: removeMember, isPending: isRemoving } = useRemoveMember(workspaceId);

  const canManage = currentUserRole === "OWNER" || currentUserRole === "ADMIN";
  const isOwner = currentUserRole === "OWNER";

  const columns: ColumnsType<WorkspaceMember> = [
    {
      title: "Member",
      key: "member",
      render: (_, record) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <UserAvatar
            name={record.user.name}
            avatarUrl={record.user.avatarUrl}
            isOnline={isOnline(record.userId)}
          />
          <div>
            <div style={{ fontWeight: 500 }}>{record.user.name}</div>
            <div style={{ fontSize: 12, color: "#6b7280" }}>{record.user.email}</div>
          </div>
        </div>
      ),
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: (role: WorkspaceRole, record) => {
        if (!canManage || role === "OWNER" || (!isOwner && (role === "ADMIN" || record.userId === currentUserId))) {
          return <Tag color={roleColors[role]}>{role}</Tag>;
        }

        return (
          <Select
            value={role}
            style={{ width: 120 }}
            loading={isUpdating}
            options={roleOptions}
            onChange={(newRole) => updateRole({ userId: record.userId, role: newRole })}
          />
        );
      },
    },
    {
      title: "Joined",
      dataIndex: "joinedAt",
      key: "joinedAt",
      render: (date: string) => new Date(date).toLocaleDateString(),
    },
    {
      title: "",
      key: "actions",
      width: 60,
      render: (_, record) => {
        if (!canManage || record.role === "OWNER") return null;
        if (currentUserRole === "ADMIN" && record.role === "ADMIN") return null;
        if (record.userId === currentUserId) return null;

        return (
          <Popconfirm
            title="Remove this member?"
            onConfirm={() => removeMember(record.userId)}
            okText="Remove"
            okButtonProps={{ danger: true }}
          >
            <Button type="text" danger icon={<DeleteOutlined />} loading={isRemoving} />
          </Popconfirm>
        );
      },
    },
  ];

  return <Table rowKey="id" columns={columns} dataSource={members} pagination={false} scroll={{ x: "max-content" }} />;
}
