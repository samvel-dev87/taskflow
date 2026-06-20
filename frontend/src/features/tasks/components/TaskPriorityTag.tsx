import { Space, Tag } from "antd";
import type { TaskPriority } from "../types/task.types";
import { TASK_PRIORITIES } from "../types/task.types";
import TaskPriorityIcon from "./TaskPriorityIcon";

interface TaskPriorityTagProps {
  priority: TaskPriority;
  showIcon?: boolean;
}

export default function TaskPriorityTag({ priority, showIcon = true }: TaskPriorityTagProps) {
  const config = TASK_PRIORITIES.find((p) => p.value === priority);

  return (
    <Tag color={config?.color ?? "default"} style={{ margin: 0 }}>
      {showIcon ? (
        <Space size={4}>
          <TaskPriorityIcon priority={priority} size={12} showTooltip={false} />
          {config?.label ?? priority}
        </Space>
      ) : (
        config?.label ?? priority
      )}
    </Tag>
  );
}
