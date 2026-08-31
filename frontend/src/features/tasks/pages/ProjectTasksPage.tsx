import { useCallback, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Alert, Button, Spin, Table, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { ArrowLeftOutlined, PlusOutlined, SettingOutlined } from "@ant-design/icons";
import { useAuth } from "@/hooks/useAuth";
import { useBreakpoint } from "@hooks/useBreakpoint";
import { useBoardColumns } from "@features/board-columns/hooks/useBoardColumns";
import BoardSettingsModal from "@features/board-columns/components/BoardSettingsModal";
import { useProject } from "@features/projects/hooks/useProjects";
import { useWorkspace, useWorkspaceMembers } from "@features/workspaces/hooks/useWorkspaces";
import { useMoveTask, useTasks } from "../hooks/useTasks";
import { useProjectTasksSocket } from "../hooks/useProjectTasksSocket";
import CreateTaskModal from "../components/CreateTaskModal";
import TaskDetailDrawer from "../components/TaskDetailDrawer";
import TaskFiltersBar, { type AssigneeFilter, type ViewMode } from "../components/TaskFiltersBar";
import TaskAssigneeAvatar from "../components/TaskAssigneeAvatar";
import TaskDueDateBadge from "../components/TaskDueDateBadge";
import TaskCategoryTag from "../components/TaskCategoryTag";
import TaskPriorityIcon from "../components/TaskPriorityIcon";
import TaskPriorityTag from "../components/TaskPriorityTag";
import TaskStatusTag from "../components/TaskStatusTag";
import TaskTitleRow from "../components/TaskTitleRow";
import KanbanBoard from "../components/KanbanBoard";
import type { Task, TaskCategory, TaskPriority } from "../types/task.types";

const { Title, Text } = Typography;

export default function ProjectTasksPage() {
  const { workspaceId, projectId } = useParams<{ workspaceId: string; projectId: string }>();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { isMobile } = useBreakpoint();
  const [search, setSearch] = useState("");
  const [columnFilter, setColumnFilter] = useState<string | undefined>();
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | undefined>();
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | undefined>();
  const [assigneeFilter, setAssigneeFilter] = useState<AssigneeFilter | undefined>(() =>
    searchParams.get("assignee") === "me" ? "me" : undefined,
  );
  const [includeArchived, setIncludeArchived] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    searchParams.get("view") === "list" ? "list" : "board",
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [boardSettingsOpen, setBoardSettingsOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const assigneeId = assigneeFilter === "me" ? user?.id : assigneeFilter;

  const { data: workspace, isLoading: wsLoading } = useWorkspace(workspaceId);
  const { data: project, isLoading: projectLoading } = useProject(workspaceId, projectId);
  const { data: members } = useWorkspaceMembers(workspaceId);
  const { data: boardColumns, isLoading: columnsLoading } = useBoardColumns(workspaceId, projectId);
  const { data: tasks, isLoading: tasksLoading } = useTasks(workspaceId, projectId, {
    search: search || undefined,
    columnId: viewMode === "list" ? columnFilter : undefined,
    priority: priorityFilter,
    category: categoryFilter,
    assigneeId,
    includeArchived,
    limit: viewMode === "board" ? 200 : 50,
  });
  const { mutate: moveTask } = useMoveTask(workspaceId!, projectId!);
  useProjectTasksSocket(workspaceId, projectId);

  const drawerTask = useMemo(() => {
    if (!selectedTask) return null;
    return tasks?.items.find((t) => t.id === selectedTask.id) ?? selectedTask;
  }, [selectedTask, tasks?.items]);

  const handleMoveTask = useCallback(
    (taskId: string, columnId: string, index: number) => {
      moveTask({ taskId, columnId, index });
    },
    [moveTask],
  );

  const hasActiveFilters = Boolean(
    search ||
      priorityFilter ||
      categoryFilter ||
      assigneeFilter ||
      includeArchived ||
      (viewMode === "list" && columnFilter),
  );

  const clearFilters = useCallback(() => {
    setSearch("");
    setColumnFilter(undefined);
    setPriorityFilter(undefined);
    setCategoryFilter(undefined);
    setAssigneeFilter(undefined);
    setIncludeArchived(false);
  }, []);

  const canWrite =
    workspace?.currentUserRole === "OWNER" ||
    workspace?.currentUserRole === "ADMIN" ||
    workspace?.currentUserRole === "MEMBER";

  const canManageBoard =
    workspace?.currentUserRole === "OWNER" || workspace?.currentUserRole === "ADMIN";

  if (wsLoading || projectLoading) {
    return (
      <div style={{ textAlign: "center", padding: 60 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!workspace || !project) {
    return (
      <Alert
        type="error"
        message="Project not found or access denied"
        action={
          <Link to="/workspaces">
            <Button>Back to workspaces</Button>
          </Link>
        }
      />
    );
  }

  const columnOptions =
    boardColumns?.map((c) => ({ value: c.id, label: c.name, color: c.color })) ?? [];

  const columns: ColumnsType<Task> = [
    {
      title: "Task",
      dataIndex: "title",
      key: "title",
      render: (title: string, record) => (
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <TaskPriorityIcon priority={record.priority} size={15} />
          <TaskTitleRow
            ticketKey={record.ticketKey}
            taskId={record.id}
            workspaceId={workspaceId!}
            projectId={projectId!}
            title={title}
            compact
            description={record.description}
          />
        </div>
      ),
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      width: 120,
      render: (category: TaskCategory) => <TaskCategoryTag category={category} compact />,
    },
    {
      title: "Column",
      key: "column",
      width: 130,
      render: (_, record) => <TaskStatusTag column={record.column} />,
    },
    {
      title: "Priority",
      dataIndex: "priority",
      key: "priorityLabel",
      width: 110,
      render: (priority: TaskPriority) => <TaskPriorityTag priority={priority} />,
    },
    {
      title: "Assignee",
      key: "assignee",
      width: 80,
      render: (_, record) => <TaskAssigneeAvatar assignee={record.assignee} />,
    },
    {
      title: "Due",
      dataIndex: "dueDate",
      key: "dueDate",
      width: 130,
      render: (date: string | null) =>
        date ? <TaskDueDateBadge dueDate={date} compact /> : <Text type="secondary">—</Text>,
    },
  ];

  return (
    <div>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        style={{ marginBottom: 16, paddingLeft: 0 }}
      >
        <Link to={`/workspaces/${workspaceId}/projects`} style={{ color: "inherit" }}>
          Back to projects
        </Link>
      </Button>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 20,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0 }}>
            {project.name}
          </Title>
          <Text style={{ color: "#6b7280" }}>
            {project.keyPrefix} · {workspace.name} · {tasks?.items.length ?? 0} task
            {(tasks?.items.length ?? 0) !== 1 ? "s" : ""}
            {hasActiveFilters ? " (filtered)" : ""}
          </Text>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {canManageBoard && viewMode === "board" && (
            <Button icon={<SettingOutlined />} onClick={() => setBoardSettingsOpen(true)}>
              Configure board
            </Button>
          )}
          {canWrite && (
            <Button type="primary" icon={<PlusOutlined />} size="large" onClick={() => setCreateOpen(true)}>
              New task
            </Button>
          )}
        </div>
      </div>

      <TaskFiltersBar
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        search={search}
        onSearchChange={setSearch}
        priorityFilter={priorityFilter}
        onPriorityFilterChange={setPriorityFilter}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        assigneeFilter={assigneeFilter}
        onAssigneeFilterChange={setAssigneeFilter}
        includeArchived={includeArchived}
        onIncludeArchivedChange={setIncludeArchived}
        members={members ?? []}
        showColumnFilter={viewMode === "list"}
        columnFilter={columnFilter}
        onColumnFilterChange={setColumnFilter}
        columnOptions={columnOptions}
        onClearFilters={clearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {viewMode === "board" ? (
        tasksLoading ? (
          <div style={{ textAlign: "center", padding: 60 }}>
            <Spin />
          </div>
        ) : (
          <KanbanBoard
            workspaceId={workspaceId!}
            tasks={tasks?.items ?? []}
            boardColumns={boardColumns ?? []}
            columnsLoading={columnsLoading}
            canWrite={canWrite}
            onTaskClick={setSelectedTask}
            onMove={handleMoveTask}
          />
        )
      ) : (
        <Table
          rowKey="id"
          columns={columns}
          dataSource={tasks?.items ?? []}
          loading={tasksLoading}
          pagination={false}
          scroll={{ x: isMobile ? 800 : undefined }}
          onRow={(record) => ({
            onClick: () => setSelectedTask(record),
            style: { cursor: "pointer" },
          })}
          locale={{ emptyText: canWrite ? "No tasks match your filters." : "No tasks yet." }}
          style={{ background: "#fff", borderRadius: 12, border: "1px solid #e5e7eb" }}
        />
      )}

      {workspaceId && projectId && (
        <>
          <CreateTaskModal
            workspaceId={workspaceId}
            projectId={projectId}
            members={members ?? []}
            open={createOpen}
            onClose={() => setCreateOpen(false)}
          />
          <TaskDetailDrawer
            task={drawerTask}
            workspaceId={workspaceId}
            projectId={projectId}
            members={members ?? []}
            canWrite={canWrite}
            open={!!selectedTask}
            onClose={() => setSelectedTask(null)}
          />
          {canManageBoard && (
            <BoardSettingsModal
              workspaceId={workspaceId}
              projectId={projectId}
              open={boardSettingsOpen}
              onClose={() => setBoardSettingsOpen(false)}
            />
          )}
        </>
      )}
    </div>
  );
}
