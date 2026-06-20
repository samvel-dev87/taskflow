import { Tag } from "antd";
import type { BoardColumn } from "@features/board-columns/types/board-column.types";
import BoardColumnTag from "./BoardColumnTag";

interface TaskStatusTagProps {
  column: Pick<BoardColumn, "name" | "color">;
  /** legacy prop name */
  status?: never;
}

export default function TaskStatusTag({ column }: TaskStatusTagProps) {
  if (!column?.name) {
    return <Tag>Unknown</Tag>;
  }
  return <BoardColumnTag column={column} />;
}
