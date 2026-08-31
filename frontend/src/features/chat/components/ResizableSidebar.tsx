import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useBreakpoint } from "@hooks/useBreakpoint";

interface ResizableSidebarProps {
  sidebar: ReactNode;
  children: ReactNode;
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  storageKey?: string;
  /** On mobile, show full sidebar list (no chat panel) */
  showSidebar?: boolean;
  /** On mobile, show narrow avatar rail beside the chat panel */
  showCompactRail?: boolean;
}

export default function ResizableSidebar({
  sidebar,
  children,
  defaultWidth = 320,
  minWidth = 240,
  maxWidth = 480,
  storageKey = "chat-sidebar-width",
  showSidebar = true,
  showCompactRail = false,
}: ResizableSidebarProps) {
  const { isMobile } = useBreakpoint();
  const [width, setWidth] = useState(() => {
    if (typeof window === "undefined") return defaultWidth;
    const saved = window.localStorage.getItem(storageKey);
    const parsed = saved ? Number(saved) : defaultWidth;
    return Number.isFinite(parsed) ? Math.min(maxWidth, Math.max(minWidth, parsed)) : defaultWidth;
  });
  const resizeRef = useRef<{ startX: number; startWidth: number } | null>(null);

  useEffect(() => {
    if (isMobile) return;
    setWidth((current) => Math.min(maxWidth, Math.max(minWidth, current)));
  }, [minWidth, maxWidth, isMobile]);

  useEffect(() => {
    if (isMobile) return;
    window.localStorage.setItem(storageKey, String(width));
  }, [width, storageKey, isMobile]);

  const onResizeStart = useCallback(
    (event: React.PointerEvent<HTMLDivElement>): void => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      resizeRef.current = { startX: event.clientX, startWidth: width };
    },
    [width],
  );

  const onResizeMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>): void => {
      if (!resizeRef.current) return;
      const next = resizeRef.current.startWidth + (event.clientX - resizeRef.current.startX);
      setWidth(Math.min(maxWidth, Math.max(minWidth, next)));
    },
    [minWidth, maxWidth],
  );

  const onResizeEnd = useCallback((event: React.PointerEvent<HTMLDivElement>): void => {
    resizeRef.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
  }, []);

  if (isMobile) {
    if (showSidebar) {
      return (
        <div className="chat-layout">
          <div className="chat-main-panel">{sidebar}</div>
        </div>
      );
    }

    return (
      <div className="chat-mobile-split">
        {showCompactRail && (
          <div className="chat-sidebar-panel messages-sidebar--compact-rail">{sidebar}</div>
        )}
        <div className="chat-main-panel">{children}</div>
      </div>
    );
  }

  return (
    <div className="chat-layout">
      <div className="chat-sidebar-panel chat-sidebar-panel--resizable" style={{ width }}>
        {sidebar}
      </div>
      <div
        className="chat-resize-handle"
        onPointerDown={onResizeStart}
        onPointerMove={onResizeMove}
        onPointerUp={onResizeEnd}
        onPointerCancel={onResizeEnd}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize conversation list"
        aria-valuemin={minWidth}
        aria-valuemax={maxWidth}
        aria-valuenow={width}
      />
      <div className="chat-main-panel">{children}</div>
    </div>
  );
}
