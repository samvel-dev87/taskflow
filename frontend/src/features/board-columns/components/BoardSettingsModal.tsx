import { useEffect, useState } from "react";
import {
  Button,
  ColorPicker,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Typography,
  message,
} from "antd";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import type { BoardColumn } from "../types/board-column.types";
import { COLUMN_COLOR_PRESETS } from "../types/board-column.types";
import {
  useBoardColumns,
  useCreateBoardColumn,
  useDeleteBoardColumn,
  useReorderBoardColumns,
  useUpdateBoardColumn,
} from "../hooks/useBoardColumns";
import { extractApiError } from "@/lib/error.util";
import { useBreakpoint } from "@hooks/useBreakpoint";

const { Text } = Typography;

interface BoardSettingsModalProps {
  workspaceId: string;
  projectId: string;
  open: boolean;
  onClose: () => void;
}

interface ColumnFormValues {
  name: string;
  color: string;
}

export default function BoardSettingsModal({
  workspaceId,
  projectId,
  open,
  onClose,
}: BoardSettingsModalProps) {
  const { isMobile } = useBreakpoint();
  const [form] = Form.useForm<ColumnFormValues>();
  const [localColumns, setLocalColumns] = useState<BoardColumn[]>([]);
  const [addOpen, setAddOpen] = useState(false);

  const { data: columns, isLoading } = useBoardColumns(workspaceId, projectId);
  const { mutate: createColumn, isPending: isCreating } = useCreateBoardColumn(
    workspaceId,
    projectId,
  );
  const { mutate: updateColumn } = useUpdateBoardColumn(workspaceId, projectId);
  const { mutate: deleteColumn, isPending: isDeleting } = useDeleteBoardColumn(
    workspaceId,
    projectId,
  );
  const { mutate: reorderColumns, isPending: isReordering } = useReorderBoardColumns(
    workspaceId,
    projectId,
  );

  useEffect(() => {
    if (columns) setLocalColumns(columns);
  }, [columns]);

  const handleMove = (index: number, direction: -1 | 1): void => {
    const next = [...localColumns];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    setLocalColumns(next);
    reorderColumns(
      { columnIds: next.map((c) => c.id) },
      {
        onError: (err) => {
          message.error(extractApiError(err));
          if (columns) setLocalColumns(columns);
        },
      },
    );
  };

  const handleRename = (columnId: string, name: string): void => {
    const trimmed = name.trim();
    if (!trimmed) return;
    updateColumn(
      { columnId, name: trimmed },
      { onError: (err) => message.error(extractApiError(err)) },
    );
  };

  const handleColorChange = (columnId: string, color: string): void => {
    updateColumn(
      { columnId, color },
      { onError: (err) => message.error(extractApiError(err)) },
    );
  };

  const handleDelete = (column: BoardColumn, moveToColumnId?: string): void => {
    deleteColumn(
      { columnId: column.id, moveToColumnId },
      {
        onSuccess: () => message.success("Column removed"),
        onError: (err) => message.error(extractApiError(err)),
      },
    );
  };

  const handleAddColumn = (values: ColumnFormValues): void => {
    createColumn(
      { name: values.name.trim(), color: values.color },
      {
        onSuccess: () => {
          message.success("Column added");
          form.resetFields();
          setAddOpen(false);
        },
        onError: (err) => message.error(extractApiError(err)),
      },
    );
  };

  return (
    <Modal
      title="Configure board"
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="close" type="primary" onClick={onClose}>
          Done
        </Button>,
      ]}
      width={isMobile ? "100%" : 560}
      destroyOnClose
    >
      <Text type="secondary" style={{ display: "block", marginBottom: 16 }}>
        Add, rename, reorder, or remove columns. Only workspace owners and admins can change board
        settings.
      </Text>

      <Space direction="vertical" style={{ width: "100%" }} size={10}>
        {localColumns.map((column, index) => {
          const otherColumns = localColumns.filter((c) => c.id !== column.id);
          return (
            <div
              key={column.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 12px",
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                background: "#fafafa",
              }}
            >
              <ColorPicker
                value={column.color}
                presets={[{ label: "Presets", colors: COLUMN_COLOR_PRESETS }]}
                onChangeComplete={(c) => handleColorChange(column.id, c.toHexString())}
                size="small"
              />
              <Input
                defaultValue={column.name}
                onBlur={(e) => handleRename(column.id, e.target.value)}
                style={{ flex: 1 }}
                maxLength={50}
              />
              <Space size={4}>
                <Button
                  size="small"
                  icon={<ArrowUpOutlined />}
                  disabled={index === 0 || isReordering}
                  onClick={() => handleMove(index, -1)}
                />
                <Button
                  size="small"
                  icon={<ArrowDownOutlined />}
                  disabled={index === localColumns.length - 1 || isReordering}
                  onClick={() => handleMove(index, 1)}
                />
                {localColumns.length > 1 ? (
                  <Popconfirm
                    title="Remove this column?"
                    description={
                      otherColumns.length > 0
                        ? "Tasks will be moved to another column."
                        : undefined
                    }
                    onConfirm={() => {
                      if (otherColumns.length === 0) return;
                      handleDelete(column, otherColumns[0]!.id);
                    }}
                    okText="Remove"
                    okButtonProps={{ danger: true, loading: isDeleting }}
                  >
                    <Button size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                ) : null}
              </Space>
            </div>
          );
        })}
      </Space>

      {localColumns.length >= 12 ? (
        <Text type="secondary" style={{ display: "block", marginTop: 12 }}>
          Maximum of 12 columns reached.
        </Text>
      ) : (
        <Button
          type="dashed"
          icon={<PlusOutlined />}
          style={{ marginTop: 16, width: "100%" }}
          onClick={() => {
            form.setFieldsValue({ name: "", color: COLUMN_COLOR_PRESETS[0] });
            setAddOpen(true);
          }}
        >
          Add column
        </Button>
      )}

      <Modal
        title="Add column"
        open={addOpen}
        onCancel={() => setAddOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={isCreating}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleAddColumn} requiredMark={false}>
          <Form.Item
            name="name"
            label="Column name"
            rules={[{ required: true, message: "Name is required" }]}
          >
            <Input placeholder="e.g. QA, Backlog, Blocked" maxLength={50} />
          </Form.Item>
          <Form.Item name="color" label="Color" initialValue={COLUMN_COLOR_PRESETS[0]}>
            <Select
              options={COLUMN_COLOR_PRESETS.map((color) => ({
                value: color,
                label: (
                  <Space>
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 4,
                        background: color,
                        display: "inline-block",
                      }}
                    />
                    {color}
                  </Space>
                ),
              }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      {isLoading && (
        <Text type="secondary" style={{ display: "block", marginTop: 12 }}>
          Loading columns...
        </Text>
      )}
    </Modal>
  );
}
