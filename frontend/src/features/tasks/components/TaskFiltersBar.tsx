import { Button, Input, Segmented, Select, Space, Switch, Typography } from "antd";
import {
  AppstoreOutlined,
  ClearOutlined,
  SearchOutlined,
  UnorderedListOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useAuth } from "@hooks/useAuth";
import { useBreakpoint } from "@hooks/useBreakpoint";
import type { WorkspaceMember } from "@features/workspaces/types/workspace.types";
import UserAvatar from "@features/users/components/UserAvatar";
import { usePresence } from "@features/presence/context/PresenceProvider";
import TaskPriorityIcon from "./TaskPriorityIcon";
import TaskCategoryTag from "./TaskCategoryTag";
import type { TaskCategory, TaskPriority } from "../types/task.types";
import { TASK_CATEGORIES, TASK_PRIORITIES } from "../types/task.types";
import { getCategoryConfig } from "../utils/category.utils";

const { Text } = Typography;

export type ViewMode = "list" | "board";
export type AssigneeFilter = "me" | string;

interface TaskFiltersBarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  search: string;
  onSearchChange: (value: string) => void;
  priorityFilter?: TaskPriority;
  onPriorityFilterChange: (value?: TaskPriority) => void;
  categoryFilter?: TaskCategory;
  onCategoryFilterChange: (value?: TaskCategory) => void;
  assigneeFilter?: AssigneeFilter;
  onAssigneeFilterChange: (value?: AssigneeFilter) => void;
  includeArchived: boolean;
  onIncludeArchivedChange: (value: boolean) => void;
  members: WorkspaceMember[];
  showColumnFilter?: boolean;
  columnFilter?: string;
  onColumnFilterChange?: (value?: string) => void;
  columnOptions?: { value: string; label: string; color?: string }[];
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

export default function TaskFiltersBar({
  viewMode,
  onViewModeChange,
  search,
  onSearchChange,
  priorityFilter,
  onPriorityFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  assigneeFilter,
  onAssigneeFilterChange,
  includeArchived,
  onIncludeArchivedChange,
  members,
  showColumnFilter,
  columnFilter,
  onColumnFilterChange,
  columnOptions,
  onClearFilters,
  hasActiveFilters,
}: TaskFiltersBarProps) {
  const { user } = useAuth();
  const { isMobile } = useBreakpoint();
  const { isOnline } = usePresence();

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        padding: "12px 16px",
        marginBottom: 16,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          width: "100%",
        }}
      >
        <Space wrap size={[8, 8]} style={{ flex: 1, minWidth: 0 }}>
          <Input
            prefix={<SearchOutlined style={{ color: "#9ca3af" }} />}
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{ width: isMobile ? "100%" : 220, minWidth: isMobile ? 0 : 220 }}
            allowClear
          />

          <Select
            placeholder="Assignee"
            allowClear
            style={{ width: 180 }}
            value={assigneeFilter}
            onChange={onAssigneeFilterChange}
            suffixIcon={<UserOutlined style={{ color: "#9ca3af" }} />}
            options={[
              { value: "me", label: "Assigned to me" },
              ...members.map((m) => ({
                value: m.userId,
                label: m.user.name,
              })),
            ]}
            optionRender={(option) => {
              if (option.value === "me") {
                return (
                  <Space>
                    <UserAvatar
                      name={user?.name ?? "Me"}
                      avatarUrl={user?.avatarUrl}
                      isOnline={user ? isOnline(user.id) : undefined}
                    />
                    Assigned to me
                  </Space>
                );
              }
              const member = members.find((m) => m.userId === option.value);
              if (!member) return option.label;
              return (
                <Space>
                  <UserAvatar
                    name={member.user.name}
                    avatarUrl={member.user.avatarUrl}
                    isOnline={isOnline(member.userId)}
                  />
                  {member.user.name}
                </Space>
              );
            }}
          />

          <Select
            placeholder="Priority"
            allowClear
            style={{ width: 130 }}
            value={priorityFilter}
            onChange={onPriorityFilterChange}
            options={TASK_PRIORITIES.map((p) => ({
              value: p.value,
              label: p.label,
            }))}
            optionRender={(option) => (
              <Space>
                <TaskPriorityIcon priority={option.value as TaskPriority} showTooltip={false} />
                {option.label}
              </Space>
            )}
          />

          <Select
            placeholder="Category"
            allowClear
            style={{ width: 140 }}
            value={categoryFilter}
            onChange={onCategoryFilterChange}
            options={TASK_CATEGORIES.map((c) => ({
              value: c.value,
              label: c.label,
            }))}
            optionRender={(option) => {
              const config = getCategoryConfig(option.value as TaskCategory);
              return (
                <Space>
                  <span style={{ color: config.color }}>{config.icon}</span>
                  {config.label}
                </Space>
              );
            }}
          />

          {showColumnFilter && onColumnFilterChange && columnOptions && (
            <Select
              placeholder="Column"
              allowClear
              style={{ width: 150 }}
              value={columnFilter}
              onChange={onColumnFilterChange}
              options={columnOptions}
              optionRender={(option) => (
                <Space>
                  {option.data.color && (
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: option.data.color,
                        display: "inline-block",
                      }}
                    />
                  )}
                  {option.label}
                </Space>
              )}
            />
          )}

          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <Switch checked={includeArchived} onChange={onIncludeArchivedChange} size="small" />
            <Text style={{ color: "#6b7280", fontSize: 13 }}>Archived</Text>
          </label>

          {hasActiveFilters && (
            <Button type="text" size="small" icon={<ClearOutlined />} onClick={onClearFilters}>
              Clear filters
            </Button>
          )}
        </Space>

        <Segmented
          value={viewMode}
          onChange={(v) => onViewModeChange(v as ViewMode)}
          options={[
            { value: "board", icon: <AppstoreOutlined />, label: "Board" },
            { value: "list", icon: <UnorderedListOutlined />, label: "List" },
          ]}
        />
      </div>
    </div>
  );
}
