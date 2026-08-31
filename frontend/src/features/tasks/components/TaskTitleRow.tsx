import { Typography } from "antd";
import TaskTicketKey from "./TaskTicketKey";

const { Text } = Typography;

interface TaskTitleRowProps {
  ticketKey?: string;
  taskId?: string;
  workspaceId?: string;
  projectId?: string;
  title: string;
  compact?: boolean;
  strong?: boolean;
  description?: string | null;
  onTicketNavigate?: () => void;
}

export default function TaskTitleRow({
  ticketKey,
  taskId,
  workspaceId,
  projectId,
  title,
  compact = false,
  strong = true,
  description,
  onTicketNavigate,
}: TaskTitleRowProps) {
  const canLinkTicket = Boolean(ticketKey && taskId && workspaceId && projectId);

  return (
    <div style={{ minWidth: 0, width: "100%" }}>
      {canLinkTicket && (
        <div style={{ marginBottom: compact ? 4 : 6 }}>
          <TaskTicketKey
            ticketKey={ticketKey!}
            taskId={taskId!}
            workspaceId={workspaceId!}
            projectId={projectId!}
            compact={compact}
            variant={compact ? "card" : "header"}
            onNavigate={onTicketNavigate}
          />
        </div>
      )}

      <Text
        strong={strong}
        style={{
          fontSize: compact ? 13 : 20,
          lineHeight: compact ? 1.45 : 1.35,
          color: "#111827",
          display: compact ? "-webkit-box" : "block",
          WebkitLineClamp: compact ? 2 : undefined,
          WebkitBoxOrient: compact ? "vertical" : undefined,
          overflow: compact ? "hidden" : undefined,
        }}
      >
        {title}
      </Text>

      {description && (
        <Text
          type="secondary"
          style={{
            fontSize: 12,
            display: "block",
            marginTop: 4,
            lineHeight: 1.4,
          }}
          ellipsis={compact ? { rows: 2 } : undefined}
        >
          {description}
        </Text>
      )}
    </div>
  );
}
