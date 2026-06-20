import { Typography } from "antd";
import {
  PhoneOutlined,
  VideoCameraOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  CloseCircleOutlined,
} from "@ant-design/icons";
import type { ChatMessage } from "../types/chat.types";
import {
  getCallDurationLabel,
  getCallIconType,
  getCallMessageLabel,
  isMissedCallForViewer,
} from "../utils/call-message.util";

const { Text } = Typography;

interface CallMessageRowProps {
  message: ChatMessage;
  viewerId: string;
}

function CallDirectionIcon({
  message,
  viewerId,
  missed,
}: {
  message: ChatMessage;
  viewerId: string;
  missed: boolean;
}) {
  if (missed) return <CloseCircleOutlined style={{ fontSize: 14 }} />;
  if (message.callOutcome === "REJECTED") return <CloseCircleOutlined style={{ fontSize: 14 }} />;
  if (message.callInitiatorId === viewerId) {
    return <ArrowUpOutlined style={{ fontSize: 12 }} />;
  }
  return <ArrowDownOutlined style={{ fontSize: 12 }} />;
}

export default function CallMessageRow({ message, viewerId }: CallMessageRowProps) {
  const missed = isMissedCallForViewer(message, viewerId);
  const rejected = message.callOutcome === "REJECTED";
  const isVideo = getCallIconType(message) === "VIDEO";
  const duration = getCallDurationLabel(message);
  const label = getCallMessageLabel(message, viewerId);
  const isInitiator = message.callInitiatorId === viewerId;

  const accent = missed || rejected ? "#ef4444" : isInitiator ? "#6366f1" : "#059669";
  const background =
    missed || rejected
      ? "rgba(239, 68, 68, 0.08)"
      : isInitiator
        ? "rgba(99, 102, 241, 0.08)"
        : "rgba(5, 150, 105, 0.08)";

  return (
    <div
      style={{
        display: "flex",
        justifyContent: isInitiator ? "flex-end" : "flex-start",
        margin: "10px 0 14px",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          flexDirection: "column",
          alignItems: isInitiator ? "flex-end" : "flex-start",
          gap: 4,
          maxWidth: "min(72%, 520px)",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 16px",
            borderRadius: isInitiator ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
            background,
            color: accent,
            fontSize: 13,
            fontWeight: 500,
            border: `1px solid ${missed || rejected ? "rgba(239,68,68,0.15)" : isInitiator ? "rgba(99,102,241,0.12)" : "rgba(5,150,105,0.12)"}`,
          }}
        >
          <CallDirectionIcon message={message} viewerId={viewerId} missed={missed} />
          {isVideo ? (
            <VideoCameraOutlined style={{ fontSize: 14 }} />
          ) : (
            <PhoneOutlined style={{ fontSize: 14 }} />
          )}
          <span>{label}</span>
          {duration && (
            <Text style={{ fontSize: 12, color: accent, marginLeft: 2 }}>{duration}</Text>
          )}
        </div>
        <Text type="secondary" style={{ fontSize: 11 }}>
          {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </Text>
      </div>
    </div>
  );
}
