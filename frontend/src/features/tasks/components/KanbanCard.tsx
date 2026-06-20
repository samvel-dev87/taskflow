import { Typography } from "antd";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import TaskAssigneeAvatars from "./TaskAssigneeAvatars";
import TaskCategoryTag from "./TaskCategoryTag";
import TaskDueDateBadge from "./TaskDueDateBadge";
import TaskPriorityIcon from "./TaskPriorityIcon";
import type { Task } from "../types/task.types";
import { getPriorityConfig } from "../utils/task.utils";

const { Text } = Typography;

interface KanbanCardProps {
  task: Task;
  onClick: () => void;
  disabled?: boolean;
}

export default function KanbanCard({ task, onClick, disabled }: KanbanCardProps) {
  const priority = getPriorityConfig(task.priority);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: "task", columnId: task.columnId },
    disabled,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    background: "#fff",
    borderRadius: 10,
    padding: "10px 12px 10px 10px",
    marginBottom: 8,
    border: "1px solid #e5e7eb",
    borderLeft: `3px solid ${priority.borderColor}`,
    boxShadow: isDragging ? "0 8px 24px rgba(0,0,0,0.12)" : "0 1px 2px rgba(15,23,42,0.04)",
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
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 8 }}>
        <TaskPriorityIcon priority={task.priority} size={13} />
        <Text
          strong
          style={{
            flex: 1,
            fontSize: 13,
            lineHeight: 1.45,
            color: "#111827",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {task.title}
        </Text>
      </div>

      <div style={{ marginBottom: task.description || task.dueDate ? 8 : 0 }}>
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
            lineHeight: 1.4,
          }}
        >
          {task.description}
        </Text>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {task.dueDate && <TaskDueDateBadge dueDate={task.dueDate} compact />}
        </div>
        <TaskAssigneeAvatars assignees={task.assignees} max={2} />
      </div>
    </div>
  );
}
