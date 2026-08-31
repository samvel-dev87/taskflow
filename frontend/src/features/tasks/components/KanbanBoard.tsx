import { useCallback, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Spin, Typography } from "antd";
import type { BoardColumn } from "@features/board-columns/types/board-column.types";
import KanbanColumn from "./KanbanColumn";
import TaskPriorityIcon from "./TaskPriorityIcon";
import TaskCategoryTag from "./TaskCategoryTag";
import TaskAssigneeAvatar from "./TaskAssigneeAvatar";
import TaskTicketKey from "./TaskTicketKey";
import type { Task } from "../types/task.types";
import { getCategoryConfig } from "../utils/category.utils";

const { Text } = Typography;

type ColumnTasks = Record<string, Task[]>;

function groupByColumn(tasks: Task[], boardColumns: BoardColumn[]): ColumnTasks {
  const columns = boardColumns.reduce((acc, col) => {
    acc[col.id] = [];
    return acc;
  }, {} as ColumnTasks);

  for (const task of tasks) {
    const key = task.columnId in columns ? task.columnId : task.column?.id;
    if (key && columns[key]) {
      columns[key].push(task);
    }
  }

  for (const col of boardColumns) {
    columns[col.id]?.sort((a, b) => a.position - b.position);
  }

  return columns;
}

function cloneColumns(columns: ColumnTasks, boardColumns: BoardColumn[]): ColumnTasks {
  return Object.fromEntries(boardColumns.map((col) => [col.id, [...(columns[col.id] ?? [])]]));
}

function findContainer(
  id: string,
  columns: ColumnTasks,
  boardColumns: BoardColumn[],
): string | null {
  if (boardColumns.some((c) => c.id === id)) return id;
  for (const col of boardColumns) {
    if (columns[col.id]?.some((t) => t.id === id)) return col.id;
  }
  return null;
}

interface KanbanBoardProps {
  tasks: Task[];
  boardColumns: BoardColumn[];
  workspaceId: string;
  columnsLoading?: boolean;
  canWrite: boolean;
  onTaskClick: (task: Task) => void;
  onMove: (taskId: string, columnId: string, index: number) => void;
}

