import { useEffect } from "react";
import {
  Button,
  DatePicker,
  Divider,
  Drawer,
  Form,
  Input,
  Popconfirm,
  Select,
  Space,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { useBreakpoint } from "@hooks/useBreakpoint";
import {
  useDeleteTask,
  useTaskAssignees,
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
import TaskAssigneeAvatars from "./TaskAssigneeAvatars";
import TaskCategoryTag from "./TaskCategoryTag";
import TaskDueDateBadge from "./TaskDueDateBadge";
import TaskPriorityIcon from "./TaskPriorityIcon";
import TaskPriorityTag from "./TaskPriorityTag";
import TaskStatusTag from "./TaskStatusTag";
import TaskCommentThread from "@features/comments/components/TaskCommentThread";
import TaskAttachmentList from "@features/attachments/components/TaskAttachmentList";
import UserAvatar from "@features/users/components/UserAvatar";
import { usePresence } from "@features/presence/context/PresenceProvider";
import { extractApiError } from "@/lib/error.util";
import { getCategoryConfig } from "../utils/category.utils";
import { getPriorityConfig } from "../utils/task.utils";

const { Text } = Typography;

interface TaskDetailDrawerProps {
  task: Task | null;
  workspaceId: string;
  projectId: string;
  members: WorkspaceMember[];
  canWrite: boolean;
  open: boolean;
  onClose: () => void;
}

type FormValues = UpdateTaskPayload & { dueDate?: dayjs.Dayjs | null };

export default function TaskDetailDrawer({
  task,
  workspaceId,
  projectId,
  members,
  canWrite,
  open,
  onClose,
}: TaskDetailDrawerProps) {
  const { isMobile } = useBreakpoint();
  const { isOnline } = usePresence();
  const [form] = Form.useForm<FormValues>();
  const { data: boardColumns } = useBoardColumns(workspaceId, projectId);
  const { mutate: updateTask, isPending, error } = useUpdateTask(workspaceId, projectId);
  const { mutate: updateColumn, isPending: isUpdatingColumn } = useUpdateTaskColumn(
    workspaceId,
    projectId,
  );
  const { mutate: deleteTask, isPending: isDeleting } = useDeleteTask(workspaceId, projectId);
  const { addAssignee, removeAssignee } = useTaskAssignees(workspaceId, projectId);

  useEffect(() => {
    if (task && open) {
      form.setFieldsValue({
        title: task.title,
        description: task.description ?? "",
        priority: task.priority,
        category: task.category ?? "TASK",
        dueDate: task.dueDate ? dayjs(task.dueDate) : null,
      });
    }
  }, [task, open, form]);

  if (!task) return null;

  const priorityConfig = getPriorityConfig(task.priority);

  const handleSave = (values: FormValues): void => {
    updateTask(
      {
        taskId: task.id,
        title: values.title,
        description: values.description || null,
        priority: values.priority,
        category: values.category,
        dueDate: values.dueDate ? values.dueDate.toISOString() : null,
      },
      { onSuccess: () => onClose() },
    );
  };

  const handleColumnChange = (columnId: string): void => {
    updateColumn({ taskId: task.id, columnId });
  };

  const handleDelete = (): void => {
    deleteTask(task.id, { onSuccess: () => onClose() });
  };

  const assignedIds = task.assignees.map((a) => a.userId);
  const availableMembers = members.filter((m) => !assignedIds.includes(m.userId));

  return (
    <Drawer
      title={null}
      open={open}
      onClose={onClose}
      width={isMobile ? "100%" : 520}
      styles={{ body: { paddingTop: 16 } }}
      extra={
        canWrite ? (
          <Space>
            <Popconfirm title="Delete this task?" onConfirm={handleDelete} okText="Delete" okButtonProps={{ danger: true }}>
              <Button danger loading={isDeleting}>
                Delete
              </Button>
            </Popconfirm>
            <Button type="primary" onClick={() => form.submit()} loading={isPending}>
              Save
            </Button>
          </Space>
        ) : null
      }
    >
      <div
        style={{
          borderLeft: `4px solid ${priorityConfig.borderColor}`,
          paddingLeft: 14,
          marginBottom: 20,
        }}
      >
        <Text type="secondary" style={{ fontSize: 12 }}>
          {canWrite ? "Edit task" : "Task details"}
        </Text>
        <div style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.35, marginTop: 4, marginBottom: 12 }}>
          {task.title}
        </div>
        <Space wrap size={[8, 8]}>
          <TaskCategoryTag category={task.category} />
          <TaskStatusTag column={task.column} />
          <TaskPriorityTag priority={task.priority} />
          {task.dueDate && <TaskDueDateBadge dueDate={task.dueDate} />}
          {task.assignees.length > 0 && <TaskAssigneeAvatars assignees={task.assignees} max={4} />}
        </Space>
      </div>

      {error && (
        <div style={{ marginBottom: 16, color: "#ef4444", fontSize: 14 }}>{extractApiError(error)}</div>
      )}

      <Form form={form} layout="vertical" onFinish={handleSave} disabled={!canWrite} requiredMark={false}>
        <Form.Item name="title" label="Title" rules={[{ required: true, message: "Title required" }]}>
          <Input size="large" />
        </Form.Item>

        <Form.Item name="description" label="Description">
          <Input.TextArea rows={4} maxLength={5000} showCount placeholder="Add details, links, or notes..." />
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

        <Form.Item name="dueDate" label="Due date" style={{ marginBottom: 0 }}>
          <DatePicker style={{ width: "100%" }} />
        </Form.Item>
      </Form>

      <Divider style={{ margin: "24px 0 16px" }} />

      <div>
        <Text strong style={{ display: "block", marginBottom: 12 }}>
          Assignees
        </Text>
        <Space direction="vertical" style={{ width: "100%" }} size={8}>
          {task.assignees.length === 0 && (
            <Text type="secondary" style={{ fontSize: 13 }}>
              No one assigned yet
            </Text>
          )}
          {task.assignees.map((assignee) => (
            <div
              key={assignee.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "8px 10px",
                background: "#f9fafb",
                borderRadius: 8,
              }}
            >
              <Space>
                <UserAvatar
                  name={assignee.user.name}
                  avatarUrl={assignee.user.avatarUrl}
                  isOnline={isOnline(assignee.userId)}
                />
                <span>{assignee.user.name}</span>
              </Space>
              {canWrite && (
                <Button
                  type="link"
                  size="small"
                  danger
                  onClick={() => removeAssignee.mutate({ taskId: task.id, userId: assignee.userId })}
                >
                  Remove
                </Button>
              )}
            </div>
          ))}
          {canWrite && availableMembers.length > 0 && (
            <Select
              placeholder="Add assignee..."
              style={{ width: "100%" }}
              value={null}
              options={availableMembers.map((m) => ({
                value: m.userId,
                label: m.user.name,
              }))}
              optionRender={(option) => {
                const member = availableMembers.find((m) => m.userId === option.value);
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
              onChange={(userId) => addAssignee.mutate({ taskId: task.id, userId })}
            />
          )}
        </Space>
      </div>

      <Divider style={{ margin: "24px 0 16px" }} />

      <TaskCommentThread taskId={task.id} />

      <Divider style={{ margin: "24px 0 16px" }} />

      <TaskAttachmentList taskId={task.id} canWrite={canWrite} />
    </Drawer>
  );
}
