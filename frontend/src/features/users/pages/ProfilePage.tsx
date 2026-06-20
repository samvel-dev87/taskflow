import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  Divider,
  Form,
  Input,
  Spin,
  Typography,
  Upload,
  message,
} from "antd";
import { CameraOutlined, LockOutlined, UserOutlined } from "@ant-design/icons";
import type { UploadProps } from "antd";
import UserAvatar from "@features/users/components/UserAvatar";
import {
  useChangePassword,
  useProfile,
  useUpdateProfile,
  useUploadAvatar,
} from "../hooks/useProfile";
import { useLogout } from "@features/auth/hooks/useLogout";
import { extractApiError } from "@/lib/error.util";

const { Title, Text } = Typography;

interface ProfileFormValues {
  name: string;
}

interface PasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const [profileForm] = Form.useForm<ProfileFormValues>();
  const [passwordForm] = Form.useForm<PasswordFormValues>();
  const { data: profile, isLoading, error } = useProfile();
  const { mutate: updateProfile, isPending: isUpdating, error: updateError } = useUpdateProfile();
  const { mutate: uploadAvatar, isPending: isUploading, error: uploadError } = useUploadAvatar();
  const { mutate: changePassword, isPending: isChangingPassword, error: passwordError } =
    useChangePassword();
  const { mutate: logout } = useLogout();

  useEffect(() => {
    if (profile) {
      profileForm.setFieldsValue({ name: profile.name });
    }
  }, [profile, profileForm]);

  if (isLoading) {
    return (
      <div style={{ textAlign: "center", padding: 60 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (error || !profile) {
    return <Alert type="error" message="Could not load your profile" />;
  }

  const handleProfileSave = (values: ProfileFormValues): void => {
    updateProfile({ name: values.name });
  };

  const handlePasswordChange = (values: PasswordFormValues): void => {
    changePassword(
      {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      },
      {
        onSuccess: () => {
          passwordForm.resetFields();
          logout(undefined, { onSuccess: () => navigate("/login", { replace: true }) });
        },
      },
    );
  };

  const avatarUploadProps: UploadProps = {
    accept: "image/jpeg,image/png,image/gif,image/webp",
    showUploadList: false,
    disabled: isUploading,
    beforeUpload: (file) => {
      if (file.size > 2 * 1024 * 1024) {
        message.error("Avatar must be 2MB or smaller");
        return Upload.LIST_IGNORE;
      }
      uploadAvatar(file, {
        onSuccess: () => message.success("Avatar updated"),
        onError: (err) => message.error(extractApiError(err)),
      });
      return false;
    },
  };

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <Title level={3} style={{ marginBottom: 24 }}>
        Profile settings
      </Title>

      <Card style={{ marginBottom: 24 }}>
        <div className="profile-header-row" style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 24 }}>
          <Upload {...avatarUploadProps}>
            <div
              style={{
                position: "relative",
                cursor: "pointer",
                width: 80,
                height: 80,
                display: "inline-block",
              }}
            >
              <UserAvatar
                key={profile.avatarUrl ?? "default"}
                name={profile.name}
                avatarUrl={profile.avatarUrl}
                size={80}
                style={{ fontSize: 28, fontWeight: 600 }}
              />
              <span
                style={{
                  position: "absolute",
                  right: 2,
                  bottom: 2,
                  width: 28,
                  height: 28,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "#fff",
                  borderRadius: "50%",
                  boxShadow: "0 1px 4px rgba(0, 0, 0, 0.15)",
                  border: "2px solid #fff",
                  color: "#6366f1",
                  fontSize: 14,
                  lineHeight: 1,
                }}
              >
                <CameraOutlined />
              </span>
            </div>
          </Upload>
          <div>
            <Title level={4} style={{ margin: 0 }}>
              {profile.name}
            </Title>
            <Text type="secondary">{profile.email}</Text>
            <div style={{ marginTop: 4 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Click avatar to upload (max 2MB, JPEG/PNG/GIF/WebP)
              </Text>
            </div>
          </div>
        </div>

        {uploadError && (
          <Alert type="error" message={extractApiError(uploadError)} style={{ marginBottom: 16 }} showIcon />
        )}

        {updateError && (
          <Alert type="error" message={extractApiError(updateError)} style={{ marginBottom: 16 }} showIcon />
        )}

        <Form form={profileForm} layout="vertical" onFinish={handleProfileSave}>
          <Form.Item
            name="name"
            label="Display name"
            rules={[
              { required: true, message: "Name is required" },
              { min: 2, message: "Name must be at least 2 characters" },
              { max: 60, message: "Name must not exceed 60 characters" },
            ]}
          >
            <Input prefix={<UserOutlined />} placeholder="Your name" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={isUpdating}>
              Save profile
            </Button>
          </Form.Item>
        </Form>
      </Card>

      {profile.hasPassword && (
        <Card title="Change password">
          {passwordError && (
            <Alert
              type="error"
              message={extractApiError(passwordError)}
              style={{ marginBottom: 16 }}
              showIcon
            />
          )}

          <Form form={passwordForm} layout="vertical" onFinish={handlePasswordChange}>
            <Form.Item
              name="currentPassword"
              label="Current password"
              rules={[{ required: true, message: "Current password is required" }]}
            >
              <Input.Password prefix={<LockOutlined />} />
            </Form.Item>

            <Form.Item
              name="newPassword"
              label="New password"
              rules={[
                { required: true, message: "New password is required" },
                { min: 8, message: "Password must be at least 8 characters" },
                {
                  pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                  message: "Must include uppercase, lowercase, and a number",
                },
              ]}
            >
              <Input.Password prefix={<LockOutlined />} />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label="Confirm new password"
              dependencies={["newPassword"]}
              rules={[
                { required: true, message: "Please confirm your password" },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("newPassword") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error("Passwords do not match"));
                  },
                }),
              ]}
            >
              <Input.Password prefix={<LockOutlined />} />
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" loading={isChangingPassword}>
                Change password
              </Button>
            </Form.Item>
          </Form>
        </Card>
      )}

      {!profile.hasPassword && (
        <Card>
          <Text type="secondary">
            This account uses Google sign-in. Password changes are not available.
          </Text>
        </Card>
      )}

      <Divider />

      <Text type="secondary" style={{ fontSize: 12 }}>
        Member since {new Date(profile.createdAt).toLocaleDateString()}
      </Text>
    </div>
  );
}
