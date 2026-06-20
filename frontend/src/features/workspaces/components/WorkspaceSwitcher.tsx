import { useEffect } from "react";
import { Select, Spin } from "antd";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { useWorkspaceContext } from "../context/WorkspaceContext";

export default function WorkspaceSwitcher() {
  const { data, isLoading } = useWorkspaces();
  const { activeWorkspaceId, activeWorkspace, setActiveWorkspace } = useWorkspaceContext();

  useEffect(() => {
    if (!data?.items.length) return;

    const stored = data.items.find((w) => w.id === activeWorkspaceId);
    if (stored) {
      if (activeWorkspace?.id !== stored.id) setActiveWorkspace(stored);
      return;
    }

    if (!activeWorkspaceId) {
      setActiveWorkspace(data.items[0] ?? null);
    }
  }, [data, activeWorkspaceId, activeWorkspace?.id, setActiveWorkspace]);

  if (isLoading) return <Spin size="small" />;

  if (!data?.items.length) {
    return null;
  }

  return (
    <Select
      value={activeWorkspaceId ?? undefined}
      onChange={(id) => {
        const workspace = data.items.find((w) => w.id === id) ?? null;
        setActiveWorkspace(workspace);
      }}
      className="workspace-switcher-select"
      style={{ minWidth: 180, maxWidth: "100%" }}
      popupMatchSelectWidth={false}
      options={data.items.map((w) => ({
        value: w.id,
        label: w.name,
      }))}
    />
  );
}
