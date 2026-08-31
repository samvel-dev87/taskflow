import { Typography } from "antd";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useBreakpoint } from "@hooks/useBreakpoint";
import type { BoardColumn } from "@features/board-columns/types/board-column.types";
import KanbanCard from "./KanbanCard";
import type { Task } from "../types/task.types";

const { Text } = Typography;

function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "");
  if (normalized.length !== 6) return `rgba(99, 102, 241, ${alpha})`;
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface KanbanColumnProps {
  column: BoardColumn;
  tasks: Task[];
  workspaceId: string;
  onTaskClick: (task: Task) => void;
  canWrite: boolean;
}

export default function KanbanColumn({
  column,
  tasks,
  workspaceId,
  onTaskClick,
  canWrite,
}: KanbanColumnProps) {
  const { isMobile } = useBreakpoint();
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const headerBg = hexToRgba(column.color, 0.12);

  return (
    <div
      style={{
        flex: isMobile ? "0 0 280px" : "1 1 260px",
        minWidth: isMobile ? 280 : 260,
        maxWidth: isMobile ? 300 : 340,
        display: "flex",
        flexDirection: "column",
        background: isOver ? hexToRgba(column.color, 0.08) : "#fafafa",
        borderRadius: 12,
        border: isOver ? `2px dashed ${column.color}` : "1px solid #e5e7eb",
        transition: "background 0.15s, border 0.15s",
        maxHeight: isMobile ? "calc(100dvh - 320px)" : "calc(100dvh - 260px)",
      }}
    >
      <div
        style={{
          padding: "12px 14px",
          borderBottom: "1px solid #e5e7eb",
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: headerBg,
          borderTopLeftRadius: 12,
          borderTopRightRadius: 12,
          position: "sticky",
          top: 0,
          zIndex: 1,
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: column.color,
            flexShrink: 0,
          }}
        />
        <Text strong style={{ flex: 1, fontSize: 13 }}>
          {column.name}
        </Text>
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: column.color,
            background: "#fff",
            borderRadius: 999,
            padding: "2px 8px",
            minWidth: 24,
            textAlign: "center",
          }}
        >
          {tasks.length}
        </span>
      </div>

      <div
        ref={setNodeRef}
        style={{
          flex: 1,
          padding: 10,
          minHeight: 140,
          overflowY: "auto",
        }}
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <KanbanCard
              key={task.id}
              task={task}
              workspaceId={workspaceId}
              onClick={() => onTaskClick(task)}
              disabled={!canWrite}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div
            style={{
              textAlign: "center",
              padding: "24px 12px",
              border: "1px dashed #d1d5db",
              borderRadius: 8,
              background: "#fff",
            }}
          >
            <Text type="secondary" style={{ fontSize: 12 }}>
              {canWrite ? "Drop tasks here" : "No tasks"}
            </Text>
          </div>
        )}
      </div>
    </div>
  );
}
