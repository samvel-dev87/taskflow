import { useEffect, useMemo } from "react";
import { Select, Spin } from "antd";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { useWorkspaceContext } from "../context/WorkspaceContext";

export default function WorkspaceSwitcher() {
  const { data, isLoading } = useWorkspaces();
  const { activeWorkspaceId, activeWorkspace, setActiveWorkspace } = useWorkspaceContext();

  const options = useMemo(
    () =>
      (data?.items ?? []).map((w) => ({
        value: w.id,
        label: w.name,
      })),
    [data?.items],
  );

  useEffect(() => {
    if (!data?.items.length) return;

    const match = activeWorkspaceId
      ? data.items.find((w) => w.id === activeWorkspaceId)
      : null;

    if (match) {
      if (activeWorkspace?.id !== match.id || activeWorkspace?.name !== match.name) {
        setActiveWorkspace(match);
      }
      return;
    }

    // Stale localStorage id or no selection — default to first workspace
    setActiveWorkspace(data.items[0] ?? null);
  }, [data, activeWorkspaceId, activeWorkspace?.id, activeWorkspace?.name, setActiveWorkspace]);

  if (isLoading) return <Spin size="small" />;

  if (!data?.items.length) {
    return null;
  }

  const selectedValue =
    activeWorkspace && options.some((option) => option.value === activeWorkspace.id)
      ? { value: activeWorkspace.id, label: activeWorkspace.name }
      : undefined;

  return (
    <Select
      labelInValue
      value={selectedValue}
      placeholder="Workspace"
      onChange={(option) => {
        const workspace = data.items.find((w) => w.id === option.value) ?? null;
        setActiveWorkspace(workspace);
      }}
      className="workspace-switcher-select"
      style={{ minWidth: 180, maxWidth: "100%" }}
      popupMatchSelectWidth={false}
      options={options}
    />
  );
}
