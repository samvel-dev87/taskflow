import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@hooks/useAuth";
import {
  connectSocket,
  SOCKET_EVENTS,
  type CallAnswerPayload,
  type CallConnectedPayload,
  type CallEndPayload,
  type CallIceCandidatePayload,
  type CallInvitePayload,
  type CallMutePayload,
  type CallCameraPayload,
} from "@/lib/socket-client";
import { startCallRing, stopCallRing } from "../utils/call-ring.util";
import { toSessionDescription, waitForIceGathering } from "../utils/ice-gathering.util";
import { useRtcConfig } from "../hooks/useChat";
import { chatApi } from "../api/chat.api";
import CallOverlay from "../components/CallOverlay";
import type { ActiveCall, CallType } from "../types/chat.types";

const FALLBACK_ICE_SERVERS: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];

interface ChatCallContextValue {
  activeCall: ActiveCall | null;
  isInCall: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  startCall: (params: {
    conversationId: string;
    callType: CallType;
    remoteUserId: string;
    remoteName: string;
    remoteAvatarUrl?: string | null;
  }) => Promise<void>;
  acceptCall: () => Promise<void>;
  rejectCall: () => void;
  endCall: () => void;
  toggleMute: () => void;
  toggleCamera: () => void;
  isMuted: boolean;
  isCameraOff: boolean;
}

const ChatCallContext = createContext<ChatCallContextValue | null>(null);

const CALL_NO_ANSWER_TIMEOUT_MS = 20_000;

function generateCallId(): string {
  return crypto.randomUUID();
}

