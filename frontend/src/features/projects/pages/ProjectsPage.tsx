import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Button, Col, Empty, Input, Row, Spin, Switch, Typography } from "antd";
import { ArrowLeftOutlined, PlusOutlined, SearchOutlined, SettingOutlined } from "@ant-design/icons";
import { useWorkspace } from "@features/workspaces/hooks/useWorkspaces";
import { useProjects } from "../hooks/useProjects";
import ProjectCard from "../components/ProjectCard";
import CreateProjectModal from "../components/CreateProjectModal";
import EditProjectModal from "../components/EditProjectModal";
import type { Project } from "../types/project.types";

const { Title, Text } = Typography;

export default function ProjectsPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [search, setSearch] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);

  const { data: workspace, isLoading: wsLoading, error: wsError } = useWorkspace(workspaceId);
  const { data: projects, isLoading } = useProjects(workspaceId, {
    search: search || undefined,
    includeArchived,
  });

  const canManage = workspace?.currentUserRole === "OWNER" || workspace?.currentUserRole === "ADMIN";

  if (wsLoading) {
    return (
      <div style={{ textAlign: "center", padding: 60 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (wsError || !workspace) {
    return (
      <Alert
        type="error"
        message="Workspace not found or access denied"
        action={<Link to="/workspaces"><Button>Back to workspaces</Button></Link>}
      />
    );
  }

  return (
    <div>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => window.history.back()}
        style={{ marginBottom: 16, paddingLeft: 0 }}
      >
        Back
      </Button>

      <div
        className="page-header-row"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 24,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0 }}>
            {workspace.name} — Projects
          </Title>
          <Text style={{ color: "#6b7280" }}>
            Organize tasks into projects within this workspace.
          </Text>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link to={`/workspaces/${workspaceId}/settings`}>
            <Button icon={<SettingOutlined />}>Settings</Button>
          </Link>
          {canManage && (
            <Button type="primary" icon={<PlusOutlined />} size="large" onClick={() => setCreateOpen(true)}>
              New project
            </Button>
          )}
        </div>
      </div>

      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap", alignItems: "center" }}>
        <Input
        prefix={<SearchOutlined style={{ color: "#9ca3af" }} />}
        placeholder="Search projects..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="projects-search-input"
        style={{ maxWidth: 360, flex: "1 1 240px" }}
        allowClear
      />
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
          <Switch checked={includeArchived} onChange={setIncludeArchived} size="small" />
          <Text style={{ color: "#6b7280" }}>Show archived</Text>
        </label>
      </div>

      {isLoading ? (
        <div style={{ textAlign: "center", padding: 60 }}>
          <Spin size="large" />
        </div>
      ) : !projects?.items.length ? (
        <Empty description={includeArchived ? "No projects found" : "No active projects yet"} style={{ padding: "60px 0" }}>
          {canManage && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
              Create your first project
            </Button>
          )}
        </Empty>
      ) : (
        <Row gutter={[16, 16]}>
          {projects.items.map((project) => (
            <Col xs={24} sm={12} lg={8} xl={6} key={project.id}>
              <ProjectCard
                workspaceId={workspace.id}
                project={project}
                canManage={canManage}
                onEdit={(p) => setEditProject(p)}
              />
            </Col>
          ))}
        </Row>
      )}

      {workspaceId && (
        <>
          <CreateProjectModal workspaceId={workspaceId} open={createOpen} onClose={() => setCreateOpen(false)} />
          <EditProjectModal
            workspaceId={workspaceId}
            project={editProject}
            open={!!editProject}
            onClose={() => setEditProject(null)}
          />
        </>
      )}
    </div>
  );
}
