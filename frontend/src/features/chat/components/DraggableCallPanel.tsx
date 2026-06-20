import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { HolderOutlined } from "@ant-design/icons";

interface PanelBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface DraggableCallPanelProps {
  title: string;
  children: ReactNode;
  initialAnchor: "center" | "bottom-right";
  defaultWidth: number;
  defaultHeight: number;
  minWidth?: number;
  minHeight?: number;
  panelStyle?: CSSProperties;
  headerStyle?: CSSProperties;
}

function getInitialBounds(
  anchor: DraggableCallPanelProps["initialAnchor"],
  width: number,
  height: number,
): PanelBounds {
  const margin = 16;
  const maxWidth = window.innerWidth - margin * 2;
  const maxHeight = window.innerHeight - margin * 2;
  const clampedWidth = Math.min(width, maxWidth);
  const clampedHeight = Math.min(height, maxHeight);
  if (anchor === "center") {
    return {
      x: Math.max(margin, (window.innerWidth - clampedWidth) / 2),
      y: Math.max(margin, (window.innerHeight - clampedHeight) / 2),
      width: clampedWidth,
      height: clampedHeight,
    };
  }
  return {
    x: Math.max(margin, window.innerWidth - clampedWidth - margin),
    y: Math.max(margin, window.innerHeight - clampedHeight - margin),
    width: clampedWidth,
    height: clampedHeight,
  };
}

export default function DraggableCallPanel({
  title,
  children,
  initialAnchor,
  defaultWidth,
  defaultHeight,
  minWidth = 260,
  minHeight = 220,
  panelStyle,
  headerStyle,
}: DraggableCallPanelProps) {
  const [bounds, setBounds] = useState<PanelBounds>(() =>
    getInitialBounds(initialAnchor, defaultWidth, defaultHeight),
  );
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeRef = useRef<{
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  useEffect(() => {
    const onResize = (): void => {
      setBounds((prev) => {
        const margin = 16;
        const maxWidth = window.innerWidth - margin * 2;
        const maxHeight = window.innerHeight - margin * 2;
        const width = Math.min(prev.width, maxWidth);
        const height = Math.min(prev.height, maxHeight);
        return {
          width,
          height,
          x: Math.min(prev.x, Math.max(margin, window.innerWidth - width - margin)),
          y: Math.min(prev.y, Math.max(margin, window.innerHeight - height - margin)),
        };
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const onDragStart = useCallback(
    (event: React.PointerEvent<HTMLDivElement>): void => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        origX: bounds.x,
        origY: bounds.y,
      };
    },
    [bounds.x, bounds.y],
  );

  const onDragMove = useCallback((event: React.PointerEvent<HTMLDivElement>): void => {
    if (!dragRef.current) return;
    setBounds((prev) => ({
      ...prev,
      x: dragRef.current!.origX + (event.clientX - dragRef.current!.startX),
      y: dragRef.current!.origY + (event.clientY - dragRef.current!.startY),
    }));
  }, []);

  const onDragEnd = useCallback((event: React.PointerEvent<HTMLDivElement>): void => {
    dragRef.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
  }, []);

  const onResizeStart = useCallback(
    (event: React.PointerEvent<HTMLDivElement>): void => {
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      resizeRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        origW: bounds.width,
        origH: bounds.height,
      };
    },
    [bounds.width, bounds.height],
  );

  const onResizeMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>): void => {
      if (!resizeRef.current) return;
      const nextWidth = Math.max(minWidth, resizeRef.current.origW + (event.clientX - resizeRef.current.startX));
      const nextHeight = Math.max(minHeight, resizeRef.current.origH + (event.clientY - resizeRef.current.startY));
      setBounds((prev) => ({ ...prev, width: nextWidth, height: nextHeight }));
    },
    [minWidth, minHeight],
  );

  const onResizeEnd = useCallback((event: React.PointerEvent<HTMLDivElement>): void => {
    resizeRef.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        left: bounds.x,
        top: bounds.y,
        width: bounds.width,
        height: bounds.height,
        zIndex: 1000,
        display: "flex",
        flexDirection: "column",
        borderRadius: 16,
        overflow: "hidden",
        boxShadow: "0 12px 40px rgba(0,0,0,0.35)",
        ...panelStyle,
      }}
    >
      <div
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 12px",
          cursor: "move",
          userSelect: "none",
          background: "rgba(255,255,255,0.08)",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
          flexShrink: 0,
          ...headerStyle,
        }}
      >
        <HolderOutlined style={{ opacity: 0.7 }} />
        <span
          style={{
            fontSize: 13,
            fontWeight: 500,
            flex: 1,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </span>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>{children}</div>

      <div
        onPointerDown={onResizeStart}
        onPointerMove={onResizeMove}
        onPointerUp={onResizeEnd}
        onPointerCancel={onResizeEnd}
        style={{
          position: "absolute",
          right: 0,
          bottom: 0,
          width: 18,
          height: 18,
          cursor: "nwse-resize",
          background: "linear-gradient(135deg, transparent 50%, rgba(255,255,255,0.35) 50%)",
        }}
        aria-label="Resize call panel"
      />
    </div>
  );
}
