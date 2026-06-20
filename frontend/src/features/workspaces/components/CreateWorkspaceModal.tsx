import { Form, Input, Modal } from "antd";
import { useCreateWorkspace } from "../hooks/useCreateWorkspace";
import type { CreateWorkspacePayload } from "../types/workspace.types";
import { extractApiError } from "@/lib/error.util";

interface CreateWorkspaceModalProps {
  open: boolean;
  onClose: () => void;
}

export default function CreateWorkspaceModal({ open, onClose }: CreateWorkspaceModalProps) {
  const [form] = Form.useForm<CreateWorkspacePayload>();
  const { mutate: createWorkspace, isPending, error, reset } = useCreateWorkspace();

  const handleClose = (): void => {
    form.resetFields();
    reset();
    onClose();
  };

  const handleSubmit = (values: CreateWorkspacePayload): void => {
    createWorkspace(values, {
      onSuccess: () => handleClose(),
    });
  };

  return (
    <Modal
      title="Create workspace"
      open={open}
      onCancel={handleClose}
      onOk={() => form.submit()}
      okText="Create workspace"
      confirmLoading={isPending}
      destroyOnClose
    >
      {error && (
        <div style={{ marginBottom: 16, color: "#ef4444", fontSize: 14 }}>{extractApiError(error)}</div>
      )}

      <Form form={form} layout="vertical" onFinish={handleSubmit} requiredMark={false}>
        <Form.Item
          name="name"
          label="Workspace name"
          rules={[
            { required: true, message: "Name is required" },
            { min: 2, message: "At least 2 characters" },
          ]}
        >
          <Input placeholder="e.g. Engineering Team" size="large" />
        </Form.Item>

        <Form.Item name="description" label="Description (optional)">
          <Input.TextArea rows={3} placeholder="What is this workspace for?" maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}
