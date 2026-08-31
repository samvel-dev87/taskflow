import { Tooltip } from "antd";
import UserAvatar from "@features/users/components/UserAvatar";
import { usePresence } from "@features/presence/context/PresenceProvider";
import type { TaskUser } from "../types/task.types";

interface TaskAssigneeAvatarProps {
  assignee: TaskUser | null;
  size?: "small" | "default";
}

export default function TaskAssigneeAvatar({
  assignee,
  size = "small",
}: TaskAssigneeAvatarProps) {
  const { isOnline } = usePresence();
  if (!assignee) return null;

  return (
    <Tooltip title={assignee.name}>
      <UserAvatar
        name={assignee.name}
        avatarUrl={assignee.avatarUrl}
        size={size}
        isOnline={isOnline(assignee.id)}
      />
    </Tooltip>
  );
}
