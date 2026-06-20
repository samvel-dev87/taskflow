import { CalendarOutlined } from "@ant-design/icons";
import { Tag } from "antd";
import { formatDueDate, isDueOverdue, isDueSoon } from "../utils/task.utils";

interface TaskDueDateBadgeProps {
  dueDate: string;
  compact?: boolean;
}

export default function TaskDueDateBadge({ dueDate, compact }: TaskDueDateBadgeProps) {
  const overdue = isDueOverdue(dueDate);
  const soon = isDueSoon(dueDate);

  const color = overdue ? "error" : soon ? "warning" : "default";
  const label = formatDueDate(dueDate);

  if (compact) {
    return (
      <Tag
        color={color}
        style={{
          margin: 0,
          fontSize: 11,
          lineHeight: "18px",
          padding: "0 6px",
          borderRadius: 4,
        }}
        icon={<CalendarOutlined />}
      >
        {label}
      </Tag>
    );
  }

  return (
    <Tag color={color} icon={<CalendarOutlined />} style={{ margin: 0 }}>
      {overdue ? `Overdue · ${label}` : soon ? `Due soon · ${label}` : `Due ${label}`}
    </Tag>
  );
}
