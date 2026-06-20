export interface CallSession {
  callId: string;
  conversationId: string;
  initiatorId: string;
  callType: "audio" | "video";
  startedAt: number;
  answeredAt?: number;
}

const sessions = new Map<string, CallSession>();

export function upsertCallSession(session: CallSession): void {
  sessions.set(session.callId, session);
}

export function getCallSession(callId: string): CallSession | undefined {
  return sessions.get(callId);
}

export function markCallAnswered(callId: string): void {
  const session = sessions.get(callId);
  if (!session) return;
  session.answeredAt = Date.now();
  sessions.set(callId, session);
}

export function removeCallSession(callId: string): void {
  sessions.delete(callId);
}

export function resetCallSessions(): void {
  sessions.clear();
}
