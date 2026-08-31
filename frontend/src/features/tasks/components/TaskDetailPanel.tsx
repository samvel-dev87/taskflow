import { useEffect, useState } from "react";
import {
  Button,
  DatePicker,
  Divider,
  Form,
  Input,
  Popconfirm,
  Select,
  Space,
  Typography,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import { useBreakpoint } from "@hooks/useBreakpoint";
import {
  useDeleteTask,
  useUpdateTask,
  useUpdateTaskColumn,
} from "../hooks/useTasks";
import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  type Task,
  type UpdateTaskPayload,
} from "../types/task.types";
import { useBoardColumns } from "@features/board-columns/hooks/useBoardColumns";
import type { WorkspaceMember } from "@features/workspaces/types/workspace.types";
import TaskAssigneeAvatar from "./TaskAssigneeAvatar";
import CreateTaskModal from "./CreateTaskModal";
import TaskDetailHeader from "./TaskDetailHeader";
import TaskPriorityIcon from "./TaskPriorityIcon";
import TaskStatusTag from "./TaskStatusTag";
import TaskTitleRow from "./TaskTitleRow";
import TaskCommentThread from "@features/comments/components/TaskCommentThread";
import TaskAttachmentList from "@features/attachments/components/TaskAttachmentList";
import UserAvatar from "@features/users/components/UserAvatar";
import { usePresence } from "@features/presence/context/PresenceProvider";
import { extractApiError } from "@/lib/error.util";
import { getCategoryConfig } from "../utils/category.utils";
import { getTaskPath } from "../utils/task-path.util";

const { Text } = Typography;

type FormValues = UpdateTaskPayload & { dueDate?: dayjs.Dayjs | null };

interface TaskDetailPanelProps {
  task: Task;
  workspaceId: string;
  projectId: string;
  members: WorkspaceMember[];
  canWrite: boolean;
  variant?: "drawer" | "page";
  onDeleted?: () => void;
  onSaved?: () => void;
  onTicketNavigate?: () => void;
}