export function ChatCallProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { data: rtcConfig } = useRtcConfig(Boolean(user));
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isRemoteMuted, setIsRemoteMuted] = useState(false);
  const [isRemoteCameraOff, setIsRemoteCameraOff] = useState(false);
  const [isCallConnected, setIsCallConnected] = useState(false);
  const [callAnsweredAt, setCallAnsweredAt] = useState<number | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const pendingOfferRef = useRef<RTCSessionDescriptionInit | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const activeCallRef = useRef<ActiveCall | null>(null);
  const isCallConnectedRef = useRef(false);
  const noAnswerTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  useEffect(() => {
    isCallConnectedRef.current = isCallConnected;
  }, [isCallConnected]);

  const clearNoAnswerTimeout = useCallback((): void => {
    if (noAnswerTimeoutRef.current) {
      clearTimeout(noAnswerTimeoutRef.current);
      noAnswerTimeoutRef.current = null;
    }
  }, []);

  const cleanup = useCallback((): void => {
    clearNoAnswerTimeout();
    stopCallRing();
    const call = activeCallRef.current;
    if (call) {
      connectSocket().emit(SOCKET_EVENTS.CHAT_LEAVE, { conversationId: call.conversationId });
    }
    pcRef.current?.close();
    pcRef.current = null;
    pendingOfferRef.current = null;
    pendingCandidatesRef.current = [];
    remoteStreamRef.current = null;
    setLocalStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return null;
    });
    setRemoteStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return null;
    });
    setActiveCall(null);
    setIsMuted(false);
    setIsCameraOff(false);
    setIsRemoteMuted(false);
    setIsRemoteCameraOff(false);
    setIsCallConnected(false);
    setCallAnsweredAt(null);
  }, [clearNoAnswerTimeout]);

  const resolveIceServers = useCallback(async (): Promise<RTCIceServer[]> => {
    try {
      const config = await chatApi.getRtcConfig();
      if (config.iceServers?.length) return config.iceServers;
    } catch {
      // Use cached / fallback STUN if rtc-config is unavailable.
    }
    return rtcConfig?.iceServers?.length ? rtcConfig.iceServers : FALLBACK_ICE_SERVERS;
  }, [rtcConfig]);

  const flushPendingCandidates = useCallback(async (): Promise<void> => {
    const pc = pcRef.current;
    if (!pc?.remoteDescription) return;
    const pending = pendingCandidatesRef.current;
    pendingCandidatesRef.current = [];
    for (const candidate of pending) {
      try {
        await pc.addIceCandidate(candidate);
      } catch {
        // Ignore candidates that arrive too late or duplicate.
      }
    }
  }, []);

  const attachRemoteTrack = useCallback((track: MediaStreamTrack): void => {
    if (track.readyState === "ended") return;

    let stream = remoteStreamRef.current;
    if (!stream) {
      stream = new MediaStream();
      remoteStreamRef.current = stream;
    }

    const existing = stream.getTracks().find((t) => t.id === track.id);
    if (existing) {
      existing.enabled = track.enabled;
    } else {
      stream.addTrack(track);
    }

    track.onmute = () => setRemoteStream(new MediaStream(stream!.getTracks()));
    track.onunmute = () => setRemoteStream(new MediaStream(stream!.getTracks()));

    setRemoteStream(new MediaStream(stream.getTracks()));
  }, []);

  const createPeerConnection = useCallback(
    async (conversationId: string, callId: string): Promise<RTCPeerConnection> => {
      const pc = new RTCPeerConnection({
        iceServers: await resolveIceServers(),
        iceCandidatePoolSize: 10,
      });
      const socket = connectSocket();

      pc.onicecandidate = (event) => {
        if (!event.candidate) return;
        socket.emit(SOCKET_EVENTS.CALL_ICE_CANDIDATE, {
          conversationId,
          callId,
          candidate: event.candidate.toJSON(),
        });
      };

      pc.ontrack = (event) => {
        if (event.streams[0]) {
          for (const track of event.streams[0].getTracks()) {
            attachRemoteTrack(track);
          }
          return;
        }
        attachRemoteTrack(event.track);
      };

      pcRef.current = pc;
      return pc;
    },
    [attachRemoteTrack, resolveIceServers],
  );

  const markCallConnected = useCallback((callId: string, answeredAt: number): void => {
    const call = activeCallRef.current;
    if (!call || call.callId !== callId) return;
    setCallAnsweredAt(answeredAt);
    setIsCallConnected(true);
  }, []);

  const joinCallRoom = useCallback((conversationId: string): Promise<void> => {
    return new Promise((resolve) => {
      connectSocket().emit(
        SOCKET_EVENTS.CHAT_JOIN,
        { conversationId },
        (response?: { ok?: boolean }) => {
          resolve();
          if (response?.ok === false) {
            // Join failed; call signaling still uses user rooms as fallback.
          }
        },
      );
    });
  }, []);

  const endCall = useCallback((): void => {
    const call = activeCallRef.current;
    if (call) {
      connectSocket().emit(SOCKET_EVENTS.CALL_END, {
        conversationId: call.conversationId,
        callId: call.callId,
        userId: user?.id,
      });
    }
    cleanup();
  }, [cleanup, user?.id]);

  const startCall = useCallback(
    async (params: {
      conversationId: string;
      callType: CallType;
      remoteUserId: string;
      remoteName: string;
      remoteAvatarUrl?: string | null;
    }): Promise<void> => {
      if (activeCallRef.current) return;

      const callId = generateCallId();
      const outgoingCall: ActiveCall = {
        callId,
        conversationId: params.conversationId,
        callType: params.callType,
        isIncoming: false,
        remoteUserId: params.remoteUserId,
        remoteName: params.remoteName,
        remoteAvatarUrl: params.remoteAvatarUrl ?? null,
      };
      activeCallRef.current = outgoingCall;
      setActiveCall(outgoingCall);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: params.callType === "video",
        });
        setLocalStream(stream);

        const pc = await createPeerConnection(params.conversationId, callId);
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await waitForIceGathering(pc);
        if (activeCallRef.current?.callId !== callId) return;

        const localOffer = toSessionDescription(pc.localDescription);
        if (!localOffer) {
          cleanup();
          return;
        }

        await joinCallRoom(params.conversationId);
        if (activeCallRef.current?.callId !== callId) return;

        connectSocket().emit(SOCKET_EVENTS.CALL_INVITE, {
          conversationId: params.conversationId,
          callId,
          callerId: user?.id,
          callerName: user?.name ?? "Unknown",
          callerAvatarUrl: user?.avatarUrl ?? null,
          callType: params.callType,
          offer: localOffer,
        });
      } catch {
        if (activeCallRef.current?.callId === callId) cleanup();
      }
    },
    [cleanup, createPeerConnection, joinCallRoom, user?.id, user?.name, user?.avatarUrl],
  );

  const acceptCall = useCallback(async (): Promise<void> => {
    const call = activeCallRef.current;
    if (!call?.isIncoming || !pendingOfferRef.current) return;

    stopCallRing();

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: call.callType === "video",
    });
    setLocalStream(stream);

    const pc = await createPeerConnection(call.conversationId, call.callId);
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    await pc.setRemoteDescription(pendingOfferRef.current);
    await flushPendingCandidates();

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await waitForIceGathering(pc);
    if (activeCallRef.current?.callId !== call.callId) return;

    const localAnswer = toSessionDescription(pc.localDescription);
    if (!localAnswer) {
      cleanup();
      return;
    }

    connectSocket().emit(SOCKET_EVENTS.CALL_ANSWER, {
      conversationId: call.conversationId,
      callId: call.callId,
      answer: localAnswer,
    });

    setActiveCall((prev) => (prev ? { ...prev, isIncoming: false } : prev));
    pendingOfferRef.current = null;
  }, [cleanup, createPeerConnection, flushPendingCandidates]);

  const rejectCall = useCallback((): void => {
    const call = activeCallRef.current;
    if (!call) return;
    stopCallRing();
    connectSocket().emit(SOCKET_EVENTS.CALL_REJECT, {
      conversationId: call.conversationId,
      callId: call.callId,
      userId: user?.id,
    });
    cleanup();
  }, [cleanup, user?.id]);

  const toggleMute = useCallback((): void => {
    setLocalStream((stream) => {
      stream?.getAudioTracks().forEach((t) => {
        t.enabled = !t.enabled;
      });
      return stream;
    });
    setIsMuted((prev) => {
      const next = !prev;
      const call = activeCallRef.current;
      if (call && user?.id) {
        connectSocket().emit(SOCKET_EVENTS.CALL_MUTE, {
          conversationId: call.conversationId,
          callId: call.callId,
          userId: user.id,
          isMuted: next,
        });
      }
      return next;
    });
  }, [user?.id]);

  const toggleCamera = useCallback((): void => {
    setLocalStream((stream) => {
      stream?.getVideoTracks().forEach((t) => {
        t.enabled = !t.enabled;
      });
      return stream;
    });
    setIsCameraOff((prev) => {
      const next = !prev;
      const call = activeCallRef.current;
      if (call && user?.id && call.callType === "video") {
        connectSocket().emit(SOCKET_EVENTS.CALL_CAMERA, {
          conversationId: call.conversationId,
          callId: call.callId,
          userId: user.id,
          isCameraOff: next,
        });
      }
      return next;
    });
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    const socket = connectSocket();

    const onInvite = (payload: CallInvitePayload): void => {
      if (payload.callerId === user.id) return;
      if (activeCallRef.current) return;

      pendingOfferRef.current = payload.offer;
      startCallRing();
      joinCallRoom(payload.conversationId);
      setActiveCall({
        callId: payload.callId,
        conversationId: payload.conversationId,
        callType: payload.callType,
        isIncoming: true,
        remoteUserId: payload.callerId,
        remoteName: payload.callerName || "Unknown caller",
        remoteAvatarUrl: payload.callerAvatarUrl ?? null,
      });
    };

    const onAnswer = async (payload: CallAnswerPayload): Promise<void> => {
      stopCallRing();
      const call = activeCallRef.current;
      if (!pcRef.current || !call || payload.callId !== call.callId || call.isIncoming) return;
      if (payload.answeredAt) {
        markCallConnected(payload.callId, payload.answeredAt);
      }
      try {
        await pcRef.current.setRemoteDescription(payload.answer);
        await flushPendingCandidates();
      } catch {
        cleanup();
      }
    };

    const onConnected = (payload: CallConnectedPayload): void => {
      markCallConnected(payload.callId, payload.answeredAt);
    };

    const onIce = async (payload: CallIceCandidatePayload): Promise<void> => {
      const call = activeCallRef.current;
      if (!call || payload.callId !== call.callId) return;
      // Queue until the peer connection has a remote description (callee has not
      // accepted yet, or caller is still waiting for the answer).
      if (!pcRef.current?.remoteDescription) {
        pendingCandidatesRef.current.push(payload.candidate);
        return;
      }
      try {
        await pcRef.current.addIceCandidate(payload.candidate);
      } catch {
        // Ignore candidates that arrive too late or duplicate.
      }
    };

    const onEnd = (payload: CallEndPayload): void => {
      const call = activeCallRef.current;
      if (call && payload.callId === call.callId) {
        stopCallRing();
        cleanup();
      }
    };

    const onReject = (payload: CallEndPayload): void => {
      const call = activeCallRef.current;
      if (call && payload.callId === call.callId) {
        stopCallRing();
        cleanup();
      }
    };

    const onMute = (payload: CallMutePayload): void => {
      const call = activeCallRef.current;
      if (!call || payload.callId !== call.callId) return;
      if (payload.userId === user.id) return;
      setIsRemoteMuted(payload.isMuted);
    };

    const onCamera = (payload: CallCameraPayload): void => {
      const call = activeCallRef.current;
      if (!call || payload.callId !== call.callId) return;
      if (payload.userId === user.id) return;
      setIsRemoteCameraOff(payload.isCameraOff);
    };

    socket.on(SOCKET_EVENTS.CALL_INVITE, onInvite);
    socket.on(SOCKET_EVENTS.CALL_ANSWER, onAnswer);
    socket.on(SOCKET_EVENTS.CALL_CONNECTED, onConnected);
    socket.on(SOCKET_EVENTS.CALL_ICE_CANDIDATE, onIce);
    socket.on(SOCKET_EVENTS.CALL_END, onEnd);
    socket.on(SOCKET_EVENTS.CALL_REJECT, onReject);
    socket.on(SOCKET_EVENTS.CALL_MUTE, onMute);
    socket.on(SOCKET_EVENTS.CALL_CAMERA, onCamera);

    return () => {
      socket.off(SOCKET_EVENTS.CALL_INVITE, onInvite);
      socket.off(SOCKET_EVENTS.CALL_ANSWER, onAnswer);
      socket.off(SOCKET_EVENTS.CALL_CONNECTED, onConnected);
      socket.off(SOCKET_EVENTS.CALL_ICE_CANDIDATE, onIce);
      socket.off(SOCKET_EVENTS.CALL_END, onEnd);
      socket.off(SOCKET_EVENTS.CALL_REJECT, onReject);
      socket.off(SOCKET_EVENTS.CALL_MUTE, onMute);
      socket.off(SOCKET_EVENTS.CALL_CAMERA, onCamera);
    };
  }, [user, cleanup, flushPendingCandidates, joinCallRoom, markCallConnected]);

  useEffect(() => {
    clearNoAnswerTimeout();
    if (!activeCall || isCallConnected) return;

    const { callId } = activeCall;

    noAnswerTimeoutRef.current = setTimeout(() => {
      const current = activeCallRef.current;
      if (!current || current.callId !== callId || isCallConnectedRef.current) return;

      if (current.isIncoming) {
        cleanup();
        return;
      }

      endCall();
    }, CALL_NO_ANSWER_TIMEOUT_MS);

    return clearNoAnswerTimeout;
  }, [activeCall, isCallConnected, cleanup, clearNoAnswerTimeout, endCall]);

  const value = useMemo(
    () => ({
      activeCall,
      isInCall: Boolean(activeCall && !activeCall.isIncoming),
      localStream,
      remoteStream,
      startCall,
      acceptCall,
      rejectCall,
      endCall,
      toggleMute,
      toggleCamera,
      isMuted,
      isCameraOff,
    }),
    [
      activeCall,
      localStream,
      remoteStream,
      startCall,
      acceptCall,
      rejectCall,
      endCall,
      toggleMute,
      toggleCamera,
      isMuted,
      isCameraOff,
    ],
  );

  return (
    <ChatCallContext.Provider value={value}>
      {children}
      <CallOverlay
        activeCall={activeCall}
        isInCall={Boolean(activeCall && !activeCall.isIncoming)}
        callAnsweredAt={callAnsweredAt}
        localStream={localStream}
        remoteStream={remoteStream}
        isMuted={isMuted}
        isCameraOff={isCameraOff}
        isRemoteMuted={isRemoteMuted}
        isRemoteCameraOff={isRemoteCameraOff}
        onAccept={() => void acceptCall()}
        onReject={rejectCall}
        onEnd={endCall}
        onToggleMute={toggleMute}
        onToggleCamera={toggleCamera}
      />
    </ChatCallContext.Provider>
  );
}

export function useChatCall(): ChatCallContextValue {
  const ctx = useContext(ChatCallContext);
  if (!ctx) throw new Error("useChatCall must be used within ChatCallProvider");
  return ctx;
}
