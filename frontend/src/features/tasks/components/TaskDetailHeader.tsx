import { Space, Typography } from "antd";
import TaskAssigneeAvatar from "./TaskAssigneeAvatar";
import TaskCategoryTag from "./TaskCategoryTag";
import TaskDueDateBadge from "./TaskDueDateBadge";
import TaskPriorityTag from "./TaskPriorityTag";
import TaskStatusTag from "./TaskStatusTag";
import TaskTicketKey from "./TaskTicketKey";
import type { Task } from "../types/task.types";
import { getPriorityConfig } from "../utils/task.utils";

const { Title } = Typography;

interface TaskDetailHeaderProps {
  task: Task;
  workspaceId: string;
  projectId: string;
  variant?: "drawer" | "page";
  showTicketKey?: boolean;
  onTicketNavigate?: () => void;
}

export default function TaskDetailHeader({
  task,
  workspaceId,
  projectId,
  variant = "drawer",
  showTicketKey,
  onTicketNavigate,
}: TaskDetailHeaderProps) {
  const priorityConfig = getPriorityConfig(task.priority);
  const isPage = variant === "page";
  const displayTicketKey = showTicketKey ?? isPage;

  return (
    <div
      style={{
        borderLeft: `4px solid ${priorityConfig.borderColor}`,
        paddingLeft: isPage ? 18 : 14,
        marginBottom: isPage ? 28 : 20,
      }}
    >
      {displayTicketKey && (
        <div style={{ marginBottom: isPage ? 10 : 8 }}>
          <TaskTicketKey
            ticketKey={task.ticketKey}
            taskId={task.id}
            workspaceId={workspaceId}
            projectId={projectId}
            variant={isPage ? "page" : "header"}
            disableLink={isPage}
            onNavigate={onTicketNavigate}
          />
        </div>
      )}

      <Title level={isPage ? 2 : 4} style={{ margin: "0 0 14px", lineHeight: 1.3 }}>
        {task.title}
      </Title>

      <Space wrap size={[8, 8]}>
        <TaskCategoryTag category={task.category} />
        <TaskStatusTag column={task.column} />
        <TaskPriorityTag priority={task.priority} />
        {task.dueDate && <TaskDueDateBadge dueDate={task.dueDate} />}
        <TaskAssigneeAvatar assignee={task.assignee} />
      </Space>
    </div>
  );
}
