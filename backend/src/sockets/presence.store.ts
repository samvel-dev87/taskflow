const workspaceUserCounts = new Map<string, Map<string, number>>();

function getWorkspaceMap(workspaceId: string): Map<string, number> {
  let map = workspaceUserCounts.get(workspaceId);
  if (!map) {
    map = new Map();
    workspaceUserCounts.set(workspaceId, map);
  }
  return map;
}

export function markUserJoinedWorkspace(workspaceId: string, userId: string): boolean {
  const map = getWorkspaceMap(workspaceId);
  const current = map.get(userId) ?? 0;
  map.set(userId, current + 1);
  return current === 0;
}

export function markUserLeftWorkspace(workspaceId: string, userId: string): boolean {
  const map = workspaceUserCounts.get(workspaceId);
  if (!map) return false;

  const current = map.get(userId) ?? 0;
  if (current <= 1) {
    map.delete(userId);
    if (map.size === 0) workspaceUserCounts.delete(workspaceId);
    return true;
  }

  map.set(userId, current - 1);
  return false;
}

export function getOnlineUserIds(workspaceId: string): string[] {
  const map = workspaceUserCounts.get(workspaceId);
  if (!map) return [];
  return [...map.keys()];
}

export function resetPresenceStore(): void {
  workspaceUserCounts.clear();
}