export default function KanbanBoard({
  tasks,
  boardColumns,
  workspaceId,
  columnsLoading,
  canWrite,
  onTaskClick,
  onMove,
}: KanbanBoardProps) {
  const baseColumns = useMemo(
    () => groupByColumn(tasks, boardColumns),
    [tasks, boardColumns],
  );
  const [dragColumns, setDragColumns] = useState<ColumnTasks | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  const columns = dragColumns ?? baseColumns;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const taskMap = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const task = taskMap.get(String(event.active.id));
      if (!task) return;
      setActiveTask(task);
      setDragColumns(cloneColumns(baseColumns, boardColumns));
    },
    [taskMap, baseColumns, boardColumns],
  );

  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      const { active, over } = event;
      if (!over) return;

      const activeId = String(active.id);
      const overId = String(over.id);

      setDragColumns((prev) => {
        if (!prev) return prev;

        const activeContainer = findContainer(activeId, prev, boardColumns);
        const overContainer = findContainer(overId, prev, boardColumns);

        if (!activeContainer || !overContainer || activeContainer === overContainer) return prev;

        const next = cloneColumns(prev, boardColumns);
        const activeItems = next[activeContainer]!;
        const overItems = next[overContainer]!;
        const activeIndex = activeItems.findIndex((t) => t.id === activeId);
        if (activeIndex === -1) return prev;

        const [moved] = activeItems.splice(activeIndex, 1);
        if (!moved) return prev;

        const targetColumn = boardColumns.find((c) => c.id === overContainer);
        const updatedTask = {
          ...moved,
          columnId: overContainer,
          column: targetColumn ?? moved.column,
        };
        const overIndex = overItems.findIndex((t) => t.id === overId);
        if (overIndex >= 0) {
          overItems.splice(overIndex, 0, updatedTask);
        } else {
          overItems.push(updatedTask);
        }

        return next;
      });
    },
    [boardColumns],
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveTask(null);

      if (!over || !canWrite || !dragColumns) {
        setDragColumns(null);
        return;
      }

      const activeId = String(active.id);
      const overId = String(over.id);
      const next = cloneColumns(dragColumns, boardColumns);

      const activeContainer = findContainer(activeId, next, boardColumns);
      const overContainer = findContainer(overId, next, boardColumns);

      if (!activeContainer || !overContainer) {
        setDragColumns(null);
        return;
      }

      if (activeContainer === overContainer) {
        const items = next[activeContainer]!;
        const oldIndex = items.findIndex((t) => t.id === activeId);
        let newIndex = items.findIndex((t) => t.id === overId);
        if (newIndex === -1 && boardColumns.some((c) => c.id === overId)) {
          newIndex = items.length - 1;
        }

        if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
          next[activeContainer] = arrayMove(items, oldIndex, newIndex);
        }
      }

      const finalContainer = findContainer(activeId, next, boardColumns) ?? overContainer;
      const finalIndex = next[finalContainer]!.findIndex((t) => t.id === activeId);

      const originalTask = tasks.find((t) => t.id === activeId);
      const originalIndex =
        originalTask != null
          ? (baseColumns[originalTask.columnId] ?? []).findIndex((t) => t.id === activeId)
          : -1;

      const changed =
        originalTask != null &&
        finalIndex >= 0 &&
        (originalTask.columnId !== finalContainer || originalIndex !== finalIndex);

      setDragColumns(null);

      if (changed) {
        onMoveRef.current(activeId, finalContainer, finalIndex);
      }
    },
    [canWrite, dragColumns, tasks, baseColumns, boardColumns],
  );

  const handleDragCancel = useCallback(() => {
    setActiveTask(null);
    setDragColumns(null);
  }, []);

  if (columnsLoading) {
    return (
      <div style={{ textAlign: "center", padding: 60 }}>
        <Spin />
      </div>
    );
  }

  if (boardColumns.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: 40, color: "#6b7280" }}>
        No board columns configured for this project.
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div
        style={{
          display: "flex",
          gap: 16,
          overflowX: "auto",
          paddingBottom: 12,
          alignItems: "stretch",
          minHeight: 420,
        }}
      >
        {boardColumns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            tasks={columns[column.id] ?? []}
            workspaceId={workspaceId}
            onTaskClick={onTaskClick}
            canWrite={canWrite}
          />
        ))}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div
            style={{
              background: "#fff",
              borderRadius: 10,
              padding: "12px 14px",
              border: "1px solid #6366f1",
              boxShadow: "0 12px 32px rgba(0,0,0,0.18)",
              width: 280,
              cursor: "grabbing",
            }}
          >
            <Text
              strong
              style={{
                fontSize: 13,
                lineHeight: 1.45,
                color: "#111827",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                marginBottom: 8,
              }}
            >
              {activeTask.title}
            </Text>
            <div style={{ marginBottom: 8 }}>
              <TaskPriorityIcon priority={activeTask.priority} />
            </div>
            <div style={{ marginBottom: 8 }}>
              <TaskCategoryTag category={activeTask.category} compact />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                paddingTop: 8,
                borderTop: "1px solid #f3f4f6",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span
                  style={{
                    color: getCategoryConfig(activeTask.category).color,
                    fontSize: 13,
                    display: "flex",
                  }}
                >
                  {getCategoryConfig(activeTask.category).icon}
                </span>
                <TaskTicketKey
                  ticketKey={activeTask.ticketKey}
                  taskId={activeTask.id}
                  workspaceId={workspaceId}
                  projectId={activeTask.projectId}
                  compact
                  variant="card"
                />
              </div>
              <TaskAssigneeAvatar assignee={activeTask.assignee} />
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
