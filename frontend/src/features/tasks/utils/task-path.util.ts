export function getTaskPath(
  workspaceId: string,
  projectId: string,
  taskId: string,
): string {
  return `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}`;
}
