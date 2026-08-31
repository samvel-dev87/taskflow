import { useState, useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Layout,
  Menu,
  Dropdown,
  Typography,
  theme,
  Button,
  Drawer,
} from "antd";
import {
  DashboardOutlined,
  ProjectOutlined,
  CheckSquareOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
  UserOutlined,
  SettingOutlined,
  TeamOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import { Badge } from "antd";
import type { MenuProps } from "antd";
import { useAuth } from "@hooks/useAuth";
import { useBreakpoint } from "@hooks/useBreakpoint";
import { useLogout } from "@features/auth/hooks/useLogout";
import { useSocket } from "@hooks/useSocket";
import WorkspaceSwitcher from "@features/workspaces/components/WorkspaceSwitcher";
import NotificationBell from "@features/notifications/components/NotificationBell";
import UserAvatar from "@features/users/components/UserAvatar";
import { PresenceProvider } from "@features/presence/context/PresenceProvider";
import { usePresence } from "@features/presence/context/PresenceProvider";
import { useWorkspaceContext } from "@features/workspaces/context/WorkspaceContext";
import { unlockNotificationSound } from "@features/notifications/utils/notification-sound.util";
import { unlockCallRing } from "@features/chat/utils/call-ring.util";
import { useChatUnreadCount } from "@features/chat/hooks/useChat";
import { useFriendsSocket } from "@features/friends/hooks/useFriendsSocket";
import { useFriendRequests } from "@features/friends/hooks/useFriends";
import { useChatGlobalSocket } from "@features/chat/hooks/useChatSocket";

const { Sider, Header, Content } = Layout;
const { Text } = Typography;

export default function AppLayout() {
  const { activeWorkspaceId } = useWorkspaceContext();

  return (
    <PresenceProvider workspaceId={activeWorkspaceId}>
      <AppLayoutShell />
    </PresenceProvider>
  );
}

function AppLayoutShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { isMobile } = useBreakpoint();
  useSocket();
  useFriendsSocket();
  useChatGlobalSocket();
  const { user } = useAuth();
  const { isOnline } = usePresence();
  const { data: chatUnread = 0 } = useChatUnreadCount();
  const { data: friendRequests } = useFriendRequests();
  const incomingRequestCount = friendRequests?.incoming.length ?? 0;

  useEffect(() => {
    const unlock = (): void => {
      unlockNotificationSound();
      unlockCallRing();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const { mutate: logout } = useLogout();
  const location = useLocation();
  const navigate = useNavigate();
  const { token: designToken } = theme.useToken();

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout(undefined, { onSuccess: () => navigate("/login", { replace: true }) });
  };

  const menuItems: MenuProps["items"] = [
    { key: "/dashboard", icon: <DashboardOutlined />, label: <Link to="/dashboard">Dashboard</Link> },
    { key: "/workspaces", icon: <ProjectOutlined />, label: <Link to="/workspaces">Workspaces</Link> },
    { key: "/tasks", icon: <CheckSquareOutlined />, label: <Link to="/tasks">My Tasks</Link> },
    {
      key: "/friends",
      icon: <TeamOutlined />,
      label: (
        <Link to="/friends">
          Friends{" "}
          {incomingRequestCount > 0 ? (
            <Badge count={incomingRequestCount} size="small" style={{ marginLeft: 6 }} />
          ) : null}
        </Link>
      ),
    },
    {
      key: "/messages",
      icon: <MessageOutlined />,
      label: (
        <Link to="/messages">
          Messages {chatUnread > 0 ? <Badge count={chatUnread} size="small" style={{ marginLeft: 6 }} /> : null}
        </Link>
      ),
    },
  ];

  const selectedMenuKey =
    ["/dashboard", "/workspaces", "/tasks", "/friends", "/messages"].find((p) =>
      location.pathname.startsWith(p),
    ) ?? location.pathname;

  const userMenuItems: MenuProps["items"] = [
    {
      key: "profile",
      icon: <UserOutlined />,
      label: <Link to="/profile">Profile</Link>,
    },
    {
      key: "settings",
      icon: <SettingOutlined />,
      label: <Link to="/profile">Settings</Link>,
    },
    { type: "divider" },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "Sign out",
      danger: true,
      onClick: handleLogout,
    },
  ];

  const sidebarLogo = (
    <div
      style={{
        height: 64,
        display: "flex",
        alignItems: "center",
        padding: "0 20px",
        borderBottom: `1px solid ${designToken.colorBorderSecondary}`,
        gap: 10,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          minWidth: 32,
          width: 32,
          height: 32,
          background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
          borderRadius: 8,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 16,
          fontWeight: 800,
          color: "#fff",
        }}
      >
        T
      </div>
      {(!collapsed || isMobile) && (
        <Text strong style={{ fontSize: 16, letterSpacing: "-0.4px", whiteSpace: "nowrap" }}>
          TaskFlow
        </Text>
      )}
    </div>
  );

  const sidebarMenu = (
    <Menu
      mode="inline"
      selectedKeys={[selectedMenuKey]}
      items={menuItems}
      style={{ border: "none", marginTop: 8 }}
      onClick={() => setMobileNavOpen(false)}
    />
  );

  const siderWidth = collapsed ? 80 : 240;
  const contentMargin = isMobile ? 0 : siderWidth;
  const isMessagesRoute = location.pathname.startsWith("/messages");

  return (
    <Layout style={{ minHeight: "100vh" }}>
      {!isMobile && (
        <Sider
          collapsible
          collapsed={collapsed}
          trigger={null}
          width={240}
          collapsedWidth={80}
          style={{
            background: designToken.colorBgContainer,
            borderRight: `1px solid ${designToken.colorBorderSecondary}`,
            position: "fixed",
            left: 0,
            top: 0,
            bottom: 0,
            zIndex: 100,
          }}
        >
          {sidebarLogo}
          {sidebarMenu}
        </Sider>
      )}

      <Drawer
        title="TaskFlow"
        placement="left"
        open={isMobile && mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        width={280}
        styles={{ body: { padding: 0 } }}
      >
        {sidebarMenu}
      </Drawer>

      <Layout
        style={{
          marginLeft: contentMargin,
          transition: "margin-left 0.2s",
          ...(isMessagesRoute
            ? {
                height: "100dvh",
                maxHeight: "100dvh",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }
            : {}),
        }}
      >
        <Header
          className="app-layout-header"
          style={{
            background: designToken.colorBgContainer,
            borderBottom: `1px solid ${designToken.colorBorderSecondary}`,
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: isMessagesRoute ? "relative" : "sticky",
            top: 0,
            zIndex: 99,
            gap: 8,
            flexShrink: 0,
          }}
        >
          <Button
            type="text"
            icon={isMobile || collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => (isMobile ? setMobileNavOpen(true) : setCollapsed(!collapsed))}
            style={{ fontSize: 16, flexShrink: 0 }}
          />

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: isMobile ? 8 : 12,
              minWidth: 0,
              flex: 1,
              justifyContent: "flex-end",
            }}
          >
            <WorkspaceSwitcher />
            <NotificationBell />
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={["click"]}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  cursor: "pointer",
                  padding: "4px 8px",
                  borderRadius: 6,
                  minWidth: 0,
                }}
              >
                <UserAvatar
                  name={user?.name ?? "User"}
                  avatarUrl={user?.avatarUrl}
                  size={32}
                  style={{ fontSize: 13, fontWeight: 600 }}
                  isOnline={user ? isOnline(user.id) : undefined}
                />
                <Text className="app-layout-user-name" style={{ fontWeight: 500, fontSize: 14 }}>
                  {user?.name}
                </Text>
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content
          className={`app-layout-content${isMessagesRoute ? " app-layout-content--messages" : ""}`}
          style={{
            padding: isMobile ? 12 : 24,
            background: "#f5f7ff",
            ...(isMessagesRoute
              ? {
                  flex: 1,
                  minHeight: 0,
                  display: "flex",
                  flexDirection: "column",
                  overflow: "hidden",
                }
              : { minHeight: "calc(100dvh - 64px)" }),
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
