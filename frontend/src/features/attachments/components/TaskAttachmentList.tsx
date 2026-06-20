import { useState } from "react";
import { Button, Empty, List, Popconfirm, Spin, Typography, Upload } from "antd";
import type { UploadProps } from "antd";
import { DeleteOutlined, PaperClipOutlined, UploadOutlined } from "@ant-design/icons";
import { useAuth } from "@hooks/useAuth";
import {
  useAttachments,
  useDeleteAttachment,
  useUploadAttachment,
} from "../hooks/useAttachments";
import AttachmentViewerModal from "./AttachmentViewerModal";
import type { Attachment } from "../types/attachment.types";
import {
  ALLOWED_ATTACHMENT_EXTENSIONS,
  formatFileSize,
  MAX_ATTACHMENT_SIZE_BYTES,
} from "../types/attachment.types";
import { extractApiError } from "@/lib/error.util";

const { Text } = Typography;

interface TaskAttachmentListProps {
  taskId: string;
  canWrite: boolean;
}

export default function TaskAttachmentList({ taskId, canWrite }: TaskAttachmentListProps) {
  const { user } = useAuth();
  const { data, isLoading } = useAttachments(taskId);
  const { mutate: uploadAttachment, isPending: isUploading, error: uploadError } =
    useUploadAttachment(taskId);
  const { mutate: deleteAttachment, isPending: isDeleting } = useDeleteAttachment(taskId);
  const [viewerAttachment, setViewerAttachment] = useState<Attachment | null>(null);

  const uploadProps: UploadProps = {
    multiple: false,
    showUploadList: false,
    disabled: !canWrite || isUploading,
    accept: ALLOWED_ATTACHMENT_EXTENSIONS.join(","),
    beforeUpload: (file) => {
      if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
        return Upload.LIST_IGNORE;
      }
      uploadAttachment(file);
      return false;
    },
  };

  return (
    <div style={{ marginTop: 24, borderTop: "1px solid #e5e7eb", paddingTop: 20 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
          gap: 12,
        }}
      >
        <div style={{ fontWeight: 500 }}>
          Attachments {data?.meta.total ? `(${data.meta.total})` : ""}
        </div>
        {canWrite && (
          <Upload {...uploadProps}>
            <Button icon={<UploadOutlined />} loading={isUploading} size="small">
              Upload file
            </Button>
          </Upload>
        )}
      </div>

      <Text type="secondary" style={{ fontSize: 12, display: "block", marginBottom: 12 }}>
        Max 10MB · Images, PDF, text, Word, Excel
      </Text>

      {uploadError && (
        <div style={{ marginBottom: 12, color: "#ef4444", fontSize: 13 }}>
          {extractApiError(uploadError)}
        </div>
      )}

      {isLoading ? (
        <div style={{ textAlign: "center", padding: 24 }}>
          <Spin size="small" />
        </div>
      ) : data?.items.length ? (
        <List
          size="small"
          dataSource={data.items}
          renderItem={(item) => {
            const isOwn = item.uploadedById === user?.id;

            return (
              <List.Item
                actions={
                  isOwn
                    ? [
                        <Popconfirm
                          key="delete"
                          title="Delete this attachment?"
                          onConfirm={() => deleteAttachment(item.id)}
                          okText="Delete"
                        >
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            loading={isDeleting}
                          />
                        </Popconfirm>,
                      ]
                    : undefined
                }
              >
                <List.Item.Meta
                  avatar={<PaperClipOutlined style={{ color: "#6366f1", fontSize: 16 }} />}
                  title={
                    <Button
                      type="link"
                      style={{ padding: 0, height: "auto", fontWeight: 500 }}
                      onClick={() => setViewerAttachment(item)}
                    >
                      {item.fileName}
                    </Button>
                  }
                  description={
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {formatFileSize(item.fileSize)} · {item.uploadedBy.name}
                    </Text>
                  }
                />
              </List.Item>
            );
          }}
        />
      ) : (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No attachments yet"
          style={{ marginBottom: 8 }}
        />
      )}

      <AttachmentViewerModal
        attachment={viewerAttachment}
        open={!!viewerAttachment}
        onClose={() => setViewerAttachment(null)}
      />
    </div>
  );
}
