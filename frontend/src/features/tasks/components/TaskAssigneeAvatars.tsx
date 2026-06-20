import { Avatar, Tooltip } from "antd";
import UserAvatar from "@features/users/components/UserAvatar";
import { usePresence } from "@features/presence/context/PresenceProvider";
import type { TaskAssignee } from "../types/task.types";

interface TaskAssigneeAvatarsProps {
  assignees: TaskAssignee[];
  max?: number;
  size?: "small" | "default";
}

export default function TaskAssigneeAvatars({
  assignees,
  max = 3,
  size = "small",
}: TaskAssigneeAvatarsProps) {
  const { isOnline } = usePresence();
  if (assignees.length === 0) return null;

  return (
    <Avatar.Group max={{ count: max }} size={size}>
      {assignees.map((a) => (
        <Tooltip key={a.id} title={a.user.name}>
          <UserAvatar
            name={a.user.name}
            avatarUrl={a.user.avatarUrl}
            size={size}
            isOnline={isOnline(a.userId)}
          />
        </Tooltip>
      ))}
    </Avatar.Group>
  );
}
