import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Empty, Input, Popconfirm, Space, Spin, Tabs, Typography } from "antd";
import { MessageOutlined, UserAddOutlined, UserDeleteOutlined } from "@ant-design/icons";
import UserAvatar from "@features/users/components/UserAvatar";
import { chatApi } from "@features/chat/api/chat.api";
import {
  useFriendRequests,
  useFriendSuggestions,
  useFriends,
  useRemoveFriend,
  useRespondFriendRequest,
  useSendFriendRequest,
} from "../hooks/useFriends";
import { extractApiError } from "@/lib/error.util";

const { Title, Text } = Typography;

export default function FriendsPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const { data: friends, isLoading: friendsLoading } = useFriends();
  const { data: requests, isLoading: requestsLoading } = useFriendRequests();
  const { data: suggestions, isLoading: suggestionsLoading } = useFriendSuggestions();
  const { mutate: sendRequest, isPending: sending, error: sendError } = useSendFriendRequest();
  const { mutate: respondRequest, isPending: responding } = useRespondFriendRequest();
  const { mutate: removeFriend } = useRemoveFriend();

  const startDirectChat = async (userId: string): Promise<void> => {
    const conversation = await chatApi.createConversation({ type: "direct", userId });
    navigate(`/messages?conversation=${conversation.id}`);
  };

  const handleSendByEmail = (): void => {
    const trimmed = email.trim();
    if (!trimmed) return;
    sendRequest({ email: trimmed }, { onSuccess: () => setEmail("") });
  };

  return (
    <div>
      <Title level={3} style={{ marginTop: 0 }}>
        Friends
      </Title>
      <Text type="secondary">Connect with teammates and people across TaskFlow.</Text>

      <Card style={{ marginTop: 20, marginBottom: 20, borderRadius: 12 }}>
        <Space.Compact style={{ width: "100%", maxWidth: 480 }}>
          <Input
            placeholder="Add friend by email..."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onPressEnter={handleSendByEmail}
          />
          <Button type="primary" icon={<UserAddOutlined />} loading={sending} onClick={handleSendByEmail}>
            Send request
          </Button>
        </Space.Compact>
        {sendError && (
          <Text type="danger" style={{ display: "block", marginTop: 8 }}>
            {extractApiError(sendError)}
          </Text>
        )}
      </Card>

      <Tabs
        items={[
          {
            key: "friends",
            label: `Friends (${friends?.length ?? 0})`,
            children: friendsLoading ? (
              <Spin />
            ) : !friends?.length ? (
              <Empty description="No friends yet" />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {friends.map((friend) => (
                  <Card key={friend.userId} size="small" style={{ borderRadius: 10 }}>
                    <div
                      className="responsive-card-row"
                      style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}
                    >
                      <Space>
                        <UserAvatar name={friend.user.name} avatarUrl={friend.user.avatarUrl} />
                        <div>
                          <div style={{ fontWeight: 500 }}>{friend.user.name}</div>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {friend.user.email}
                          </Text>
                        </div>
                      </Space>
                      <Space>
                        <Button icon={<MessageOutlined />} onClick={() => void startDirectChat(friend.userId)}>
                          Message
                        </Button>
                        <Popconfirm title="Remove this friend?" onConfirm={() => removeFriend(friend.userId)}>
                          <Button danger icon={<UserDeleteOutlined />} />
                        </Popconfirm>
                      </Space>
                    </div>
                  </Card>
                ))}
              </div>
            ),
          },
          {
            key: "requests",
            label: `Requests (${(requests?.incoming.length ?? 0) + (requests?.outgoing.length ?? 0)})`,
            children: requestsLoading ? (
              <Spin />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div>
                  <Title level={5}>Incoming</Title>
                  {!requests?.incoming.length ? (
                    <Empty description="No incoming requests" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  ) : (
                    requests.incoming.map((req) => (
                      <Card key={req.id} size="small" style={{ marginBottom: 8, borderRadius: 10 }}>
                        <div
                          className="responsive-card-row"
                          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}
                        >
                          <Space>
                            <UserAvatar name={req.sender.name} avatarUrl={req.sender.avatarUrl} />
                            <span>{req.sender.name}</span>
                          </Space>
                          <Space>
                            <Button
                              type="primary"
                              loading={responding}
                              onClick={() => respondRequest({ id: req.id, action: "accept" })}
                            >
                              Accept
                            </Button>
                            <Button onClick={() => respondRequest({ id: req.id, action: "decline" })}>Decline</Button>
                          </Space>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
                <div>
                  <Title level={5}>Outgoing</Title>
                  {!requests?.outgoing.length ? (
                    <Empty description="No outgoing requests" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  ) : (
                    requests.outgoing.map((req) => (
                      <Card key={req.id} size="small" style={{ marginBottom: 8, borderRadius: 10 }}>
                        <Space>
                          <UserAvatar name={req.receiver.name} avatarUrl={req.receiver.avatarUrl} />
                          <span>
                            {req.receiver.name} — <Text type="secondary">pending</Text>
                          </span>
                        </Space>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            ),
          },
          {
            key: "suggestions",
            label: "Suggestions",
            children: suggestionsLoading ? (
              <Spin />
            ) : !suggestions?.length ? (
              <Empty description="No suggestions — join a workspace to find teammates" />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {suggestions.map((s) => (
                  <Card key={s.user.id} size="small" style={{ borderRadius: 10 }}>
                    <div
                      className="responsive-card-row"
                      style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}
                    >
                      <Space>
                        <UserAvatar name={s.user.name} avatarUrl={s.user.avatarUrl} />
                        <div>
                          <div style={{ fontWeight: 500 }}>{s.user.name}</div>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {s.sharedWorkspaceCount} shared workspace{s.sharedWorkspaceCount !== 1 ? "s" : ""}
                          </Text>
                        </div>
                      </Space>
                      <Button icon={<UserAddOutlined />} onClick={() => sendRequest({ userId: s.user.id })}>
                        Add friend
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
