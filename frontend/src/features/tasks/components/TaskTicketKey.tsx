import { Link } from "react-router-dom";
import { getTaskPath } from "../utils/task-path.util";

interface TaskTicketKeyProps {
  ticketKey: string;
  workspaceId: string;
  projectId: string;
  taskId: string;
  compact?: boolean;
  variant?: "card" | "header" | "page";
  disableLink?: boolean;
  onNavigate?: () => void;
}

const variantStyles = {
  card: { fontSize: 11, fontWeight: 600 },
  header: { fontSize: 13, fontWeight: 700 },
  page: { fontSize: 14, fontWeight: 700 },
} as const;

export default function TaskTicketKey({
  ticketKey,
  workspaceId,
  projectId,
  taskId,
  compact,
  variant = compact ? "card" : "header",
  disableLink = false,
  onNavigate,
}: TaskTicketKeyProps) {
  const style: React.CSSProperties = {
    ...variantStyles[variant],
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
    letterSpacing: "0.04em",
    whiteSpace: "nowrap",
    color: "#4f46e5",
    textDecoration: "underline",
    textUnderlineOffset: 3,
  };

  if (disableLink) {
    return <span style={{ ...style, cursor: "default" }}>{ticketKey}</span>;
  }

  return (
    <Link
      to={getTaskPath(workspaceId, projectId, taskId)}
      style={style}
      onClick={(e) => {
        e.stopPropagation();
        onNavigate?.();
      }}
    >
      {ticketKey}
    </Link>
  );
}
