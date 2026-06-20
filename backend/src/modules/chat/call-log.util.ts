import type { ChatCallOutcome, ChatCallType } from "@prisma/client";

export function buildCallLogPreview(
  callType: ChatCallType,
  outcome: ChatCallOutcome,
  durationSeconds?: number,
): string {
  const medium = callType === "VIDEO" ? "Video call" : "Voice call";

  switch (outcome) {
    case "COMPLETED":
      if (durationSeconds && durationSeconds > 0) {
        const minutes = Math.floor(durationSeconds / 60);
        const seconds = durationSeconds % 60;
        const duration = `${minutes}:${seconds.toString().padStart(2, "0")}`;
        return `${medium} · ${duration}`;
      }
      return medium;
    case "REJECTED":
      return "Call declined";
    case "MISSED":
      return `Missed ${callType === "VIDEO" ? "video" : "voice"} call`;
    case "CANCELLED":
      return "Cancelled call";
    default:
      return medium;
  }
}

export function toSocketCallType(callType: "audio" | "video"): ChatCallType {
  return callType === "video" ? "VIDEO" : "AUDIO";
}
