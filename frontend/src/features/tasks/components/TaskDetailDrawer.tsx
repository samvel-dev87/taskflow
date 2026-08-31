import { Drawer } from "antd";
import { useBreakpoint } from "@hooks/useBreakpoint";
import { useTask } from "../hooks/useTasks";
import type { Task } from "../types/task.types";
import type { WorkspaceMember } from "@features/workspaces/types/workspace.types";
import TaskDetailPanel from "./TaskDetailPanel";
import TaskTicketKey from "./TaskTicketKey";

interface TaskDetailDrawerProps {
  task: Task | null;
  workspaceId: string;
  projectId: string;
  members: WorkspaceMember[];
  canWrite: boolean;
  open: boolean;
  onClose: () => void;
}

export default function TaskDetailDrawer({
  task,
  workspaceId,
  projectId,
  members,
  canWrite,
  open,
  onClose,
}: TaskDetailDrawerProps) {
  const { isMobile } = useBreakpoint();
  const { data: taskDetail } = useTask(open && task ? task.id : undefined);
  const displayTask = taskDetail ?? task;

  if (!displayTask) return null;

  return (
    <Drawer
      title={
        displayTask.ticketKey ? (
          <TaskTicketKey
            ticketKey={displayTask.ticketKey}
            taskId={displayTask.id}
            workspaceId={workspaceId}
            projectId={projectId}
            variant="header"
            onNavigate={onClose}
          />
        ) : null
      }
      open={open}
      onClose={onClose}
      width={isMobile ? "100%" : 560}
      styles={{
        header: { borderBottom: "1px solid #f3f4f6", paddingBottom: 16 },
        body: { paddingTop: 20 },
      }}
    >
      <TaskDetailPanel
        task={displayTask}
        workspaceId={workspaceId}
        projectId={projectId}
        members={members}
        canWrite={canWrite}
        variant="drawer"
        onDeleted={onClose}
        onSaved={onClose}
        onTicketNavigate={onClose}
      />
    </Drawer>
  );
}
