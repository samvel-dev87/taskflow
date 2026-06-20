import { useState } from "react";
import { Button, Empty, Form, Input, Popconfirm, Space, Spin, Typography } from "antd";
import { EditOutlined, DeleteOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { useAuth } from "@hooks/useAuth";
import UserAvatar from "@features/users/components/UserAvatar";
import { usePresence } from "@features/presence/context/PresenceProvider";
import {
  useComments,
  useCreateComment,
  useDeleteComment,
  useUpdateComment,
} from "../hooks/useComments";
import type { Comment } from "../types/comment.types";
import { extractApiError } from "@/lib/error.util";

dayjs.extend(relativeTime);

const { Text } = Typography;

interface TaskCommentThreadProps {
  taskId: string;
}

function CommentItem({
  comment,
  taskId,
  currentUserId,
}: {
  comment: Comment;
  taskId: string;
  currentUserId?: string;
}) {
  const { isOnline } = usePresence();
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const { mutate: updateComment, isPending: isUpdating } = useUpdateComment(taskId);
  const { mutate: deleteComment, isPending: isDeleting } = useDeleteComment(taskId);

  const isOwn = comment.userId === currentUserId;

  const handleSaveEdit = (): void => {
    const trimmed = editContent.trim();
    if (!trimmed || trimmed === comment.content) {
      setEditing(false);
      setEditContent(comment.content);
      return;
    }

    updateComment(
      { commentId: comment.id, content: trimmed },
      {
        onSuccess: () => setEditing(false),
      },
    );
  };

  const handleDelete = (): void => {
    deleteComment(comment.id);
  };

  return (
    <div
      style={{
        display: "flex",
        gap: 10,
        padding: "12px 0",
        borderBottom: "1px solid #f3f4f6",
      }}
    >
      <UserAvatar
        name={comment.user.name}
        avatarUrl={comment.user.avatarUrl}
        isOnline={isOnline(comment.userId)}
      />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
          <Space size={6} wrap>
            <Text strong style={{ fontSize: 13 }}>
              {comment.user.name}
            </Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {dayjs(comment.createdAt).fromNow()}
            </Text>
            {comment.isEdited && (
              <Text type="secondary" style={{ fontSize: 11 }}>
                (edited)
              </Text>
            )}
          </Space>

          {isOwn && !editing && (
            <Space size={0}>
              <Button
                type="text"
                size="small"
                icon={<EditOutlined />}
                onClick={() => {
                  setEditContent(comment.content);
                  setEditing(true);
                }}
              />
              <Popconfirm title="Delete this comment?" onConfirm={handleDelete} okText="Delete">
                <Button type="text" size="small" danger icon={<DeleteOutlined />} loading={isDeleting} />
              </Popconfirm>
            </Space>
          )}
        </div>

        {editing ? (
          <Space direction="vertical" style={{ width: "100%" }}>
            <Input.TextArea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={3}
              maxLength={5000}
              autoFocus
            />
            <Space>
              <Button type="primary" size="small" onClick={handleSaveEdit} loading={isUpdating}>
                Save
              </Button>
              <Button
                size="small"
                onClick={() => {
                  setEditing(false);
                  setEditContent(comment.content);
                }}
              >
                Cancel
              </Button>
            </Space>
          </Space>
        ) : (
          <Text style={{ fontSize: 14, whiteSpace: "pre-wrap" }}>{comment.content}</Text>
        )}
      </div>
    </div>
  );
}

export default function TaskCommentThread({ taskId }: TaskCommentThreadProps) {
  const { user } = useAuth();
  const { data, isLoading } = useComments(taskId);
  const { mutate: createComment, isPending, error } = useCreateComment(taskId);
  const [form] = Form.useForm<{ content: string }>();

  const handleSubmit = (values: { content: string }): void => {
    createComment(
      { content: values.content.trim() },
      {
        onSuccess: () => form.resetFields(),
      },
    );
  };

  return (
    <div style={{ marginTop: 24, borderTop: "1px solid #e5e7eb", paddingTop: 20 }}>
      <div style={{ fontWeight: 500, marginBottom: 12 }}>
        Comments {data?.meta.total ? `(${data.meta.total})` : ""}
      </div>

      {isLoading ? (
        <div style={{ textAlign: "center", padding: 24 }}>
          <Spin size="small" />
        </div>
      ) : data?.items.length ? (
        <div style={{ marginBottom: 16 }}>
          {data.items.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              taskId={taskId}
              currentUserId={user?.id}
            />
          ))}
        </div>
      ) : (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No comments yet"
          style={{ marginBottom: 16 }}
        />
      )}

      <Form form={form} onFinish={handleSubmit} layout="vertical" requiredMark={false}>
        {error && (
          <div style={{ marginBottom: 8, color: "#ef4444", fontSize: 13 }}>{extractApiError(error)}</div>
        )}
        <Form.Item
          name="content"
          rules={[{ required: true, message: "Write a comment" }, { whitespace: true, message: "Write a comment" }]}
        >
          <Input.TextArea rows={3} placeholder="Add a comment..." maxLength={5000} showCount />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={isPending}>
          Post comment
        </Button>
      </Form>
    </div>
  );
}
