import { Link, useNavigate, useParams } from "react-router-dom";
import { Alert, Button, Spin, Typography } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useWorkspace, useWorkspaceMembers } from "@features/workspaces/hooks/useWorkspaces";
import { useProject } from "@features/projects/hooks/useProjects";
import { useTask } from "../hooks/useTasks";
import TaskDetailPanel from "../components/TaskDetailPanel";

const { Text } = Typography;

export default function TaskDetailPage() {
  const navigate = useNavigate();
  const { workspaceId, projectId, taskId } = useParams<{
    workspaceId: string;
    projectId: string;
    taskId: string;
  }>();

  const { data: workspace, isLoading: wsLoading } = useWorkspace(workspaceId);
  const { data: project, isLoading: projectLoading } = useProject(workspaceId, projectId);
  const { data: task, isLoading: taskLoading, error } = useTask(taskId);
  const { data: members } = useWorkspaceMembers(workspaceId);

  const canWrite =
    workspace?.currentUserRole === "OWNER" ||
    workspace?.currentUserRole === "ADMIN" ||
    workspace?.currentUserRole === "MEMBER";

  if (wsLoading || projectLoading || taskLoading) {
    return (
      <div style={{ textAlign: "center", padding: 60 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!workspace || !project || !task || error) {
    return (
      <Alert
        type="error"
        message="Task not found or access denied"
        action={
          workspaceId && projectId ? (
            <Link to={`/workspaces/${workspaceId}/projects/${projectId}/tasks`}>
              <Button>Back to board</Button>
            </Link>
          ) : (
            <Link to="/workspaces">
              <Button>Back to workspaces</Button>
            </Link>
          )
        }
      />
    );
  }

  return (
    <div style={{ maxWidth: 920, margin: "0 auto" }}>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        style={{ marginBottom: 16, paddingLeft: 0 }}
        onClick={() => navigate(`/workspaces/${workspaceId}/projects/${projectId}/tasks`)}
      >
        Back to {project.name}
      </Button>

      <Text type="secondary" style={{ display: "block", marginBottom: 20, fontSize: 13 }}>
        {project.keyPrefix} · {workspace.name} · {project.name}
      </Text>

      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          border: "1px solid #e5e7eb",
          boxShadow: "0 1px 3px rgba(15, 23, 42, 0.06)",
          padding: "28px 28px 32px",
        }}
      >
        <TaskDetailPanel
          task={task}
          workspaceId={workspaceId!}
          projectId={projectId!}
          members={members ?? []}
          canWrite={canWrite}
          variant="page"
          onDeleted={() => navigate(`/workspaces/${workspaceId}/projects/${projectId}/tasks`)}
        />
      </div>
    </div>
  );
}
