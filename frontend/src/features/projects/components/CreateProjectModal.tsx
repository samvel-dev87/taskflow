import { Form, Input, Modal } from "antd";
import { useCreateProject } from "../hooks/useProjects";
import type { CreateProjectPayload } from "../types/project.types";
import { extractApiError } from "@/lib/error.util";

const COLOR_PRESETS = ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#3b82f6"];

interface CreateProjectModalProps {
  workspaceId: string;
  open: boolean;
  onClose: () => void;
}

export default function CreateProjectModal({ workspaceId, open, onClose }: CreateProjectModalProps) {
  const [form] = Form.useForm<CreateProjectPayload & { colorPreset?: string }>();
  const { mutate: createProject, isPending, error, reset } = useCreateProject(workspaceId);

  const handleClose = (): void => {
    form.resetFields();
    reset();
    onClose();
  };

  const handleSubmit = (values: CreateProjectPayload & { colorPreset?: string }): void => {
    createProject(
      {
        name: values.name,
        description: values.description,
        color: values.colorPreset ?? values.color ?? "#6366f1",
      },
      { onSuccess: () => handleClose() },
    );
  };

  return (
    <Modal
      title="Create project"
      open={open}
      onCancel={handleClose}
      onOk={() => form.submit()}
      okText="Create project"
      confirmLoading={isPending}
      destroyOnClose
    >
      {error && (
        <div style={{ marginBottom: 16, color: "#ef4444", fontSize: 14 }}>{extractApiError(error)}</div>
      )}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        requiredMark={false}
        initialValues={{ colorPreset: "#6366f1" }}
      >
        <Form.Item
          name="name"
          label="Project name"
          rules={[
            { required: true, message: "Name is required" },
            { min: 2, message: "At least 2 characters" },
          ]}
        >
          <Input placeholder="e.g. Website Redesign" size="large" />
        </Form.Item>

        <Form.Item name="description" label="Description (optional)">
          <Input.TextArea rows={3} placeholder="What is this project about?" maxLength={500} showCount />
        </Form.Item>

        <Form.Item name="colorPreset" label="Color">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {COLOR_PRESETS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => form.setFieldValue("colorPreset", color)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  border: form.getFieldValue("colorPreset") === color ? "2px solid #111827" : "2px solid transparent",
                  background: color,
                  cursor: "pointer",
                }}
              />
            ))}
          </div>
        </Form.Item>
      </Form>
    </Modal>
  );
}
