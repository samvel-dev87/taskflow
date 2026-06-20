import type { ReactNode } from "react";
import { Layout, Typography } from "antd";
import { CheckCircleFilled } from "@ant-design/icons";

const { Content } = Layout;
const { Title, Text } = Typography;

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

const features = [
  "Manage tasks across projects and teams",
  "Real-time collaboration with live updates",
  "Smart notifications and due date reminders",
  "Powerful filters, labels, and search",
];

export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <Layout style={{ minHeight: "100vh", background: "#f5f7ff" }}>
      <Content
        style={{
          display: "flex",
          minHeight: "100dvh",
          alignItems: "stretch",
        }}
        className="auth-layout-content"
      >
        <div
          style={{
            flex: "0 0 45%",
            background: "linear-gradient(145deg, #4f46e5 0%, #7c3aed 60%, #6d28d9 100%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "60px 56px",
            position: "relative",
            overflow: "hidden",
          }}
          className="auth-hero"
        >
          {/* Decorative circles */}
          <div
            style={{
              position: "absolute",
              top: -80,
              right: -80,
              width: 300,
              height: 300,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.06)",
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: -100,
              left: -60,
              width: 400,
              height: 400,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.04)",
              pointerEvents: "none",
            }}
          />

          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 56 }}>
            <div
              style={{
                width: 40,
                height: 40,
                background: "rgba(255,255,255,0.2)",
                borderRadius: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
                fontWeight: 800,
                color: "#fff",
                backdropFilter: "blur(8px)",
              }}
            >
              T
            </div>
            <span style={{ color: "#fff", fontSize: 22, fontWeight: 700, letterSpacing: "-0.5px" }}>
              TaskFlow
            </span>
          </div>

          <Title level={2} style={{ color: "#ffffff", marginBottom: 16, fontWeight: 700 }}>
            Ship faster, together.
          </Title>
          <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: 16, lineHeight: 1.6, display: "block", marginBottom: 40 }}>
            The all-in-one task management platform for modern engineering and product teams.
          </Text>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {features.map((f) => (
              <div key={f} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <CheckCircleFilled style={{ color: "rgba(255,255,255,0.7)", fontSize: 16 }} />
                <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 14 }}>{f}</Text>
              </div>
            ))}
          </div>
        </div>

        <div
          className="auth-form-panel"
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "40px 24px",
            background: "#ffffff",
            width: "100%",
          }}
        >
          <div style={{ width: "100%", maxWidth: 420 }}>
            <div style={{ marginBottom: 32 }}>
              <Title level={3} style={{ margin: 0, fontWeight: 700, color: "#111827" }}>
                {title}
              </Title>
              {subtitle && (
                <Text style={{ color: "#6b7280", fontSize: 14, marginTop: 6, display: "block" }}>
                  {subtitle}
                </Text>
              )}
            </div>

            {children}
          </div>
        </div>
      </Content>
    </Layout>
  );
}
