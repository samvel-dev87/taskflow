import { Typography } from "antd";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import TaskAssigneeAvatar from "./TaskAssigneeAvatar";
import TaskCategoryTag from "./TaskCategoryTag";
import TaskDueDateBadge from "./TaskDueDateBadge";
import TaskPriorityIcon from "./TaskPriorityIcon";
import TaskTicketKey from "./TaskTicketKey";
import type { Task } from "../types/task.types";
import { getCategoryConfig } from "../utils/category.utils";
import { getPriorityConfig } from "../utils/task.utils";

const { Text } = Typography;

interface KanbanCardProps {
  task: Task;
  workspaceId: string;
  onClick: () => void;
  disabled?: boolean;
}

export default function KanbanCard({ task, workspaceId, onClick, disabled }: KanbanCardProps) {
  const priority = getPriorityConfig(task.priority);
  const categoryConfig = getCategoryConfig(task.category);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: "task", columnId: task.columnId },
    disabled,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
    background: "#fff",
    borderRadius: 12,
    padding: "12px 14px",
    marginBottom: 10,
    border: "1px solid #e5e7eb",
    borderLeft: `4px solid ${priority.borderColor}`,
    boxShadow: isDragging
      ? "0 10px 28px rgba(15, 23, 42, 0.14)"
      : "0 1px 2px rgba(15, 23, 42, 0.05)",
    cursor: disabled ? "pointer" : "grab",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={(e) => {
        if (isDragging) return;
        e.stopPropagation();
        onClick();
      }}
    >
      <Text
        strong
        style={{
          fontSize: 13,
          lineHeight: 1.45,
          color: "#111827",
          display: "-webkit-box",
          WebkitLineClamp: 3,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
          marginBottom: 10,
        }}
      >
        {task.title}
      </Text>

      <div style={{ marginBottom: 10 }}>
        <TaskPriorityIcon priority={task.priority} size={14} />
      </div>

      <div style={{ marginBottom: task.description || task.dueDate || task.subtaskCount > 0 ? 10 : 12 }}>
        <TaskCategoryTag category={task.category} compact />
      </div>

      {task.description && (
        <Text
          type="secondary"
          style={{
            fontSize: 12,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            marginBottom: 10,
            lineHeight: 1.45,
          }}
        >
          {task.description}
        </Text>
      )}

      {(task.dueDate || task.subtaskCount > 0) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexWrap: "wrap",
            marginBottom: 12,
          }}
        >
          {task.dueDate && <TaskDueDateBadge dueDate={task.dueDate} compact />}
          {task.subtaskCount > 0 && (
            <Text type="secondary" style={{ fontSize: 11 }}>
              {task.subtaskCount} subtask{task.subtaskCount !== 1 ? "s" : ""}
            </Text>
          )}
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          paddingTop: 10,
          borderTop: "1px solid #f3f4f6",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
          <span style={{ color: categoryConfig.color, fontSize: 13, display: "flex" }}>
            {categoryConfig.icon}
          </span>
          <TaskTicketKey
            ticketKey={task.ticketKey}
            taskId={task.id}
            workspaceId={workspaceId}
            projectId={task.projectId}
            compact
            variant="card"
          />
        </div>
        <TaskAssigneeAvatar assignee={task.assignee} />
      </div>
    </div>
  );
}
