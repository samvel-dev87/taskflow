import { Card, Tag, Typography } from "antd";
import { TeamOutlined, SettingOutlined, FolderOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import type { Workspace } from "../types/workspace.types";

const { Text, Title, Paragraph } = Typography;

const roleColors: Record<string, string> = {
  OWNER: "purple",
  ADMIN: "blue",
  MEMBER: "green",
  VIEWER: "default",
};

interface WorkspaceCardProps {
  workspace: Workspace;
}

export default function WorkspaceCard({ workspace }: WorkspaceCardProps) {
  return (
    <Card
      hoverable
      style={{ borderRadius: 12, border: "1px solid #e5e7eb", height: "100%" }}
      styles={{ body: { padding: 20 } }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontSize: 18,
            fontWeight: 700,
          }}
        >
          {workspace.name.charAt(0).toUpperCase()}
        </div>
        {workspace.currentUserRole && (
          <Tag color={roleColors[workspace.currentUserRole]}>{workspace.currentUserRole}</Tag>
        )}
      </div>

      <Title level={5} style={{ margin: "0 0 4px" }}>
        {workspace.name}
      </Title>
      <Text type="secondary" style={{ fontSize: 12 }}>
        /{workspace.slug}
      </Text>

      {workspace.description && (
        <Paragraph
          style={{ marginTop: 12, color: "#6b7280", fontSize: 13, marginBottom: 0 }}
          ellipsis={{ rows: 2 }}
        >
          {workspace.description}
        </Paragraph>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 16,
          paddingTop: 16,
          borderTop: "1px solid #f3f4f6",
        }}
      >
        <Text style={{ fontSize: 13, color: "#6b7280" }}>
          <TeamOutlined /> {workspace.memberCount ?? 1} member{(workspace.memberCount ?? 1) !== 1 ? "s" : ""}
        </Text>
        <div style={{ display: "flex", gap: 12 }}>
          <Link to={`/workspaces/${workspace.id}/projects`} style={{ fontSize: 13, color: "#6366f1" }}>
            <FolderOutlined /> Projects
          </Link>
          <Link to={`/workspaces/${workspace.id}/settings`} style={{ fontSize: 13, color: "#6366f1" }}>
            <SettingOutlined /> Settings
          </Link>
        </div>
      </div>
    </Card>
  );
}
