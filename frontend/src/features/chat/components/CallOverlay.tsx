import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button, Space, Typography } from "antd";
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
  isCallConnected: boolean;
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
  isCallConnected,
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
    if (!isInCall) {
      setDuration(0);
      return;
    }
    const interval = setInterval(() => setDuration((d) => d + 1), 1000);
    return () => clearInterval(interval);
  }, [isInCall]);

  if (!activeCall) return null;

  const isVideo = activeCall.callType === "video";
  const callTypeLabel = isVideo ? "Video" : "Audio";
  const incomingPanelWidth = isMobile ? Math.min(window.innerWidth - 32, 340) : 380;
  const activePanelWidth = isMobile ? Math.min(window.innerWidth - 32, isVideo ? 340 : 280) : isVideo ? 380 : 300;
  const activePanelHeight = isMobile ? Math.min(window.innerHeight - 32, isVideo ? 380 : 300) : isVideo ? 420 : 320;
  const isConnected = isCallConnected || Boolean(remoteStream);
  const statusLabel = activeCall.isIncoming
    ? `Incoming ${callTypeLabel.toLowerCase()} call`
    : isConnected
      ? formatDuration(duration)
      : "Calling…";

  if (activeCall.isIncoming) {
    return (
      <DraggableCallPanel
        title={`Incoming ${callTypeLabel.toLowerCase()} call`}
        initialAnchor="center"
        defaultWidth={incomingPanelWidth}
        defaultHeight={isMobile ? 340 : 360}
        minWidth={260}
        minHeight={240}
        panelStyle={{ background: "#fff", color: "#111827" }}
        headerStyle={{ background: "#f9fafb", borderBottom: "1px solid #e5e7eb", color: "#374151" }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px 20px 20px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: 88,
              height: 88,
              marginBottom: 16,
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

          <Title level={4} style={{ margin: "0 0 4px" }}>
            {activeCall.remoteName}
          </Title>
          <Text type="secondary" style={{ display: "block", marginBottom: 28 }}>
            {statusLabel}
          </Text>

          <Space size={16}>
            <Button
              danger
              size="large"
              shape="circle"
              icon={<PhoneOutlined style={{ transform: "rotate(135deg)" }} />}
              onClick={onReject}
              style={{ width: 56, height: 56 }}
              aria-label="Decline call"
            />
            <Button
              type="primary"
              size="large"
              shape="circle"
              icon={isVideo ? <VideoCameraOutlined /> : <AudioOutlined />}
              onClick={() => void onAccept()}
              style={{ width: 56, height: 56, background: "#22c55e", borderColor: "#22c55e" }}
              aria-label="Accept call"
            />
          </Space>

          <style>{`
            @keyframes call-pulse {
              0%, 100% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.4); }
              50% { box-shadow: 0 0 0 12px rgba(99, 102, 241, 0); }
            }
          `}</style>
        </div>
      </DraggableCallPanel>
    );
  }

  return (
    <DraggableCallPanel
      title={activeCall.remoteName}
      initialAnchor="center"
      defaultWidth={activePanelWidth}
      defaultHeight={activePanelHeight}
      minWidth={260}
      minHeight={220}
      panelStyle={{ background: "#111827", color: "#fff" }}
    >
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: "none" }} />
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        {isVideo ? (
          <div
            style={{
              position: "relative",
              background: "#1f2937",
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
                background: "#1f2937",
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
                  background: "#1f2937",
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
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px 16px" }}>
            <UserAvatar
              name={activeCall.remoteName}
              avatarUrl={activeCall.remoteAvatarUrl}
              size={72}
              style={{ fontSize: 28, fontWeight: 700, marginBottom: 12 }}
            />
            <Text style={{ color: "#fff", fontSize: 16, fontWeight: 600, display: "block" }}>
              {activeCall.remoteName}
            </Text>
            {isRemoteMuted && isInCall && <RemoteMutedBadge />}
          </div>
        )}

        <div style={{ padding: "12px 16px 16px", flexShrink: 0 }}>
          <Text style={{ color: "#9ca3af", fontSize: 12, display: "block", marginBottom: 12, textAlign: "center" }}>
            {statusLabel}
          </Text>
          <Space style={{ width: "100%", justifyContent: "center" }} wrap>
            <Button
              type={isMuted ? "primary" : "default"}
              danger={isMuted}
              shape="circle"
              icon={isMuted ? <AudioMutedOutlined /> : <AudioOutlined />}
              onClick={onToggleMute}
              aria-label={isMuted ? "Unmute" : "Mute"}
            />
            {isVideo && (
              <Button
                type={isCameraOff ? "primary" : "default"}
                danger={isCameraOff}
                shape="circle"
                icon={isCameraOff ? <VideoCameraAddOutlined /> : <VideoCameraOutlined />}
                onClick={onToggleCamera}
                aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
              />
            )}
            <Button
              danger
              type="primary"
              shape="circle"
              icon={<PhoneOutlined style={{ transform: "rotate(135deg)" }} />}
              onClick={onEnd}
              style={{ background: "#ef4444", borderColor: "#ef4444" }}
              aria-label="Hang up"
            />
          </Space>
        </div>
      </div>
    </DraggableCallPanel>
  );
}
