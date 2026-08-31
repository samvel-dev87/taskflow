import { DatePicker, Form, Input, Modal, Select, Space } from "antd";
import dayjs from "dayjs";
import { useBreakpoint } from "@hooks/useBreakpoint";
import { useBoardColumns } from "@features/board-columns/hooks/useBoardColumns";
import UserAvatar from "@features/users/components/UserAvatar";
import { usePresence } from "@features/presence/context/PresenceProvider";
import { useCreateTask } from "../hooks/useTasks";
import { TASK_CATEGORIES, TASK_PRIORITIES, type CreateTaskPayload } from "../types/task.types";
import { getCategoryConfig } from "../utils/category.utils";
import type { WorkspaceMember } from "@features/workspaces/types/workspace.types";
import { extractApiError } from "@/lib/error.util";

interface CreateTaskModalProps {
  workspaceId: string;
  projectId: string;
  members: WorkspaceMember[];
  open: boolean;
  onClose: () => void;
  parentTaskId?: string;
  parentTaskTitle?: string;
  defaultColumnId?: string;
}

type FormValues = CreateTaskPayload & { dueDate?: dayjs.Dayjs };

export default function CreateTaskModal({
  workspaceId,
  projectId,
  members,
  open,
  onClose,
  parentTaskId,
  parentTaskTitle,
  defaultColumnId,
}: CreateTaskModalProps) {
  const { isMobile } = useBreakpoint();
  const { isOnline } = usePresence();
  const [form] = Form.useForm<FormValues>();
  const { data: boardColumns } = useBoardColumns(workspaceId, projectId);
  const { mutate: createTask, isPending, error, reset } = useCreateTask(workspaceId, projectId);

  const initialColumnId = defaultColumnId ?? boardColumns?.[0]?.id;

  const handleClose = (): void => {
    form.resetFields();
    reset();
    onClose();
  };

  const handleSubmit = (values: FormValues): void => {
    createTask(
      {
        title: values.title,
        description: values.description,
        columnId: values.columnId ?? initialColumnId,
        priority: values.priority ?? "MEDIUM",
        category: values.category ?? "TASK",
        dueDate: values.dueDate?.toISOString(),
        assigneeId: values.assigneeId,
        parentTaskId,
      },
      { onSuccess: () => handleClose() },
    );
  };

  return (
    <Modal
      title={parentTaskId ? `Add subtask to "${parentTaskTitle ?? "task"}"` : "Create task"}
      open={open}
      onCancel={handleClose}
      onOk={() => form.submit()}
      okText={parentTaskId ? "Add subtask" : "Create task"}
      confirmLoading={isPending}
      destroyOnClose
      width={isMobile ? "100%" : 520}
    >
      {error && (
        <div style={{ marginBottom: 16, color: "#ef4444", fontSize: 14 }}>{extractApiError(error)}</div>
      )}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        requiredMark={false}
        initialValues={{ priority: "MEDIUM", category: "TASK", columnId: initialColumnId }}
      >
        <Form.Item
          name="title"
          label="Title"
          rules={[
            { required: true, message: "Title is required" },
            { min: 2, message: "At least 2 characters" },
          ]}
        >
          <Input placeholder="What needs to be done?" size="large" />
        </Form.Item>

        <Form.Item name="description" label="Description">
          <Input.TextArea rows={3} placeholder="Add details..." maxLength={5000} showCount />
        </Form.Item>

        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr 1fr", gap: 12 }}>
          <Form.Item name="columnId" label="Column">
            <Select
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
            />
          </Form.Item>
          <Form.Item name="priority" label="Priority">
            <Select options={TASK_PRIORITIES.map((p) => ({ value: p.value, label: p.label }))} />
          </Form.Item>
          <Form.Item name="category" label="Category">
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

        <Form.Item name="dueDate" label="Due date">
          <DatePicker style={{ width: "100%" }} />
        </Form.Item>

        <Form.Item name="assigneeId" label="Assignee">
          <Select
            allowClear
            placeholder="Select assignee"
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
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