export default function TaskDetailPanel({
  task,
  workspaceId,
  projectId,
  members,
  canWrite,
  variant = "drawer",
  onDeleted,
  onSaved,
  onTicketNavigate,
}: TaskDetailPanelProps) {
  const navigate = useNavigate();
  const { isMobile } = useBreakpoint();
  const { isOnline } = usePresence();
  const [form] = Form.useForm<FormValues>();
  const [createSubtaskOpen, setCreateSubtaskOpen] = useState(false);
  const { data: boardColumns } = useBoardColumns(workspaceId, projectId);
  const { mutate: updateTask, isPending, error } = useUpdateTask(workspaceId, projectId);
  const { mutate: updateColumn, isPending: isUpdatingColumn } = useUpdateTaskColumn(
    workspaceId,
    projectId,
  );
  const { mutate: deleteTask, isPending: isDeleting } = useDeleteTask(workspaceId, projectId);

  useEffect(() => {
    form.setFieldsValue({
      title: task.title,
      description: task.description ?? "",
      priority: task.priority,
      category: task.category ?? "TASK",
      dueDate: task.dueDate ? dayjs(task.dueDate) : null,
      assigneeId: task.assigneeId,
    });
  }, [task, form]);

  const handleSave = (values: FormValues): void => {
    updateTask(
      {
        taskId: task.id,
        title: values.title,
        description: values.description || null,
        priority: values.priority,
        category: values.category,
        dueDate: values.dueDate ? values.dueDate.toISOString() : null,
        assigneeId: values.assigneeId ?? null,
      },
      { onSuccess: () => onSaved?.() },
    );
  };

  const handleColumnChange = (columnId: string): void => {
    updateColumn({ taskId: task.id, columnId });
  };

  const handleDelete = (): void => {
    deleteTask(task.id, { onSuccess: () => onDeleted?.() });
  };

  const handleAssigneeChange = (assigneeId: string | null): void => {
    updateTask({ taskId: task.id, assigneeId });
  };

  const openTask = (nextTaskId: string): void => {
    navigate(getTaskPath(workspaceId, projectId, nextTaskId));
    onTicketNavigate?.();
  };

  const actionBar = canWrite ? (
    <div
      style={{
        display: "flex",
        justifyContent: "flex-end",
        gap: 8,
        marginBottom: 20,
      }}
    >
      <Popconfirm
        title="Delete this task?"
        onConfirm={handleDelete}
        okText="Delete"
        okButtonProps={{ danger: true }}
      >
        <Button danger loading={isDeleting}>
          Delete
        </Button>
      </Popconfirm>
      <Button type="primary" onClick={() => form.submit()} loading={isPending}>
        Save
      </Button>
    </div>
  ) : null;

  return (
    <>
      {task.parentTask && (
        <div style={{ marginBottom: 12 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Subtask of{" "}
            <Button
              type="link"
              size="small"
              style={{ padding: 0, height: "auto" }}
              onClick={() => openTask(task.parentTask!.id)}
            >
              {task.parentTask.title}
            </Button>
          </Text>
        </div>
      )}

      <TaskDetailHeader
        task={task}
        workspaceId={workspaceId}
        projectId={projectId}
        variant={variant}
        showTicketKey={variant === "page"}
        onTicketNavigate={onTicketNavigate}
      />

      {actionBar}

      {error && (
        <div style={{ marginBottom: 16, color: "#ef4444", fontSize: 14 }}>{extractApiError(error)}</div>
      )}

      <Form form={form} layout="vertical" onFinish={handleSave} disabled={!canWrite} requiredMark={false}>
        <Form.Item name="title" label="Title" rules={[{ required: true, message: "Title required" }]}>
          <Input size="large" />
        </Form.Item>

        <Form.Item name="description" label="Description">
          <Input.TextArea rows={variant === "page" ? 6 : 4} maxLength={5000} showCount placeholder="Add details, links, or notes..." />
        </Form.Item>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr 1fr",
            gap: 12,
          }}
        >
          <Form.Item label="Column" style={{ marginBottom: 12 }}>
            <Select
              value={task.columnId}
              disabled={!canWrite}
              loading={isUpdatingColumn}
              options={(boardColumns ?? []).map((c) => ({
                value: c.id,
                label: (
                  <Space>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: c.color,
                        display: "inline-block",
                      }}
                    />
                    {c.name}
                  </Space>
                ),
              }))}
              onChange={handleColumnChange}
            />
          </Form.Item>

          <Form.Item name="priority" label="Priority" style={{ marginBottom: 12 }}>
            <Select
              options={TASK_PRIORITIES.map((p) => ({
                value: p.value,
                label: (
                  <Space>
                    <TaskPriorityIcon priority={p.value} showTooltip={false} />
                    {p.label}
                  </Space>
                ),
              }))}
            />
          </Form.Item>

          <Form.Item name="category" label="Category" style={{ marginBottom: 12 }}>
            <Select
              options={TASK_CATEGORIES.map((c) => ({
                value: c.value,
                label: (
                  <Space>
                    <span style={{ color: getCategoryConfig(c.value).color }}>
                      {getCategoryConfig(c.value).icon}
                    </span>
                    {c.label}
                  </Space>
                ),
              }))}
            />
          </Form.Item>
        </div>

        <Form.Item name="dueDate" label="Due date" style={{ marginBottom: 12 }}>
          <DatePicker style={{ width: "100%" }} />
        </Form.Item>

        <Form.Item name="assigneeId" label="Assignee">
          <Select
            allowClear
            placeholder="Unassigned"
            disabled={!canWrite}
            options={members.map((m) => ({
              value: m.userId,
              label: m.user.name,
            }))}
            optionRender={(option) => {
              const member = members.find((m) => m.userId === option.value);
              if (!member) return option.label;
              return (
                <Space>
                  <UserAvatar
                    name={member.user.name}
                    avatarUrl={member.user.avatarUrl}
                    isOnline={isOnline(member.userId)}
                  />
                  {member.user.name}
                </Space>
              );
            }}
            onChange={(value) => handleAssigneeChange(value ?? null)}
          />
        </Form.Item>
      </Form>

      {!task.parentTaskId && (
        <>
          <Divider style={{ margin: "24px 0 16px" }} />
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <Text strong>
                Subtasks
                {task.subtaskCount > 0 && (
                  <Text type="secondary" style={{ marginLeft: 6, fontWeight: 400 }}>
                    ({task.subtasks?.length ?? task.subtaskCount})
                  </Text>
                )}
              </Text>
              {canWrite && (
                <Button
                  type="link"
                  icon={<PlusOutlined />}
                  onClick={() => setCreateSubtaskOpen(true)}
                  style={{ padding: 0 }}
                >
                  Add subtask
                </Button>
              )}
            </div>

            {!task.subtasks?.length ? (
              <Text type="secondary" style={{ fontSize: 13 }}>
                No subtasks yet
              </Text>
            ) : (
              <Space direction="vertical" style={{ width: "100%" }} size={8}>
                {task.subtasks.map((subtask) => (
                  <div
                    key={subtask.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openTask(subtask.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openTask(subtask.id);
                      }
                    }}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "12px 14px",
                      background: "#f9fafb",
                      borderRadius: 10,
                      cursor: "pointer",
                      border: "1px solid #e5e7eb",
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <TaskTitleRow
                        ticketKey={subtask.ticketKey}
                        taskId={subtask.id}
                        workspaceId={workspaceId}
                        projectId={projectId}
                        title={subtask.title}
                        compact
                        strong={false}
                        onTicketNavigate={onTicketNavigate}
                      />
                      <div style={{ marginTop: 6 }}>
                        <TaskStatusTag column={subtask.column} />
                      </div>
                    </div>
                    <TaskAssigneeAvatar assignee={subtask.assignee} />
                  </div>
                ))}
              </Space>
            )}
          </div>
        </>
      )}

      <Divider style={{ margin: "24px 0 16px" }} />

      <TaskCommentThread taskId={task.id} />

      <Divider style={{ margin: "24px 0 16px" }} />

      <TaskAttachmentList taskId={task.id} canWrite={canWrite} />

      <CreateTaskModal
        workspaceId={workspaceId}
        projectId={projectId}
        members={members}
        open={createSubtaskOpen}
        onClose={() => setCreateSubtaskOpen(false)}
        parentTaskId={task.id}
        parentTaskTitle={task.title}
        defaultColumnId={task.columnId}
      />
    </>
  );
}
