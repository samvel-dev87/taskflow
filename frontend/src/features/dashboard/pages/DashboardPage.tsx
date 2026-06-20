import { Link } from "react-router-dom";
import { Typography, Card, Row, Col, Statistic, Alert, Button, List, Spin, Empty } from "antd";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  FireOutlined,
  TeamOutlined,
  MailOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { useAuth } from "@hooks/useAuth";
import { useResendVerification } from "@features/auth/hooks/useResendVerification";
import { useWorkspaces } from "@features/workspaces/hooks/useWorkspaces";
import { useWorkspaceContext } from "@features/workspaces/context/WorkspaceContext";
import PendingInvitesBanner from "@features/invitations/components/PendingInvitesBanner";
import { useDashboardAnalytics } from "@features/analytics/hooks/useDashboardAnalytics";
import UserAvatar from "@features/users/components/UserAvatar";
import { usePresence } from "@features/presence/context/PresenceProvider";
import TaskPriorityIcon from "@features/tasks/components/TaskPriorityIcon";
import type { TaskPriority } from "@features/tasks/types/task.types";

dayjs.extend(relativeTime);

const { Title, Text } = Typography;

export default function DashboardPage() {
  const { user } = useAuth();
  const { isOnline } = usePresence();
  const { activeWorkspaceId } = useWorkspaceContext();
  const { data: workspaces } = useWorkspaces();
  const { data: analytics, isLoading } = useDashboardAnalytics(activeWorkspaceId);
  const { mutate: resendVerification, isPending: isResending } = useResendVerification();

  const stats = [
    {
      title: "Tasks Completed",
      value: analytics?.stats.completed ?? 0,
      icon: <CheckCircleOutlined />,
      color: "#10b981",
    },
    {
      title: "In Progress",
      value: analytics?.stats.inProgress ?? 0,
      icon: <ClockCircleOutlined />,
      color: "#f59e0b",
    },
    {
      title: "Overdue",
      value: analytics?.stats.overdue ?? 0,
      icon: <FireOutlined />,
      color: "#ef4444",
    },
    {
      title: "Team Members",
      value: analytics?.stats.memberCount ?? 0,
      icon: <TeamOutlined />,
      color: "#6366f1",
    },
  ];

  const scopeLabel = analytics?.workspaceName
    ? analytics.workspaceName
    : activeWorkspaceId
      ? "Selected workspace"
      : "All workspaces";

  return (
    <div>
      <PendingInvitesBanner />

      {user && !user.isEmailVerified && (
        <Alert
          type="warning"
          showIcon
          icon={<MailOutlined />}
          message="Verify your email address"
          description={
            <>
              We sent a verification link to <strong>{user.email}</strong>. Check your Mailtrap
              inbox to activate your account.
            </>
          }
          action={
            <Button loading={isResending} onClick={() => resendVerification()}>
              Resend email
            </Button>
          }
          style={{ marginBottom: 24, borderRadius: 8 }}
        />
      )}

      {!workspaces?.items.length && (
        <Alert
          type="info"
          showIcon
          message="Create your first workspace"
          description="Workspaces help you organize projects and collaborate with your team."
          action={
            <Link to="/workspaces">
              <Button type="primary" icon={<PlusOutlined />}>
                Get started
              </Button>
            </Link>
          }
          style={{ marginBottom: 24, borderRadius: 8 }}
        />
      )}

      <div style={{ marginBottom: 32 }}>
        <Title level={3} style={{ margin: 0 }}>
          Welcome back, {user?.name?.split(" ")[0]} 👋
        </Title>
        <Text style={{ color: "#6b7280", fontSize: 14 }}>
          Stats for <strong>{scopeLabel}</strong>
          {analytics?.stats.totalTasks !== undefined && (
            <> · {analytics.stats.totalTasks} total task{analytics.stats.totalTasks !== 1 ? "s" : ""}</>
          )}
        </Text>
      </div>

      {isLoading ? (
        <div style={{ textAlign: "center", padding: 48 }}>
          <Spin size="large" />
        </div>
      ) : (
        <>
          <Row gutter={[16, 16]}>
            {stats.map((stat) => (
              <Col xs={24} sm={12} xl={6} key={stat.title}>
                <Card
                  style={{
                    borderRadius: 12,
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                    }}
                  >
                    <Statistic
                      title={<span style={{ color: "#6b7280", fontSize: 13 }}>{stat.title}</span>}
                      value={stat.value}
                      valueStyle={{ color: "#111827", fontWeight: 700 }}
                    />
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: `${stat.color}18`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 18,
                        color: stat.color,
                      }}
                    >
                      {stat.icon}
                    </div>
                  </div>
                </Card>
              </Col>
            ))}
          </Row>

          <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
            <Col xs={24} lg={14}>
              <Card
                title="Recent Tasks"
                style={{
                  borderRadius: 12,
                  border: "1px solid #e5e7eb",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                }}
                styles={{ header: { border: "none", paddingBottom: 0 } }}
              >
                {analytics?.recentTasks.length ? (
                  <List
                    dataSource={analytics.recentTasks}
                    renderItem={(task) => (
                      <List.Item style={{ padding: "12px 0" }}>
                        <Link
                          to={`/workspaces/${task.project.workspaceId}/projects/${task.project.id}/tasks`}
                          style={{ display: "flex", gap: 10, alignItems: "center", width: "100%", color: "inherit" }}
                        >
                          <TaskPriorityIcon priority={task.priority as TaskPriority} size={14} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 500 }}>{task.title}</div>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                              {task.project.name} · {task.column.name} · {dayjs(task.updatedAt).fromNow()}
                            </Text>
                          </div>
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: task.column.color,
                              flexShrink: 0,
                            }}
                          />
                        </Link>
                      </List.Item>
                    )}
                  />
                ) : (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="No tasks yet. Create a project to get started."
                    style={{ padding: "24px 0" }}
                  />
                )}
              </Card>
            </Col>
            <Col xs={24} lg={10}>
              <Card
                title="Activity Feed"
                style={{
                  borderRadius: 12,
                  border: "1px solid #e5e7eb",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                }}
                styles={{ header: { border: "none", paddingBottom: 0 } }}
              >
                {analytics?.recentActivity.length ? (
                  <List
                    dataSource={analytics.recentActivity}
                    renderItem={(item) => (
                      <List.Item style={{ padding: "10px 0" }}>
                        <List.Item.Meta
                          avatar={
                            item.user ? (
                              <UserAvatar
                                name={item.user.name}
                                avatarUrl={item.user.avatarUrl}
                                isOnline={isOnline(item.user.id)}
                              />
                            ) : (
                              <UserAvatar name="System" avatarUrl={null} />
                            )
                          }
                          title={<span style={{ fontSize: 13 }}>{item.message}</span>}
                          description={
                            <Text type="secondary" style={{ fontSize: 12 }}>
                              {dayjs(item.createdAt).fromNow()}
                            </Text>
                          }
                        />
                      </List.Item>
                    )}
                  />
                ) : (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="Activity from your workspace will appear here."
                    style={{ padding: "24px 0" }}
                  />
                )}
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  );
}
