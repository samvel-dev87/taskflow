import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useBreakpoint } from "@hooks/useBreakpoint";

interface ResizableSidebarProps {
  sidebar: ReactNode;
  children: ReactNode;
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  storageKey?: string;
  /** On mobile, show sidebar OR main content instead of split view */
  showSidebar?: boolean;
}

export default function ResizableSidebar({
  sidebar,
  children,
  defaultWidth = 320,
  minWidth = 240,
  maxWidth = 480,
  storageKey = "chat-sidebar-width",
  showSidebar = true,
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
    return (
      <div style={{ display: "flex", height: "100%", minHeight: 0, overflow: "hidden", flex: 1 }}>
        {showSidebar ? (
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {sidebar}
          </div>
        ) : (
          <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {children}
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", height: "100%", minHeight: 0, overflow: "hidden" }}>
      <div style={{ width, flexShrink: 0, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {sidebar}
      </div>
      <div
        onPointerDown={onResizeStart}
        onPointerMove={onResizeMove}
        onPointerUp={onResizeEnd}
        onPointerCancel={onResizeEnd}
        style={{
          width: 6,
          flexShrink: 0,
          cursor: "col-resize",
          background: "transparent",
          position: "relative",
          touchAction: "none",
        }}
        aria-label="Resize conversation list"
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: "50%",
            width: 1,
            transform: "translateX(-50%)",
            background: "#e5e7eb",
          }}
        />
      </div>
      <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {children}
      </div>
    </div>
  );
}
