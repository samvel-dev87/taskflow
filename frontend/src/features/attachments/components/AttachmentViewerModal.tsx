import { useEffect, useMemo, useState } from "react";
import { Button, Image, Modal, Space, Spin, Typography } from "antd";
import { CloseOutlined, DownloadOutlined, FileOutlined } from "@ant-design/icons";
import type { Attachment } from "../types/attachment.types";
import { formatFileSize } from "../types/attachment.types";

const { Text, Paragraph } = Typography;

export type AttachmentPreviewKind = "image" | "pdf" | "text" | "unsupported";

export function getAttachmentPreviewKind(mimeType: string): AttachmentPreviewKind {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType === "application/pdf") return "pdf";
  if (mimeType === "text/plain") return "text";
  return "unsupported";
}

interface AttachmentViewerModalProps {
  attachment: Attachment | null;
  open: boolean;
  onClose: () => void;
}

function downloadAttachment(attachment: Attachment): void {
  const link = document.createElement("a");
  link.href = attachment.fileUrl;
  link.download = attachment.fileName;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function AttachmentImagePreview({
  attachment,
  open,
  onClose,
}: {
  attachment: Attachment;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Image
      style={{ display: "none" }}
      src={attachment.fileUrl}
      alt={attachment.fileName}
      preview={{
        visible: open,
        src: attachment.fileUrl,
        onVisibleChange: (visible) => {
          if (!visible) onClose();
        },
        toolbarRender: (
          _,
          {
            icons: {
              flipYIcon,
              flipXIcon,
              rotateLeftIcon,
              rotateRightIcon,
              zoomOutIcon,
              zoomInIcon,
              closeIcon,
            },
          },
        ) => (
          <Space size={12} className="ant-image-preview-operations">
            {flipYIcon}
            {flipXIcon}
            {rotateLeftIcon}
            {rotateRightIcon}
            {zoomOutIcon}
            {zoomInIcon}
            <DownloadOutlined
              role="button"
              aria-label="Download"
              onClick={() => downloadAttachment(attachment)}
              style={{ fontSize: 18, color: "rgba(255,255,255,0.65)", cursor: "pointer" }}
            />
            {closeIcon}
          </Space>
        ),
      }}
    />
  );
}

export default function AttachmentViewerModal({
  attachment,
  open,
  onClose,
}: AttachmentViewerModalProps) {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState(false);
  const [contentLoading, setContentLoading] = useState(true);

  const previewKind = useMemo(
    () => (attachment ? getAttachmentPreviewKind(attachment.mimeType) : "unsupported"),
    [attachment],
  );

  useEffect(() => {
    if (!open || !attachment) {
      setTextContent(null);
      setTextError(false);
      setTextLoading(false);
      setContentLoading(true);
      return;
    }

    if (previewKind !== "text") {
      setTextContent(null);
      setTextError(false);
      setTextLoading(false);
      if (previewKind === "unsupported") setContentLoading(false);
      return;
    }

    setTextLoading(true);
    setTextError(false);
    setTextContent(null);

    fetch(attachment.fileUrl)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load file");
        return res.text();
      })
      .then((text) => {
        setTextContent(text);
        setContentLoading(false);
      })
      .catch(() => {
        setTextError(true);
        setContentLoading(false);
      })
      .finally(() => setTextLoading(false));
  }, [open, attachment, previewKind]);

  if (attachment && previewKind === "image") {
    return <AttachmentImagePreview attachment={attachment} open={open} onClose={onClose} />;
  }

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered={false}
      width="100%"
      destroyOnClose
      styles={{
        content: {
          padding: 0,
          borderRadius: 0,
          background: "#0f172a",
        },
        body: {
          padding: 0,
          height: "100dvh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        },
      }}
      style={{
        top: 0,
        margin: 0,
        maxWidth: "100vw",
        padding: 0,
      }}
      wrapClassName="attachment-viewer-modal"
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          padding: "12px 20px",
          background: "#1e293b",
          borderBottom: "1px solid #334155",
          flexShrink: 0,
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <Text strong style={{ color: "#f8fafc", display: "block" }} ellipsis>
            {attachment?.fileName}
          </Text>
          {attachment && (
            <Text style={{ color: "#94a3b8", fontSize: 12 }}>
              {formatFileSize(attachment.fileSize)} · {attachment.uploadedBy.name}
            </Text>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <Button
            icon={<DownloadOutlined />}
            onClick={() => attachment && downloadAttachment(attachment)}
            disabled={!attachment}
          >
            Download
          </Button>
          <Button icon={<CloseOutlined />} onClick={onClose}>
            Close
          </Button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflow: "auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: previewKind === "pdf" ? 0 : 24,
          background: "#0f172a",
          position: "relative",
        }}
      >
        {!attachment ? null : previewKind === "pdf" ? (
          <>
            {contentLoading && <Spin size="large" style={{ position: "absolute", zIndex: 1 }} />}
            <iframe
              title={attachment.fileName}
              src={attachment.fileUrl}
              onLoad={() => setContentLoading(false)}
              style={{
                width: "100%",
                height: "calc(100dvh - 72px)",
                border: "none",
                background: "#fff",
                opacity: contentLoading ? 0 : 1,
              }}
            />
          </>
        ) : previewKind === "text" ? (
          textLoading ? (
            <Spin size="large" />
          ) : textError ? (
            <UnsupportedPreview attachment={attachment} onDownload={() => downloadAttachment(attachment)} />
          ) : (
            <pre
              style={{
                width: "100%",
                maxWidth: 960,
                maxHeight: "calc(100dvh - 120px)",
                overflow: "auto",
                margin: 0,
                padding: 20,
                background: "#1e293b",
                color: "#e2e8f0",
                borderRadius: 12,
                fontSize: 14,
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
              }}
            >
              {textContent}
            </pre>
          )
        ) : (
          <UnsupportedPreview attachment={attachment} onDownload={() => downloadAttachment(attachment)} />
        )}
      </div>
    </Modal>
  );
}

function UnsupportedPreview({
  attachment,
  onDownload,
}: {
  attachment: Attachment;
  onDownload: () => void;
}) {
  return (
    <div style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>
      <FileOutlined style={{ fontSize: 48, color: "#6366f1", marginBottom: 16 }} />
      <Paragraph style={{ color: "#e2e8f0", marginBottom: 8 }}>
        Preview isn&apos;t available for this file type
      </Paragraph>
      <Text style={{ display: "block", marginBottom: 20, fontSize: 13 }}>
        {attachment.fileName} ({formatFileSize(attachment.fileSize)})
      </Text>
      <Button type="primary" icon={<DownloadOutlined />} onClick={onDownload}>
        Download file
      </Button>
    </div>
  );
}
