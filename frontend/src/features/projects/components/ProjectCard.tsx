import { Card, Tag, Typography } from "antd";
import { CheckSquareOutlined, EditOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import type { Project } from "../types/project.types";

const { Text, Title, Paragraph } = Typography;

interface ProjectCardProps {
  workspaceId: string;
  project: Project;
  canManage?: boolean;
  onEdit?: (project: Project) => void;
}

export default function ProjectCard({ workspaceId, project, canManage, onEdit }: ProjectCardProps) {
  const navigate = useNavigate();
  const accent = project.color ?? "#6366f1";
  const boardPath = `/workspaces/${workspaceId}/projects/${project.id}/tasks`;

  return (
    <Card
      hoverable
      onClick={() => navigate(boardPath)}
      style={{ borderRadius: 12, border: "1px solid #e5e7eb", height: "100%", cursor: "pointer" }}
      styles={{ body: { padding: 20 } }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            background: accent,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontSize: 18,
            fontWeight: 700,
          }}
        >
          {project.name.charAt(0).toUpperCase()}
        </div>
        {project.isArchived && <Tag>Archived</Tag>}
      </div>

      <Title level={5} style={{ margin: "0 0 4px" }}>
        {project.name}
      </Title>
      <Text
        type="secondary"
        style={{
          fontSize: 12,
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
          fontWeight: 600,
        }}
      >
        {project.keyPrefix}
      </Text>

      {project.description && (
        <Paragraph
          style={{ marginTop: 8, color: "#6b7280", fontSize: 13, marginBottom: 0 }}
          ellipsis={{ rows: 2 }}
        >
          {project.description}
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
          <CheckSquareOutlined /> {project.taskCount ?? 0} task{(project.taskCount ?? 0) !== 1 ? "s" : ""}
        </Text>
        {canManage && onEdit && (
          <Text
            style={{ fontSize: 13, color: "#6366f1", cursor: "pointer" }}
            onClick={(e) => {
              e.stopPropagation();
              onEdit(project);
            }}
          >
            <EditOutlined /> Manage
          </Text>
        )}
      </div>
    </Card>
  );
}
