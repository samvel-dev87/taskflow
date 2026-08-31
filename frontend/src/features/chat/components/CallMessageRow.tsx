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

function formatCallTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function CallMessageRow({ message, viewerId }: CallMessageRowProps) {
  const missed = isMissedCallForViewer(message, viewerId);
  const rejected = message.callOutcome === "REJECTED";
  const isVideo = getCallIconType(message) === "VIDEO";
  const duration = getCallDurationLabel(message);
  const label = getCallMessageLabel(message, viewerId);
  const isInitiator = message.callInitiatorId === viewerId;

  const tone = missed || rejected ? "danger" : isInitiator ? "outgoing" : "incoming";

  return (
    <div
      className={`messages-bubble-row messages-call-row messages-call-row--${isInitiator ? "own" : "other"}`}
    >
      <div className="messages-call-row__content">
        <div className={`messages-call-pill messages-call-pill--${tone}`}>
          <span className="messages-call-pill__icons" aria-hidden>
            <CallDirectionIcon message={message} viewerId={viewerId} missed={missed} />
            {isVideo ? <VideoCameraOutlined /> : <PhoneOutlined />}
          </span>
          <span className="messages-call-pill__text">
            <span className="messages-call-pill__label">{label}</span>
            {duration && (
              <>
                <span className="messages-call-pill__sep">·</span>
                <span className="messages-call-pill__duration">{duration}</span>
              </>
            )}
          </span>
        </div>
        <time className="messages-call-pill__time" dateTime={message.createdAt}>
          {formatCallTime(message.createdAt)}
        </time>
      </div>
    </div>
  );
}
