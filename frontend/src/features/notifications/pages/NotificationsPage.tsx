import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Empty, List, Segmented, Spin, Typography } from "antd";
import { CheckOutlined } from "@ant-design/icons";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "../hooks/useNotifications";
import { getNotificationPath } from "../utils/notification.util";
import type { Notification } from "../types/notification.types";

const { Title, Text } = Typography;

type FilterMode = "all" | "unread";

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<FilterMode>("all");
  const { data, isLoading } = useNotifications({
    unreadOnly: filter === "unread",
    limit: 50,
  });
  const { mutate: markRead } = useMarkNotificationRead();
  const { mutate: markAllRead, isPending: isMarkingAll } = useMarkAllNotificationsRead();

  const handleClick = (notification: Notification): void => {
    if (!notification.isRead) {
      markRead(notification.id);
    }
    const path = getNotificationPath(notification);
    if (path) navigate(path);
  };

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <Title level={3} style={{ margin: 0 }}>
          Notifications
        </Title>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <Segmented
            value={filter}
            onChange={(value) => setFilter(value as FilterMode)}
            options={[
              { label: "All", value: "all" },
              { label: "Unread", value: "unread" },
            ]}
          />
          <Button
            icon={<CheckOutlined />}
            loading={isMarkingAll}
            onClick={() => markAllRead()}
            disabled={!data?.items.some((n) => !n.isRead)}
          >
            Mark all read
          </Button>
        </div>
      </div>

      <Card styles={{ body: { padding: 0 } }}>
        {isLoading ? (
          <div style={{ textAlign: "center", padding: 48 }}>
            <Spin />
          </div>
        ) : !data?.items.length ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={filter === "unread" ? "No unread notifications" : "No notifications yet"}
            style={{ padding: 48 }}
          />
        ) : (
          <List
            dataSource={data.items}
            renderItem={(item) => (
              <List.Item
                onClick={() => handleClick(item)}
                style={{
                  padding: "16px 20px",
                  cursor: getNotificationPath(item) ? "pointer" : "default",
                  background: item.isRead ? "#fff" : "#f5f3ff",
                  borderBottom: "1px solid #f0f0f0",
                }}
              >
                <List.Item.Meta
                  title={
                    <Text strong={!item.isRead} style={{ fontSize: 14 }}>
                      {item.title}
                    </Text>
                  }
                  description={
                    <div>
                      <Text style={{ color: "#6b7280" }}>{item.message}</Text>
                      <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 6 }}>
                        {new Date(item.createdAt).toLocaleString()}
                      </div>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
}
