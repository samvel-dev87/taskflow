import { useState } from "react";
import { Button, Col, Empty, Input, Row, Spin, Typography } from "antd";
import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { useWorkspaces } from "../hooks/useWorkspaces";
import CreateWorkspaceModal from "../components/CreateWorkspaceModal";
import WorkspaceCard from "../components/WorkspaceCard";

const { Title, Text } = Typography;

export default function WorkspacesPage() {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const { data, isLoading } = useWorkspaces(search || undefined);

  return (
    <div>
      <div
        className="page-header-row"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 24,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Workspaces
          </Title>
          <Text style={{ color: "#6b7280" }}>
            Organize your team&apos;s projects and tasks in dedicated workspaces.
          </Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} size="large" onClick={() => setModalOpen(true)}>
          Create workspace
        </Button>
      </div>

      <Input
        prefix={<SearchOutlined style={{ color: "#9ca3af" }} />}
        placeholder="Search workspaces..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="workspaces-search-input"
        style={{ maxWidth: 360, marginBottom: 24 }}
        allowClear
      />

      {isLoading ? (
        <div style={{ textAlign: "center", padding: 60 }}>
          <Spin size="large" />
        </div>
      ) : !data?.items.length ? (
        <Empty
          description="No workspaces yet"
          style={{ padding: "60px 0" }}
        >
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
            Create your first workspace
          </Button>
        </Empty>
      ) : (
        <Row gutter={[16, 16]}>
          {data.items.map((workspace) => (
            <Col xs={24} sm={12} lg={8} xl={6} key={workspace.id}>
              <WorkspaceCard workspace={workspace} />
            </Col>
          ))}
        </Row>
      )}

      <CreateWorkspaceModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
