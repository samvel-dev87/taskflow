import { useEffect } from "react";
import { Form, Input, Modal, Popconfirm, Space, Switch } from "antd";
import { useArchiveProject, useDeleteProject, useUpdateProject } from "../hooks/useProjects";
import type { Project, UpdateProjectPayload } from "../types/project.types";
import { extractApiError } from "@/lib/error.util";

const COLOR_PRESETS = ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#3b82f6"];

interface EditProjectModalProps {
  workspaceId: string;
  project: Project | null;
  open: boolean;
  onClose: () => void;
}

export default function EditProjectModal({ workspaceId, project, open, onClose }: EditProjectModalProps) {
  const [form] = Form.useForm<UpdateProjectPayload & { colorPreset?: string }>();
  const { mutate: updateProject, isPending, error, reset } = useUpdateProject(workspaceId);
  const { mutate: archiveProject, isPending: isArchiving } = useArchiveProject(workspaceId);
  const { mutate: deleteProject, isPending: isDeleting } = useDeleteProject(workspaceId);

  const handleClose = (): void => {
    form.resetFields();
    reset();
    onClose();
  };

  const handleSubmit = (values: UpdateProjectPayload & { colorPreset?: string }): void => {
    if (!project) return;
    updateProject(
      {
        projectId: project.id,
        name: values.name,
        keyPrefix: values.keyPrefix?.toUpperCase(),
        description: values.description,
        color: values.colorPreset ?? values.color,
      },
      { onSuccess: () => handleClose() },
    );
  };

  const handleArchiveToggle = (archive: boolean): void => {
    if (!project) return;
    archiveProject({ projectId: project.id, archive }, { onSuccess: () => handleClose() });
  };

  const handleDelete = (): void => {
    if (!project) return;
    deleteProject(project.id, { onSuccess: () => handleClose() });
  };

  useEffect(() => {
    if (project && open) {
      form.setFieldsValue({
        name: project.name,
        keyPrefix: project.keyPrefix ?? "",
        description: project.description ?? "",
        colorPreset: project.color ?? "#6366f1",
      });
    }
  }, [project, open, form]);

  return (
    <Modal
      title="Edit project"
      open={open}
      onCancel={handleClose}
      onOk={() => form.submit()}
      okText="Save changes"
      confirmLoading={isPending}
      destroyOnClose
      footer={(_, { OkBtn, CancelBtn }) => (
        <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
          <Popconfirm title="Delete this project permanently?" onConfirm={handleDelete} okText="Delete" okButtonProps={{ danger: true }}>
            <button type="button" style={{ color: "#ef4444", background: "none", border: "none", cursor: "pointer" }} disabled={isDeleting}>
              Delete
            </button>
          </Popconfirm>
          <Space>
            <CancelBtn />
            <OkBtn />
          </Space>
        </div>
      )}
    >
      {error && (
        <div style={{ marginBottom: 16, color: "#ef4444", fontSize: 14 }}>{extractApiError(error)}</div>
      )}

      <Form form={form} layout="vertical" onFinish={handleSubmit} requiredMark={false}>
        <Form.Item
          name="keyPrefix"
          label="Task key prefix"
          extra="Exactly 2 letters. Task keys look like RE-1, RE-2."
          rules={[
            { required: true, message: "Prefix is required" },
            {
              pattern: /^[A-Za-z]{2}$/,
              message: "Prefix must be exactly 2 letters (e.g. RE)",
            },
          ]}
          normalize={(value: string) => value?.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2)}
        >
          <Input
            placeholder="RE"
            size="large"
            maxLength={2}
            style={{ width: 96, letterSpacing: "0.08em", fontWeight: 600 }}
          />
        </Form.Item>

        <Form.Item
          name="name"
          label="Project name"
          rules={[
            { required: true, message: "Name is required" },
            { min: 2, message: "At least 2 characters" },
          ]}
        >
          <Input size="large" />
        </Form.Item>

        <Form.Item name="description" label="Description">
          <Input.TextArea rows={3} maxLength={500} showCount />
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

        <Form.Item label="Archived">
          <Switch
            checked={project?.isArchived}
            loading={isArchiving}
            onChange={handleArchiveToggle}
            checkedChildren="Yes"
            unCheckedChildren="No"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
