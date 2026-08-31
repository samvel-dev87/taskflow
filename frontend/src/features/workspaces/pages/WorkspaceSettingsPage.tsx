import { useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  Popconfirm,
  Spin,
  Tabs,
  Typography,
} from "antd";
import { ArrowLeftOutlined, DeleteOutlined, UserAddOutlined } from "@ant-design/icons";
import { useAuth } from "@hooks/useAuth";
import { useBreakpoint } from "@hooks/useBreakpoint";
import { useWorkspace, useWorkspaceMembers } from "../hooks/useWorkspaces";
import { useUpdateWorkspace, useDeleteWorkspace } from "../hooks/useUpdateWorkspace";
import { useSendInvitation, useWorkspaceInvitations } from "@features/invitations/hooks/useInvitations";
import PendingInvitationsTable from "@features/invitations/components/PendingInvitationsTable";
import MembersTable from "../components/MembersTable";
import type { UpdateWorkspacePayload } from "../types/workspace.types";
import { extractApiError } from "@/lib/error.util";
import { useWorkspaceContext } from "../context/WorkspaceContext";

const { Title, Text } = Typography;

export default function WorkspaceSettingsPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isMobile } = useBreakpoint();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { setActiveWorkspace } = useWorkspaceContext();
  const [form] = Form.useForm<UpdateWorkspacePayload>();
  const [memberForm] = Form.useForm<{ email: string }>();

  const { data: workspace, isLoading, error } = useWorkspace(workspaceId);
  const { data: members, isLoading: membersLoading } = useWorkspaceMembers(workspaceId);
  const { data: invitations, isLoading: invitationsLoading } = useWorkspaceInvitations(workspaceId);
  const { mutate: updateWorkspace, isPending: isUpdating, error: updateError } = useUpdateWorkspace(
    workspaceId!,
  );
  const { mutate: deleteWorkspace, isPending: isDeleting } = useDeleteWorkspace();
  const { mutate: sendInvitation, isPending: isSendingInvitation, error: inviteError } = useSendInvitation(
    workspaceId!,
  );

  const canEdit = workspace?.currentUserRole === "OWNER" || workspace?.currentUserRole === "ADMIN";
  const isOwner = workspace?.currentUserRole === "OWNER";
  const activeTab = searchParams.get("tab") === "members" ? "members" : "general";

  useEffect(() => {
    if (workspace) {
      form.setFieldsValue({
        name: workspace.name,
        description: workspace.description ?? "",
      });
    }
  }, [workspace, form]);

  if (isLoading) {
    return (
      <div style={{ textAlign: "center", padding: 60 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <Alert
        type="error"
        message="Workspace not found or access denied"
        action={
          <Button onClick={() => navigate("/workspaces")}>Back to workspaces</Button>
        }
      />
    );
  }

  const handleUpdate = (values: UpdateWorkspacePayload): void => {
    updateWorkspace(values);
  };

  const handleDelete = (): void => {
    deleteWorkspace(workspace.id, {
      onSuccess: () => {
        setActiveWorkspace(null);
        navigate("/workspaces");
      },
    });
  };

  const handleSendInvitation = (values: { email: string }): void => {
    sendInvitation(
      { email: values.email, role: "MEMBER" },
      { onSuccess: () => memberForm.resetFields() },
    );
  };

  return (
    <div>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate("/workspaces")}
        style={{ marginBottom: 16, paddingLeft: 0 }}
      >
        Back to workspaces
      </Button>

      <Title level={3} style={{ marginBottom: 4 }}>
        {workspace.name}
      </Title>
      <Text type="secondary">/{workspace.slug}</Text>

      <Tabs
        style={{ marginTop: 24 }}
        activeKey={activeTab}
        onChange={(key) => {
          if (key === "general") {
            setSearchParams({}, { replace: true });
          } else {
            setSearchParams({ tab: key }, { replace: true });
          }
        }}
        items={[
          {
            key: "general",
            label: "General",
            children: (
              <Card style={{ borderRadius: 12, maxWidth: 640 }}>
                {updateError && (
                  <Alert
                    type="error"
                    message={extractApiError(updateError)}
                    style={{ marginBottom: 16 }}
                    showIcon
                  />
                )}

                <Form
                  form={form}
                  layout="vertical"
                  onFinish={handleUpdate}
                  disabled={!canEdit}
                  requiredMark={false}
                >
                  <Form.Item
                    name="name"
                    label="Workspace name"
                    rules={[{ required: true, message: "Name is required" }]}
                  >
                    <Input size="large" />
                  </Form.Item>

                  <Form.Item name="description" label="Description">
                    <Input.TextArea rows={4} maxLength={500} showCount />
                  </Form.Item>

                  {canEdit && (
                    <Button type="primary" htmlType="submit" loading={isUpdating}>
                      Save changes
                    </Button>
                  )}
                </Form>

                {isOwner && (
                  <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid #f3f4f6" }}>
                    <Title level={5} style={{ color: "#ef4444" }}>
                      Danger zone
                    </Title>
                    <Text style={{ display: "block", marginBottom: 12, color: "#6b7280" }}>
                      Deleting a workspace is permanent and removes all associated data.
                    </Text>
                    <Popconfirm
                      title="Delete this workspace?"
                      description="This action cannot be undone."
                      onConfirm={handleDelete}
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                    >
                      <Button danger icon={<DeleteOutlined />} loading={isDeleting}>
                        Delete workspace
                      </Button>
                    </Popconfirm>
                  </div>
                )}
              </Card>
            ),
          },
          {
            key: "members",
            label: "Members",
            children: (
              <Card style={{ borderRadius: 12 }}>
                {canEdit && (
                  <>
                    {inviteError && (
                      <Alert
                        type="error"
                        message={extractApiError(inviteError)}
                        style={{ marginBottom: 16 }}
                        showIcon
                      />
                    )}
                    <Form
                      form={memberForm}
                      layout={isMobile ? "vertical" : "inline"}
                      onFinish={handleSendInvitation}
                      style={{ marginBottom: 24 }}
                    >
                      <Form.Item
                        name="email"
                        rules={[
                          { required: true, message: "Email required" },
                          { type: "email", message: "Invalid email" },
                        ]}
                        style={isMobile ? { width: "100%" } : { flex: 1, minWidth: 240 }}
                      >
                        <Input placeholder="colleague@company.com" prefix={<UserAddOutlined />} />
                      </Form.Item>
                      <Form.Item>
                        <Button type="primary" htmlType="submit" loading={isSendingInvitation}>
                          Send invitation
                        </Button>
                      </Form.Item>
                    </Form>

                    {invitationsLoading ? (
                      <Spin style={{ marginBottom: 24 }} />
                    ) : (
                      <PendingInvitationsTable
                        workspaceId={workspace.id}
                        invitations={invitations ?? []}
                      />
                    )}
                  </>
                )}

                {membersLoading ? (
                  <Spin />
                ) : (
                  <MembersTable
                    workspaceId={workspace.id}
                    members={members ?? []}
                    currentUserRole={workspace.currentUserRole}
                    currentUserId={user?.id}
                  />
                )}
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}
