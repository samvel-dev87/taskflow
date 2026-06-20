import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Workspace } from "../types/workspace.types";

const STORAGE_KEY = "taskflow_active_workspace_id";

interface WorkspaceContextValue {
  activeWorkspaceId: string | null;
  activeWorkspace: Workspace | null;
  setActiveWorkspace: (workspace: Workspace | null) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(() => {
    return localStorage.getItem(STORAGE_KEY);
  });
  const [activeWorkspace, setActiveWorkspaceState] = useState<Workspace | null>(null);

  useEffect(() => {
    if (activeWorkspaceId) {
      localStorage.setItem(STORAGE_KEY, activeWorkspaceId);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [activeWorkspaceId]);

  const setActiveWorkspace = (workspace: Workspace | null): void => {
    setActiveWorkspaceState(workspace);
    setActiveWorkspaceId(workspace?.id ?? null);
  };

  const value = useMemo(
    () => ({ activeWorkspaceId, activeWorkspace, setActiveWorkspace }),
    [activeWorkspaceId, activeWorkspace],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspaceContext(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspaceContext must be used within WorkspaceProvider");
  }
  return context;
}
