import { FlagFilled } from "@ant-design/icons";
import { Tooltip } from "antd";
import type { TaskPriority } from "../types/task.types";
import { getPriorityConfig } from "../utils/task.utils";

interface TaskPriorityIconProps {
  priority: TaskPriority;
  size?: number;
  showTooltip?: boolean;
}

export default function TaskPriorityIcon({
  priority,
  size = 14,
  showTooltip = true,
}: TaskPriorityIconProps) {
  const config = getPriorityConfig(priority);
  const icon = (
    <FlagFilled style={{ color: config.color, fontSize: size, flexShrink: 0 }} />
  );

  if (!showTooltip) return icon;

  return <Tooltip title={`${config.label} priority`}>{icon}</Tooltip>;
}
