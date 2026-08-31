import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button, Space, Tooltip, Typography } from "antd";
import {
  AudioMutedOutlined,
  AudioOutlined,
  PhoneOutlined,
  VideoCameraAddOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import UserAvatar from "@features/users/components/UserAvatar";
import { useAuth } from "@hooks/useAuth";
import { useBreakpoint } from "@hooks/useBreakpoint";
import DraggableCallPanel from "./DraggableCallPanel";
import type { ActiveCall } from "../types/chat.types";

const { Text, Title } = Typography;

const CALL_PANEL_STYLE = { background: "#111827", color: "#fff" } as const;
const CALL_HEADER_STYLE = {
  background: "rgba(255,255,255,0.08)",
  borderBottom: "1px solid rgba(255,255,255,0.1)",
  color: "#f3f4f6",
} as const;
const CALL_STATUS_COLOR = "#9ca3af";
const CALL_CONTENT_BG = "#1f2937";
const CALL_BTN_SIZE = 48;
const CALL_BTN_BASE = {
  width: CALL_BTN_SIZE,
  height: CALL_BTN_SIZE,
  minWidth: CALL_BTN_SIZE,
  fontSize: 18,
} as const;
const CALL_BTN_CANCEL = {
  ...CALL_BTN_BASE,
  background: "#ec4899",
  borderColor: "#db2777",
  color: "#fff",
} as const;
const CALL_BTN_ACCEPT = {
  ...CALL_BTN_BASE,
  background: "#22c55e",
  borderColor: "#16a34a",
  color: "#fff",
} as const;
/** Pink when mic/camera is off */
const CALL_BTN_PINK_ACTIVE = {
  ...CALL_BTN_BASE,
  background: "#f472b6",
  borderColor: "#ec4899",
  color: "#fff",
} as const;
const CALL_BTN_WHITE = {
  ...CALL_BTN_BASE,
  background: "#ffffff",
  borderColor: "#e5e7eb",
  color: "#111827",
} as const;
const CALL_BTN_PINK_SOFT = {
  ...CALL_BTN_BASE,
  background: "rgba(236, 72, 153, 0.18)",
  borderColor: "#ec4899",
  color: "#fce7f3",
} as const;

function getCallPanelSize(isMobile: boolean, isVideo: boolean): {
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
} {
  const width = isMobile ? Math.min(window.innerWidth - 32, 340) : 380;
  const height = isMobile
    ? Math.min(window.innerHeight - 32, isVideo ? 400 : 340)
    : isVideo
      ? 420
      : 340;
  return {
    width,
    height,
    minWidth: 280,
    minHeight: isVideo ? 280 : 260,
  };
}

function CallPanelFooter({ statusLabel, children }: { statusLabel: string; children: ReactNode }) {
  return (
    <div style={{ padding: "12px 16px 16px", flexShrink: 0, background: CALL_PANEL_STYLE.background }}>
      <Text
        style={{
          color: CALL_STATUS_COLOR,
          fontSize: 12,
          display: "block",
          marginBottom: 12,
          textAlign: "center",
        }}
      >
        {statusLabel}
      </Text>
      <Space size={12} style={{ width: "100%", justifyContent: "center" }} wrap>
        {children}
      </Space>
    </div>
  );
}

function CallActionButton({
  icon,
  label,
  onClick,
  style,
  tooltip,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  style?: React.CSSProperties;
  tooltip?: string;
}) {
  const button = (
    <Button
      type="primary"
      size="large"
      shape="circle"
      icon={icon}
      onClick={onClick}
      style={style}
      aria-label={label}
    />
  );

  if (!tooltip) return button;

  return <Tooltip title={tooltip}>{button}</Tooltip>;
}

function attachVideoStream(element: HTMLVideoElement | null, stream: MediaStream | null, muted = false): void {
  if (!element) return;
  if (!stream) {
    element.srcObject = null;
    return;
  }
  const videoTracks = stream.getVideoTracks().filter((track) => track.enabled);
  if (videoTracks.length === 0) {
    element.srcObject = null;
    return;
  }
  element.srcObject = new MediaStream(videoTracks);
  element.muted = muted;
  const tryPlay = (): void => {
    void element.play().catch(() => {
      // Autoplay may require a prior user gesture; ignore transient failures.
    });
  };
  tryPlay();
  element.onloadedmetadata = tryPlay;
}

function attachAudioStream(element: HTMLAudioElement | null, stream: MediaStream | null): void {
  if (!element) return;
  if (!stream) {
    element.srcObject = null;
    return;
  }
  const audioTracks = stream.getAudioTracks();
  if (audioTracks.length === 0) {
    element.srcObject = null;
    return;
  }
  element.srcObject = new MediaStream(audioTracks);
  void element.play().catch(() => {});
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function RemoteMutedBadge({ floating = false }: { floating?: boolean }) {
  return (
    <div
      style={
        floating
          ? {
              position: "absolute",
              top: 12,
              left: 12,
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "rgba(0,0,0,0.65)",
              color: "#fca5a5",
              padding: "4px 10px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 500,
              zIndex: 2,
            }
          : {
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              marginTop: 8,
              color: "#fca5a5",
              fontSize: 12,
            }
      }
    >
      <AudioMutedOutlined />
      <span>Muted</span>
    </div>
  );
}

interface CallOverlayProps {
  activeCall: ActiveCall | null;
  isInCall: boolean;
  callAnsweredAt: number | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMuted: boolean;
  isCameraOff: boolean;
  isRemoteMuted: boolean;
  isRemoteCameraOff: boolean;
  onAccept: () => void;
  onReject: () => void;
  onEnd: () => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
}

export default function CallOverlay({
  activeCall,
  isInCall,
  callAnsweredAt,
  localStream,
  remoteStream,
  isMuted,
  isCameraOff,
  isRemoteMuted,
  isRemoteCameraOff,
  onAccept,
  onReject,
  onEnd,
  onToggleMute,
  onToggleCamera,
}: CallOverlayProps) {
  const { user } = useAuth();
  const { isMobile } = useBreakpoint();
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(0);

  const showRemoteAvatar = useMemo(() => {
    if (isRemoteCameraOff) return true;
    const videoTracks = remoteStream?.getVideoTracks() ?? [];
    return !videoTracks.some((track) => track.enabled && track.readyState !== "ended");
  }, [remoteStream, isRemoteCameraOff]);

  const remoteVideoKey = useMemo(() => {
    return remoteStream?.getVideoTracks().map((track) => `${track.id}:${track.enabled}`).join("|") ?? "none";
  }, [remoteStream]);

  const showLocalAvatar =
    isCameraOff || !localStream?.getVideoTracks().some((track) => track.enabled && track.readyState !== "ended");

  const localVideoKey = useMemo(() => {
    return localStream?.getVideoTracks().map((track) => `${track.id}:${track.enabled}`).join("|") ?? "none";
  }, [localStream]);

  const localStreamRef = useRef(localStream);
  localStreamRef.current = localStream;

  const bindLocalVideo = useCallback(
    (element: HTMLVideoElement | null) => {
      localVideoRef.current = element;
      if (!element) return;
      if (showLocalAvatar) {
        element.srcObject = null;
        return;
      }
      attachVideoStream(element, localStreamRef.current, true);
    },
    [showLocalAvatar, localVideoKey],
  );

  useEffect(() => {
    attachAudioStream(remoteAudioRef.current, remoteStream);
  }, [remoteStream]);

  useEffect(() => {
    if (showRemoteAvatar) {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      return;
    }
    attachVideoStream(remoteVideoRef.current, remoteStream);
  }, [remoteStream, showRemoteAvatar, remoteVideoKey]);

  useLayoutEffect(() => {
    if (showLocalAvatar) {
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
      return;
    }
    attachVideoStream(localVideoRef.current, localStream, true);
  }, [localStream, showLocalAvatar, localVideoKey, isInCall]);

  useEffect(() => {
    if (!callAnsweredAt) {
      setDuration(0);
      return;
    }
    const tick = (): void => {
      setDuration(Math.max(0, Math.floor((Date.now() - callAnsweredAt) / 1000)));
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [callAnsweredAt]);

  if (!activeCall) return null;

  const isVideo = activeCall.callType === "video";
  const callTypeLabel = isVideo ? "Video" : "Audio";
  const panelSize = getCallPanelSize(isMobile, isVideo);
  const statusLabel = activeCall.isIncoming
    ? `Incoming ${callTypeLabel.toLowerCase()} call`
    : callAnsweredAt
      ? formatDuration(duration)
      : "Calling…";

  const sharedPanelProps = {
    initialAnchor: "center" as const,
    defaultWidth: panelSize.width,
    defaultHeight: panelSize.height,
    minWidth: panelSize.minWidth,
    minHeight: panelSize.minHeight,
    panelStyle: CALL_PANEL_STYLE,
    headerStyle: CALL_HEADER_STYLE,
  };

  if (activeCall.isIncoming) {
    return (
      <DraggableCallPanel
        {...sharedPanelProps}
        title={`Incoming ${callTypeLabel.toLowerCase()} call`}
      >
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px 16px",
              textAlign: "center",
              background: CALL_CONTENT_BG,
            }}
          >
            <div
              style={{
                width: 88,
                height: 88,
                marginBottom: 12,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                animation: "call-pulse 2s ease-in-out infinite",
              }}
            >
              <UserAvatar
                name={activeCall.remoteName}
                avatarUrl={activeCall.remoteAvatarUrl}
                size={72}
                style={{ fontSize: 28, fontWeight: 700 }}
              />
            </div>
            <Title level={4} style={{ margin: 0, color: "#fff" }}>
              {activeCall.remoteName}
            </Title>
            <style>{`
              @keyframes call-pulse {
                0%, 100% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.4); }
                50% { box-shadow: 0 0 0 12px rgba(99, 102, 241, 0); }
              }
            `}</style>
          </div>

          <CallPanelFooter statusLabel={statusLabel}>
            <CallActionButton
              icon={<PhoneOutlined style={{ transform: "rotate(135deg)" }} />}
              label="Decline call"
              onClick={onReject}
              style={CALL_BTN_CANCEL}
            />
            <CallActionButton
              icon={isVideo ? <VideoCameraOutlined /> : <AudioOutlined />}
              label="Accept call"
              onClick={() => void onAccept()}
              style={CALL_BTN_ACCEPT}
            />
          </CallPanelFooter>
        </div>
      </DraggableCallPanel>
    );
  }

  return (
    <DraggableCallPanel {...sharedPanelProps} title={activeCall.remoteName}>
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: "none" }} />
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        {isVideo ? (
          <div
            style={{
              position: "relative",
              background: CALL_CONTENT_BG,
              flex: 1,
              minHeight: 180,
              overflow: "hidden",
            }}
          >
            <video
              key={remoteVideoKey}
              ref={remoteVideoRef}
              autoPlay
              playsInline
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                background: CALL_CONTENT_BG,
                display: showRemoteAvatar ? "none" : "block",
              }}
            />
            {showRemoteAvatar && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  background: CALL_CONTENT_BG,
                  zIndex: 1,
                }}
              >
                <UserAvatar name={activeCall.remoteName} avatarUrl={activeCall.remoteAvatarUrl} size={80} />
                <Text style={{ color: "#fff", fontSize: 14, fontWeight: 500 }}>{activeCall.remoteName}</Text>
              </div>
            )}
            {isRemoteMuted && isInCall && <RemoteMutedBadge floating />}
            <div
              style={{
                position: "absolute",
                bottom: 12,
                right: 12,
                width: 96,
                height: 72,
                borderRadius: 8,
                overflow: "hidden",
                border: "2px solid rgba(255,255,255,0.3)",
                background: "#374151",
                zIndex: 2,
              }}
            >
              <video
                key={localVideoKey}
                ref={bindLocalVideo}
                autoPlay
                playsInline
                muted
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: showLocalAvatar ? "none" : "block",
                }}
              />
              {showLocalAvatar && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <UserAvatar
                    name={user?.name ?? "You"}
                    avatarUrl={user?.avatarUrl}
                    size={48}
                    style={{ fontSize: 18, fontWeight: 700 }}
                  />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px 16px",
              background: CALL_CONTENT_BG,
            }}
          >
            <UserAvatar
              name={activeCall.remoteName}
              avatarUrl={activeCall.remoteAvatarUrl}
              size={72}
              style={{ fontSize: 28, fontWeight: 700, marginBottom: 12 }}
            />
            <Title level={4} style={{ margin: 0, color: "#fff" }}>
              {activeCall.remoteName}
            </Title>
            {isRemoteMuted && isInCall && <RemoteMutedBadge />}
          </div>
        )}

        <CallPanelFooter statusLabel={statusLabel}>
          <CallActionButton
            icon={isMuted ? <AudioMutedOutlined /> : <AudioOutlined />}
            label={isMuted ? "Unmute" : "Mute"}
            tooltip={isMuted ? "Microphone is off" : "Microphone is on"}
            onClick={onToggleMute}
            style={CALL_BTN_WHITE}
          />
          {isVideo && (
            <CallActionButton
              icon={isCameraOff ? <VideoCameraAddOutlined /> : <VideoCameraOutlined />}
              label={isCameraOff ? "Turn camera on" : "Turn camera off"}
              onClick={onToggleCamera}
              style={isCameraOff ? CALL_BTN_PINK_ACTIVE : CALL_BTN_PINK_SOFT}
            />
          )}
          <CallActionButton 
            icon={<PhoneOutlined style={{ transform: "rotate(135deg)" }} />}
            label="Hang up"
            onClick={onEnd}
            style={CALL_BTN_CANCEL}
          />
        </CallPanelFooter>
      </div>
    </DraggableCallPanel>
  );
}
