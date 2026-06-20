import { useNavigate } from "react-router-dom";
import { Badge, Button, Dropdown, Empty, List, Spin, Typography } from "antd";
import { BellOutlined, CheckOutlined } from "@ant-design/icons";
import { useBreakpoint } from "@hooks/useBreakpoint";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount,
} from "../hooks/useNotifications";
import { useNotificationSocket } from "../hooks/useNotificationSocket";
import { getNotificationPath } from "../utils/notification.util";
import type { Notification } from "../types/notification.types";

const { Text } = Typography;

export default function NotificationBell() {
  useNotificationSocket();
  const { isMobile } = useBreakpoint();
  const navigate = useNavigate();
  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const { data: notifications, isLoading } = useNotifications();
  const { mutate: markRead } = useMarkNotificationRead();
  const { mutate: markAllRead, isPending: isMarkingAll } = useMarkAllNotificationsRead();

  const handleClick = (notification: Notification): void => {
    if (!notification.isRead) {
      markRead(notification.id);
    }
    const path = getNotificationPath(notification);
    if (path) navigate(path);
  };

  const dropdownContent = (
    <div
      style={{
        width: isMobile ? "min(360px, calc(100vw - 32px))" : 360,
        maxHeight: 420,
        background: "#fff",
        borderRadius: 12,
        boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 16px",
          borderBottom: "1px solid #f0f0f0",
        }}
      >
        <Text strong>Notifications</Text>
        {unreadCount > 0 && (
          <Button
            type="link"
            size="small"
            icon={<CheckOutlined />}
            loading={isMarkingAll}
            onClick={() => markAllRead()}
          >
            Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <div style={{ textAlign: "center", padding: 32 }}>
          <Spin />
        </div>
      ) : !notifications?.items.length ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No notifications yet" style={{ padding: 24 }} />
      ) : (
        <List
          dataSource={notifications.items}
          style={{ maxHeight: 340, overflow: "auto" }}
          renderItem={(item) => (
            <List.Item
              onClick={() => handleClick(item)}
              style={{
                padding: "12px 16px",
                cursor: getNotificationPath(item) ? "pointer" : "default",
                background: item.isRead ? "#fff" : "#f5f3ff",
                borderBottom: "1px solid #f5f5f5",
              }}
            >
              <List.Item.Meta
                title={
                  <Text strong={!item.isRead} style={{ fontSize: 13 }}>
                    {item.title}
                  </Text>
                }
                description={
                  <div>
                    <Text style={{ fontSize: 12, color: "#6b7280" }}>{item.message}</Text>
                    <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>
                      {new Date(item.createdAt).toLocaleString()}
                    </div>
                  </div>
                }
              />
            </List.Item>
          )}
        />
      )}

      <div style={{ padding: "10px 16px", borderTop: "1px solid #f0f0f0", textAlign: "center" }}>
        <Button type="link" size="small" onClick={() => navigate("/notifications")}>
          View all notifications
        </Button>
      </div>
    </div>
  );

  return (
    <Dropdown dropdownRender={() => dropdownContent} trigger={["click"]} placement="bottomRight">
      <Badge count={unreadCount} size="small" offset={[-2, 2]}>
        <Button type="text" icon={<BellOutlined />} style={{ fontSize: 16 }} />
      </Badge>
    </Dropdown>
  );
}
