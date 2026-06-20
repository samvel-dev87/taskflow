import type { ReactNode } from "react";
import {
  BugOutlined,
  CheckSquareOutlined,
  RocketOutlined,
  ThunderboltOutlined,
  ToolOutlined,
} from "@ant-design/icons";
import type { TaskCategory } from "../types/task.types";

export interface CategoryConfig {
  label: string;
  color: string;
  tagColor: string;
  icon: ReactNode;
}

export const CATEGORY_CONFIG: Record<TaskCategory, CategoryConfig> = {
  BUG: { label: "Bug", color: "#ef4444", tagColor: "red", icon: <BugOutlined /> },
  FEATURE: { label: "Feature", color: "#8b5cf6", tagColor: "purple", icon: <RocketOutlined /> },
  IMPROVEMENT: {
    label: "Improvement",
    color: "#3b82f6",
    tagColor: "blue",
    icon: <ThunderboltOutlined />,
  },
  TASK: { label: "Task", color: "#64748b", tagColor: "default", icon: <CheckSquareOutlined /> },
  CHORE: { label: "Chore", color: "#d97706", tagColor: "gold", icon: <ToolOutlined /> },
};

export function getCategoryConfig(category: TaskCategory | undefined | null): CategoryConfig {
  if (category && category in CATEGORY_CONFIG) {
    return CATEGORY_CONFIG[category];
  }
  return CATEGORY_CONFIG.TASK;
}
