import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Badge,
  Button,
  Empty,
  Input,
  Modal,
  Select,
  Space,
  Spin,
  Typography,
} from "antd";
import {
  PhoneOutlined,
  PlusOutlined,
  SearchOutlined,
  SendOutlined,
  VideoCameraOutlined,
  ArrowLeftOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import isToday from "dayjs/plugin/isToday";
import isYesterday from "dayjs/plugin/isYesterday";
import { useAuth } from "@hooks/useAuth";
import { useBreakpoint } from "@hooks/useBreakpoint";
import UserAvatar from "@features/users/components/UserAvatar";
import { useFriends } from "@features/friends/hooks/useFriends";
import ResizableSidebar from "../components/ResizableSidebar";
import CallMessageRow from "../components/CallMessageRow";
import { useChatCall } from "../context/ChatCallProvider";
import {
  useConversations,
  useCreateConversation,
  useMarkConversationRead,
  useMessages,
  useSendMessage,
  flattenMessages,
} from "../hooks/useChat";
import { useChatSocket, useMessagesPageSocket } from "../hooks/useChatSocket";
import { useChatTyping } from "../hooks/useChatTyping";
import type { ChatConversation, ChatMessage } from "../types/chat.types";
import { getMessagePreview } from "../utils/call-message.util";

dayjs.extend(isToday);
dayjs.extend(isYesterday);

const { Text, Title } = Typography;

function conversationTitle(conversation: ChatConversation, currentUserId: string): string {
  if (conversation.type === "GROUP") return conversation.name ?? "Group chat";
  const other = conversation.participants.find((p) => p.userId !== currentUserId);
  return other?.user.name ?? "Direct chat";
}

function conversationAvatar(conversation: ChatConversation, currentUserId: string) {
  if (conversation.type === "GROUP") {
    return { name: conversation.name ?? "Group", avatarUrl: conversation.avatarUrl };
  }
  const other = conversation.participants.find((p) => p.userId !== currentUserId);
  return { name: other?.user.name ?? "?", avatarUrl: other?.user.avatarUrl ?? null };
}

function formatMessageTime(iso: string): string {
  return dayjs(iso).format("HH:mm");
}

function formatListTime(iso: string): string {
  const date = dayjs(iso);
  if (date.isToday()) return date.format("HH:mm");
  if (date.isYesterday()) return "Yesterday";
  return date.format("MMM D");
}

function formatDateDivider(iso: string): string {
  const date = dayjs(iso);
  if (date.isToday()) return "Today";
  if (date.isYesterday()) return "Yesterday";
  return date.format("MMMM D, YYYY");
}

function shouldShowDateDivider(messages: ChatMessage[], index: number): boolean {
  if (index === 0) return true;
  const current = dayjs(messages[index]!.createdAt).startOf("day");
  const previous = dayjs(messages[index - 1]!.createdAt).startOf("day");
  return !current.isSame(previous);
}

export default function MessagesPage() {
  const { user } = useAuth();
  const { isMobile } = useBreakpoint();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get("conversation");
  const [messageText, setMessageText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [groupOpen, setGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupMembers, setGroupMembers] = useState<string[]>([]);
  const messagesScrollRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const restoreScrollRef = useRef<{ height: number; top: number } | null>(null);
  const previousMessageCountRef = useRef(0);

  const { data: conversations, isLoading: conversationsLoading } = useConversations();
  const {
    data: messagesData,
    isLoading: messagesLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useMessages(selectedId);
  const messages = useMemo(() => flattenMessages(messagesData), [messagesData]);
  const { data: friends } = useFriends();
  const { mutate: sendMessage, isPending: sending } = useSendMessage(selectedId ?? "");
  const { mutate: markRead } = useMarkConversationRead(selectedId ?? "");
  const { mutate: createConversation, isPending: creatingGroup } = useCreateConversation();
  const { activeCall, startCall } = useChatCall();

  useMessagesPageSocket();
  useChatSocket(selectedId);

  const selectedConversation = useMemo(
    () => conversations?.find((c) => c.id === selectedId) ?? null,
    [conversations, selectedId],
  );

  const filteredConversations = useMemo(() => {
    if (!conversations) return [];
    const query = searchQuery.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((item) => {
      const title = conversationTitle(item, user!.id).toLowerCase();
      const preview = item.lastMessage?.content.toLowerCase() ?? "";
      return title.includes(query) || preview.includes(query);
    });
  }, [conversations, searchQuery, user]);

  const participantNames = useMemo(() => {
    const map = new Map<string, string>();
    if (!selectedConversation) return map;
    for (const p of selectedConversation.participants) {
      map.set(p.userId, p.user.name);
    }
    return map;
  }, [selectedConversation]);

  const { typingLabel, notifyTyping, stopTyping } = useChatTyping(
    selectedId,
    participantNames,
    user?.id,
  );

  const otherParticipant = useMemo(() => {
    if (!selectedConversation || !user) return null;
    return selectedConversation.participants.find((p) => p.userId !== user.id) ?? null;
  }, [selectedConversation, user]);

  useEffect(() => {
    if (selectedId && messages.length) {
      markRead(undefined);
    }
  }, [selectedId, messages.length, markRead]);

  useEffect(() => {
    isNearBottomRef.current = true;
    previousMessageCountRef.current = 0;
    restoreScrollRef.current = null;
  }, [selectedId]);

  useLayoutEffect(() => {
    const container = messagesScrollRef.current;
    if (!container) return;

    if (restoreScrollRef.current) {
      const { height, top } = restoreScrollRef.current;
      container.scrollTop = top + (container.scrollHeight - height);
      restoreScrollRef.current = null;
      previousMessageCountRef.current = messages.length;
      return;
    }

    const messageCountIncreased = messages.length > previousMessageCountRef.current;
    previousMessageCountRef.current = messages.length;

    if (isNearBottomRef.current || !messageCountIncreased) {
      container.scrollTop = container.scrollHeight;
    }
  }, [selectedId, messages.length, typingLabel]);

  const handleMessagesScroll = useCallback((): void => {
    const container = messagesScrollRef.current;
    if (!container) return;

    isNearBottomRef.current =
      container.scrollHeight - container.scrollTop - container.clientHeight < 80;

    if (container.scrollTop > 80 || !hasNextPage || isFetchingNextPage) return;

    restoreScrollRef.current = {
      height: container.scrollHeight,
      top: container.scrollTop,
    };
    void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const selectConversation = (id: string): void => {
    setSearchParams({ conversation: id });
  };

  const backToList = (): void => {
    setSearchParams({});
  };

  const showConversationList = !isMobile || !selectedId;

  const handleSend = (): void => {
    const trimmed = messageText.trim();
    if (!trimmed || !selectedId) return;
    stopTyping();
    sendMessage(trimmed, { onSuccess: () => setMessageText("") });
  };

  const handleCreateGroup = (): void => {
    if (!groupName.trim() || groupMembers.length === 0) return;
    createConversation(
      { type: "group", name: groupName.trim(), memberIds: groupMembers },
      {
        onSuccess: (conversation) => {
          setGroupOpen(false);
          setGroupName("");
          setGroupMembers([]);
          selectConversation(conversation.id);
        },
      },
    );
  };

  const sidebar = (
    <>
      <div
        style={{
          padding: "16px 16px 12px",
          borderBottom: "1px solid #e5e7eb",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <Title level={5} style={{ margin: 0 }}>
            Chats
          </Title>
          <Button type="text" size="small" icon={<PlusOutlined />} onClick={() => setGroupOpen(true)}>
            Group
          </Button>
        </div>
        <Input
          allowClear
          prefix={<SearchOutlined style={{ color: "#9ca3af" }} />}
          placeholder="Search conversations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ borderRadius: 10 }}
        />
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden" }}>
        {conversationsLoading ? (
          <div style={{ padding: 40, textAlign: "center" }}>
            <Spin />
          </div>
        ) : !filteredConversations.length ? (
          <Empty
            description={searchQuery ? "No matches found" : "No conversations yet"}
            style={{ marginTop: 48 }}
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        ) : (
          filteredConversations.map((item) => {
            const avatar = conversationAvatar(item, user!.id);
            const isActive = item.id === selectedId;
            const title = conversationTitle(item, user!.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectConversation(item.id)}
                style={{
                  width: "100%",
                  border: "none",
                  borderLeft: isActive ? "3px solid #6366f1" : "3px solid transparent",
                  background: isActive ? "#eef2ff" : "transparent",
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  cursor: "pointer",
                  textAlign: "left",
                  transition: "background 0.15s ease",
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.background = "#f9fafb";
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.background = "transparent";
                }}
              >
                <Badge count={item.unreadCount} size="small" offset={[-2, 2]}>
                  <UserAvatar name={avatar.name} avatarUrl={avatar.avatarUrl} size={44} />
                </Badge>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 2 }}>
                    <Text strong ellipsis style={{ fontSize: 14, color: isActive ? "#4338ca" : "#111827" }}>
                      {title}
                    </Text>
                    {item.lastMessage && (
                      <Text type="secondary" style={{ fontSize: 11, flexShrink: 0 }}>
                        {formatListTime(item.lastMessage.createdAt)}
                      </Text>
                    )}
                  </div>
                  <Text
                    type="secondary"
                    ellipsis
                    style={{
                      fontSize: 12,
                      display: "block",
                      color: item.unreadCount > 0 ? "#374151" : "#6b7280",
                      fontWeight: item.unreadCount > 0 ? 500 : 400,
                    }}
                  >
                    {item.lastMessage
                      ? getMessagePreview(item.lastMessage, user!.id)
                      : "No messages yet"}
                  </Text>
                </div>
              </button>
            );
          })
        )}
      </div>
    </>
  );

  return (
    <div
      style={{
        height: isMobile ? "calc(100dvh - 88px)" : "calc(100dvh - 112px)",
        minHeight: isMobile ? 400 : 520,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          flex: 1,
          minHeight: 0,
          background: "#fff",
          border: "1px solid #e5e7eb",
          borderRadius: isMobile ? 12 : 16,
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}
      >
        <ResizableSidebar sidebar={sidebar} showSidebar={showConversationList}>
          {!selectedConversation ? (
            <div
              style={{
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                background: "linear-gradient(180deg, #fafbff 0%, #fff 100%)",
              }}
            >
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: "50%",
                  background: "#eef2ff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                  fontSize: 28,
                  color: "#6366f1",
                }}
              >
                💬
              </div>
              <Title level={4} style={{ marginBottom: 4 }}>
                Your messages
              </Title>
              <Text type="secondary">Select a conversation to start chatting</Text>
            </div>
          ) : (
            <div style={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0 }}>
              <div
                style={{
                  padding: isMobile ? "12px 14px" : "14px 20px",
                  borderBottom: "1px solid #e5e7eb",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexShrink: 0,
                  background: "#fff",
                  gap: 8,
                }}
              >
                <Space size={12} style={{ minWidth: 0, flex: 1 }}>
                  {isMobile && (
                    <Button type="text" icon={<ArrowLeftOutlined />} onClick={backToList} aria-label="Back to conversations" />
                  )}
                  <UserAvatar
                    name={conversationAvatar(selectedConversation, user!.id).name}
                    avatarUrl={conversationAvatar(selectedConversation, user!.id).avatarUrl}
                    size={40}
                  />
                  <div>
                    <Text strong style={{ display: "block", fontSize: 15 }}>
                      {conversationTitle(selectedConversation, user!.id)}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {typingLabel ??
                        (selectedConversation.type === "GROUP"
                          ? `${selectedConversation.participants.length} members`
                          : "Direct message")}
                    </Text>
                  </div>
                </Space>
                {selectedConversation.type === "DIRECT" && otherParticipant && (
                  <Space size={8}>
                    <Button
                      shape="circle"
                      icon={<PhoneOutlined />}
                      disabled={Boolean(activeCall)}
                      title="Audio call"
                      onClick={() =>
                        void startCall({
                          conversationId: selectedConversation.id,
                          callType: "audio",
                          remoteUserId: otherParticipant.userId,
                          remoteName: otherParticipant.user.name,
                          remoteAvatarUrl: otherParticipant.user.avatarUrl,
                        })
                      }
                    />
                    <Button
                      shape="circle"
                      icon={<VideoCameraOutlined />}
                      disabled={Boolean(activeCall)}
                      title="Video call"
                      onClick={() =>
                        void startCall({
                          conversationId: selectedConversation.id,
                          callType: "video",
                          remoteUserId: otherParticipant.userId,
                          remoteName: otherParticipant.user.name,
                          remoteAvatarUrl: otherParticipant.user.avatarUrl,
                        })
                      }
                    />
                  </Space>
                )}
              </div>

              <div
                ref={messagesScrollRef}
                onScroll={handleMessagesScroll}
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: "auto",
                  overflowX: "hidden",
                  padding: "20px 24px",
                  background: "#f8fafc",
                }}
              >
                {messagesLoading ? (
                  <div style={{ display: "flex", justifyContent: "center", paddingTop: 40 }}>
                    <Spin />
                  </div>
                ) : !messages.length ? (
                  <Empty description="No messages yet. Say hello!" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {(isFetchingNextPage || hasNextPage) && (
                      <div style={{ display: "flex", justifyContent: "center", padding: "8px 0 16px" }}>
                        {isFetchingNextPage ? (
                          <Spin size="small" />
                        ) : (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            Scroll up for older messages
                          </Text>
                        )}
                      </div>
                    )}
                    {messages.map((msg, index) => {
                      const isOwn = msg.senderId === user?.id;
                      const showDate = shouldShowDateDivider(messages, index);

                      if (msg.type === "CALL") {
                        return (
                          <div key={msg.id}>
                            {showDate && (
                              <div style={{ display: "flex", justifyContent: "center", margin: "16px 0 12px" }}>
                                <Text
                                  style={{
                                    fontSize: 11,
                                    color: "#6b7280",
                                    background: "#e5e7eb",
                                    padding: "4px 12px",
                                    borderRadius: 999,
                                  }}
                                >
                                  {formatDateDivider(msg.createdAt)}
                                </Text>
                              </div>
                            )}
                            <CallMessageRow message={msg} viewerId={user!.id} />
                          </div>
                        );
                      }

                      return (
                        <div key={msg.id}>
                          {showDate && (
                            <div style={{ display: "flex", justifyContent: "center", margin: "16px 0 12px" }}>
                              <Text
                                style={{
                                  fontSize: 11,
                                  color: "#6b7280",
                                  background: "#e5e7eb",
                                  padding: "4px 12px",
                                  borderRadius: 999,
                                }}
                              >
                                {formatDateDivider(msg.createdAt)}
                              </Text>
                            </div>
                          )}
                          <div
                            style={{
                              display: "flex",
                              justifyContent: isOwn ? "flex-end" : "flex-start",
                              marginBottom: 8,
                            }}
                          >
                            <div
                              style={{
                                maxWidth: "min(72%, 520px)",
                                padding: "10px 14px",
                                borderRadius: isOwn ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                                background: isOwn ? "linear-gradient(135deg, #6366f1, #7c3aed)" : "#fff",
                                color: isOwn ? "#fff" : "#111827",
                                boxShadow: isOwn ? "0 1px 2px rgba(99,102,241,0.25)" : "0 1px 2px rgba(0,0,0,0.06)",
                                border: isOwn ? "none" : "1px solid #e5e7eb",
                              }}
                            >
                              {!isOwn && selectedConversation.type === "GROUP" && (
                                <Text
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 600,
                                    color: "#6366f1",
                                    display: "block",
                                    marginBottom: 4,
                                  }}
                                >
                                  {msg.sender.name}
                                </Text>
                              )}
                              <div style={{ fontSize: 14, lineHeight: 1.5, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                {msg.content}
                              </div>
                              <Text
                                style={{
                                  fontSize: 10,
                                  display: "block",
                                  marginTop: 6,
                                  textAlign: "right",
                                  color: isOwn ? "rgba(255,255,255,0.75)" : "#9ca3af",
                                }}
                              >
                                {formatMessageTime(msg.createdAt)}
                              </Text>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {typingLabel && (
                  <Text type="secondary" italic style={{ fontSize: 12, display: "block", marginTop: 4 }}>
                    {typingLabel}
                  </Text>
                )}
              </div>

              <div
                style={{
                  padding: "16px 20px",
                  borderTop: "1px solid #e5e7eb",
                  background: "#fff",
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: 10,
                    alignItems: "flex-end",
                    background: "#f3f4f6",
                    borderRadius: 14,
                    padding: "8px 10px 8px 14px",
                    border: "1px solid #e5e7eb",
                  }}
                >
                  <Input.TextArea
                    variant="borderless"
                    value={messageText}
                    onChange={(e) => {
                      setMessageText(e.target.value);
                      if (e.target.value.trim()) notifyTyping();
                      else stopTyping();
                    }}
                    onBlur={stopTyping}
                    placeholder="Write a message..."
                    autoSize={{ minRows: 1, maxRows: 5 }}
                    style={{ flex: 1, padding: 0, background: "transparent" }}
                    onPressEnter={(e) => {
                      if (!e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                  />
                  <Button
                    type="primary"
                    shape="circle"
                    icon={<SendOutlined />}
                    loading={sending}
                    onClick={handleSend}
                    disabled={!messageText.trim()}
                    style={{ flexShrink: 0 }}
                  />
                </div>
                <Text type="secondary" style={{ fontSize: 11, marginTop: 8, display: "block" }}>
                  Enter to send · Shift+Enter for new line
                </Text>
              </div>
            </div>
          )}
        </ResizableSidebar>
      </div>

      <Modal
        title="Create group chat"
        open={groupOpen}
        onCancel={() => setGroupOpen(false)}
        onOk={handleCreateGroup}
        confirmLoading={creatingGroup}
        okText="Create group"
      >
        <Space direction="vertical" style={{ width: "100%" }} size={12}>
          <Input placeholder="Group name" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
          <Select
            mode="multiple"
            placeholder="Add friends"
            style={{ width: "100%" }}
            value={groupMembers}
            onChange={setGroupMembers}
            options={friends?.map((f) => ({ value: f.userId, label: f.user.name })) ?? []}
          />
        </Space>
      </Modal>
    </div>
  );
}
