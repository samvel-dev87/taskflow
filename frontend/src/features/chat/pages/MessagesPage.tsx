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
  DownOutlined,
  PhoneOutlined,
  PlusOutlined,
  SearchOutlined,
  SendOutlined,
  VideoCameraOutlined,
  UnorderedListOutlined,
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
import "./messages-page.css";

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

function DateDivider({ date }: { date: string }) {
  return (
    <div className="messages-date-divider">
      <span className="messages-date-divider__pill">{formatDateDivider(date)}</span>
    </div>
  );
}

export default function MessagesPage() {
  const { user } = useAuth();
  const { isMobile, isTablet } = useBreakpoint();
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
  const pendingInitialScrollRef = useRef(true);
  const lastSeenAtBottomCountRef = useRef(0);
  const messagesLengthRef = useRef(0);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [newMessagesBelow, setNewMessagesBelow] = useState(0);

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

  const selectedAvatar = useMemo(() => {
    if (!selectedConversation || !user) return null;
    return conversationAvatar(selectedConversation, user.id);
  }, [selectedConversation, user]);

  useEffect(() => {
    if (selectedId && messages.length) {
      markRead(undefined);
    }
  }, [selectedId, messages.length, markRead]);

  useEffect(() => {
    messagesLengthRef.current = messages.length;
  }, [messages.length]);

  useEffect(() => {
    isNearBottomRef.current = true;
    previousMessageCountRef.current = 0;
    restoreScrollRef.current = null;
    pendingInitialScrollRef.current = true;
    lastSeenAtBottomCountRef.current = 0;
    setIsNearBottom(true);
    setNewMessagesBelow(0);
  }, [selectedId]);

  const scrollMessagesToBottom = useCallback((behavior: ScrollBehavior = "auto"): void => {
    const container = messagesScrollRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior });
  }, []);

  const goToLatestMessages = useCallback((): void => {
    scrollMessagesToBottom("instant");
    isNearBottomRef.current = true;
    setIsNearBottom(true);
    lastSeenAtBottomCountRef.current = messagesLengthRef.current;
    setNewMessagesBelow(0);
  }, [scrollMessagesToBottom]);

  useEffect(() => {
    if (messagesLoading || pendingInitialScrollRef.current) return;
    if (isNearBottomRef.current) {
      lastSeenAtBottomCountRef.current = messages.length;
      setNewMessagesBelow(0);
      return;
    }

    const unseenCount = messages.length - lastSeenAtBottomCountRef.current;
    if (unseenCount <= 0) return;

    const newMessages = messages.slice(-unseenCount);
    const fromOthers = newMessages.filter((message) => message.senderId !== user?.id).length;
    if (fromOthers > 0) {
      setNewMessagesBelow(fromOthers);
    }
  }, [messages, messagesLoading, user?.id]);

  useLayoutEffect(() => {
    const container = messagesScrollRef.current;
    if (!container || messagesLoading) return;

    if (restoreScrollRef.current) {
      const { height, top } = restoreScrollRef.current;
      container.scrollTop = top + (container.scrollHeight - height);
      restoreScrollRef.current = null;
      previousMessageCountRef.current = messages.length;
      return;
    }

    if (pendingInitialScrollRef.current) {
      scrollMessagesToBottom("instant");
      pendingInitialScrollRef.current = false;
      previousMessageCountRef.current = messages.length;
      lastSeenAtBottomCountRef.current = messages.length;
      isNearBottomRef.current = true;
      setIsNearBottom(true);
      setNewMessagesBelow(0);
      return;
    }

    const messageCountIncreased = messages.length > previousMessageCountRef.current;
    previousMessageCountRef.current = messages.length;

    if (messageCountIncreased && isNearBottomRef.current) {
      scrollMessagesToBottom("instant");
    }
  }, [selectedId, messages.length, messagesLoading, scrollMessagesToBottom]);

  const handleMessagesScroll = useCallback((): void => {
    const container = messagesScrollRef.current;
    if (!container) return;

    const nearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight < 80;
    isNearBottomRef.current = nearBottom;
    setIsNearBottom(nearBottom);
    if (nearBottom) {
      lastSeenAtBottomCountRef.current = messagesLengthRef.current;
      setNewMessagesBelow(0);
    }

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

  const openFullConversationList = (): void => {
    setSearchParams({});
  };

  const showFullSidebar = !isMobile || !selectedId;
  const showCompactRail = isMobile && Boolean(selectedId);

  const pageClassName = [
    "messages-page",
    isMobile ? "messages-page--mobile" : "",
    isTablet ? "messages-page--tablet" : "",
    showCompactRail ? "messages-page--compact-rail" : "",
    showFullSidebar && isMobile ? "messages-page--list-only" : "",
  ]
    .filter(Boolean)
    .join(" ");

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
      <div className={`messages-sidebar__header${showCompactRail ? " messages-sidebar__header--compact" : ""}`}>
        <div className="messages-sidebar__title-row">
          {!showCompactRail && (
            <Title level={5} className="messages-sidebar__title">
              Messages
            </Title>
          )}
          <Button
            type="text"
            size="small"
            icon={<PlusOutlined />}
            className="messages-sidebar__new-btn"
            onClick={() => setGroupOpen(true)}
            aria-label="New group"
          >
            {!showCompactRail && "New group"}
          </Button>
        </div>
        {!showCompactRail && (
          <Input
            allowClear
            prefix={<SearchOutlined className="messages-sidebar__search-icon" />}
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="messages-sidebar__search"
          />
        )}
      </div>
      <div className="messages-sidebar__list">
        {conversationsLoading ? (
          <div className="messages-sidebar__loading">
            <Spin />
          </div>
        ) : !filteredConversations.length ? (
          <Empty
            description={searchQuery ? "No matches found" : "No conversations yet"}
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        ) : (
          filteredConversations.map((item) => {
            const avatar = conversationAvatar(item, user!.id);
            const isActive = item.id === selectedId;
            const title = conversationTitle(item, user!.id);
            const hasUnread = item.unreadCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectConversation(item.id)}
                className={`messages-conversation${isActive ? " messages-conversation--active" : ""}${showCompactRail ? " messages-conversation--compact" : ""}`}
                aria-label={title}
                title={showCompactRail ? title : undefined}
              >
                <Badge count={item.unreadCount} size="small" offset={[-2, 2]}>
                  <UserAvatar
                    name={avatar.name}
                    avatarUrl={avatar.avatarUrl}
                    size={showCompactRail ? 36 : isMobile ? 40 : 44}
                  />
                </Badge>
                {!showCompactRail && (
                  <div className="messages-conversation__meta">
                  <div className="messages-conversation__row">
                    <Text strong ellipsis className="messages-conversation__name">
                      {title}
                    </Text>
                    {item.lastMessage && (
                      <span className="messages-conversation__time">
                        {formatListTime(item.lastMessage.createdAt)}
                      </span>
                    )}
                  </div>
                  <Text
                    ellipsis
                    className={`messages-conversation__preview${hasUnread ? " messages-conversation__preview--unread" : ""}`}
                  >
                    {item.lastMessage
                      ? getMessagePreview(item.lastMessage, user!.id)
                      : "No messages yet"}
                  </Text>
                </div>
                )}
              </button>
            );
          })
        )}
      </div>
      {showCompactRail && (
        <div className="messages-sidebar__compact-footer">
          <Button
            type="text"
            icon={<UnorderedListOutlined />}
            onClick={openFullConversationList}
            aria-label="All conversations"
            className="messages-sidebar__list-btn"
          />
        </div>
      )}
    </>
  );

  return (
    <div className={pageClassName}>
      <div className="messages-page__shell">
        <ResizableSidebar
          sidebar={sidebar}
          showSidebar={showFullSidebar}
          showCompactRail={showCompactRail}
          defaultWidth={isTablet ? 280 : 320}
          minWidth={isTablet ? 220 : 240}
          maxWidth={isTablet ? 360 : 420}
        >
          {!selectedConversation ? (
            <div className="messages-empty">
              <div className="messages-empty__icon" aria-hidden>
                💬
              </div>
              <Title level={4} className="messages-empty__title">
                Your messages
              </Title>
              <Text type="secondary">
                Pick a conversation from the list or start a chat from Friends
              </Text>
            </div>
          ) : (
            <div className="messages-chat">
              <header className="messages-chat__header">
                <div className="messages-chat__header-info">
                  {selectedAvatar && (
                    <UserAvatar
                      name={selectedAvatar.name}
                      avatarUrl={selectedAvatar.avatarUrl}
                      size={isMobile ? 36 : 40}
                    />
                  )}
                  <div className="messages-chat__header-text">
                    <Text strong ellipsis className="messages-chat__title">
                      {conversationTitle(selectedConversation, user!.id)}
                    </Text>
                    <Text
                      ellipsis
                      className={`messages-chat__subtitle${typingLabel && isNearBottom ? " messages-chat__subtitle--typing" : ""}`}
                    >
                      {typingLabel && isNearBottom
                        ? typingLabel
                        : selectedConversation.type === "GROUP"
                          ? `${selectedConversation.participants.length} members`
                          : "Direct message"}
                    </Text>
                  </div>
                </div>
                {selectedConversation.type === "DIRECT" && otherParticipant && (
                  <div className="messages-chat__actions">
                    <Button
                      shape="circle"
                      icon={<PhoneOutlined />}
                      disabled={Boolean(activeCall)}
                      title="Audio call"
                      aria-label="Audio call"
                      className="messages-chat__action-btn"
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
                      aria-label="Video call"
                      className="messages-chat__action-btn"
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
                  </div>
                )}
              </header>

              <div
                className={`messages-chat__body${typingLabel && !isNearBottom ? " messages-chat__body--typing-visible" : ""}`}
              >
                <div
                  ref={messagesScrollRef}
                  onScroll={handleMessagesScroll}
                  className="messages-chat__scroll"
                >
                  {messagesLoading ? (
                    <div className="messages-chat__loading">
                      <Spin />
                    </div>
                  ) : !messages.length ? (
                    <Empty description="No messages yet. Say hello!" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  ) : (
                    <div className="messages-chat__messages">
                      {(isFetchingNextPage || hasNextPage) && (
                        <div className="messages-chat__load-more">
                          {isFetchingNextPage ? (
                            <Spin size="small" />
                          ) : (
                            <Text type="secondary" className="messages-chat__load-more-hint">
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
                              {showDate && <DateDivider date={msg.createdAt} />}
                              <CallMessageRow message={msg} viewerId={user!.id} />
                            </div>
                          );
                        }

                        return (
                          <div key={msg.id}>
                            {showDate && <DateDivider date={msg.createdAt} />}
                            <div
                              className={`messages-bubble-row${isOwn ? " messages-bubble-row--own" : " messages-bubble-row--other"}`}
                            >
                              <div className={`messages-bubble${isOwn ? " messages-bubble--own" : " messages-bubble--other"}`}>
                                {!isOwn && selectedConversation.type === "GROUP" && (
                                  <span className="messages-bubble__sender">{msg.sender.name}</span>
                                )}
                                <div>{msg.content}</div>
                                <span className="messages-bubble__time">{formatMessageTime(msg.createdAt)}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {typingLabel && !isNearBottom && (
                  <div className="messages-chat__typing-float" aria-live="polite">
                    {typingLabel}
                  </div>
                )}

                {newMessagesBelow > 0 && !isNearBottom && (
                  <Button
                    type="primary"
                    size="small"
                    icon={<DownOutlined />}
                    className="messages-chat__new-messages-btn"
                    onClick={goToLatestMessages}
                  >
                    <span className="messages-chat__new-messages-label messages-chat__new-messages-label--desktop">
                      {newMessagesBelow === 1 ? "New message" : `${newMessagesBelow} new messages`} — go to latest
                    </span>
                    <span className="messages-chat__new-messages-label messages-chat__new-messages-label--mobile">
                      {newMessagesBelow === 1 ? "New message" : `${newMessagesBelow} new`} ↓
                    </span>
                  </Button>
                )}
              </div>

              <footer className="messages-composer">
                <div className="messages-composer__box">
                  <div className="messages-composer__field">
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
                      autoSize={{ minRows: 1, maxRows: isMobile ? 4 : 5 }}
                      classNames={{ textarea: "messages-composer__textarea" }}
                      onPressEnter={(e) => {
                        if (!e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                    />
                  </div>
                  <Button
                    type="primary"
                    shape="circle"
                    icon={<SendOutlined />}
                    loading={sending}
                    onClick={handleSend}
                    disabled={!messageText.trim()}
                    className="messages-composer__send"
                    aria-label="Send message"
                  />
                </div>
                <Text type="secondary" className="messages-composer__hint">
                  Enter to send · Shift+Enter for new line
                </Text>
              </footer>
            </div>
          )}
        </ResizableSidebar>
      </div>

      <Modal
        title="Create group chat"
        className="messages-group-modal"
        open={groupOpen}
        onCancel={() => setGroupOpen(false)}
        onOk={handleCreateGroup}
        confirmLoading={creatingGroup}
        okText="Create group"
        destroyOnClose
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
