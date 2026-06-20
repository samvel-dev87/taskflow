import { Space, Tag, Tooltip } from "antd";
import type { TaskCategory } from "../types/task.types";
import { getCategoryConfig } from "../utils/category.utils";

interface TaskCategoryTagProps {
  category?: TaskCategory | null;
  compact?: boolean;
  showIcon?: boolean;
}

export default function TaskCategoryTag({
  category,
  compact,
  showIcon = true,
}: TaskCategoryTagProps) {
  const config = getCategoryConfig(category);

  const tag = (
    <Tag
      color={config.tagColor}
      style={{
        margin: 0,
        fontSize: compact ? 11 : 12,
        lineHeight: compact ? "18px" : "20px",
        padding: compact ? "0 6px" : "0 7px",
        borderRadius: 4,
      }}
    >
      {showIcon ? (
        <Space size={4}>
          <span style={{ fontSize: compact ? 11 : 12 }}>{config.icon}</span>
          {config.label}
        </Space>
      ) : (
        config.label
      )}
    </Tag>
  );

  if (compact) return tag;

  return <Tooltip title={`Category: ${config.label}`}>{tag}</Tooltip>;
}
