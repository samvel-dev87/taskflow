import { Tag } from "antd";
import type { BoardColumn } from "@features/board-columns/types/board-column.types";

interface BoardColumnTagProps {
  column: Pick<BoardColumn, "name" | "color">;
}

export default function BoardColumnTag({ column }: BoardColumnTagProps) {
  return (
    <Tag
      style={{
        margin: 0,
        borderColor: column.color,
        color: column.color,
        background: `${column.color}14`,
      }}
    >
      {column.name}
    </Tag>
  );
}
