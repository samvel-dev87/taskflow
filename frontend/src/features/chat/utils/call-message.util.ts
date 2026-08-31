import type { ChatCallOutcome, ChatCallType, ChatMessage } from "../types/chat.types";

function formatCallDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function getCallMessageLabel(message: ChatMessage, viewerId: string): string {
  const isInitiator = message.callInitiatorId === viewerId;
  const isVideo = message.callType === "VIDEO";
  const voiceLabel = isVideo ? "video call" : "voice call";

  switch (message.callOutcome) {
    case "COMPLETED":
      if (isInitiator) return `Outgoing ${voiceLabel}`;
      return `Incoming ${voiceLabel}`;
    case "REJECTED":
      return isInitiator ? "Call declined" : "Declined call";
    case "MISSED":
      return isInitiator ? "No answer" : `Missed ${voiceLabel}`;
    case "CANCELLED":
      return isInitiator ? "Cancelled call" : `Missed ${voiceLabel}`;
    default:
      return isVideo ? "Video call" : "Voice call";
  }
}

export function isMissedCallForViewer(message: ChatMessage, viewerId: string): boolean {
  if (message.type !== "CALL") return false;
  if (message.callInitiatorId === viewerId) return false;
  return message.callOutcome === "MISSED" || message.callOutcome === "CANCELLED";
}

export function getCallDurationLabel(message: ChatMessage): string | null {
  if (message.callOutcome !== "COMPLETED" || message.callDurationSeconds == null) return null;
  return formatCallDuration(message.callDurationSeconds);
}

export function getMessagePreview(message: ChatMessage, viewerId: string): string {
  if (message.type === "CALL") {
    const label = getCallMessageLabel(message, viewerId);
    const duration = getCallDurationLabel(message);
    return duration ? `${label} · ${duration}` : label;
  }
  return message.content;
}

export function getCallIconType(message: ChatMessage): ChatCallType {
  return message.callType ?? "AUDIO";
}

export function getCallOutcomeForDisplay(message: ChatMessage): ChatCallOutcome | null {
  return message.callOutcome;
}
