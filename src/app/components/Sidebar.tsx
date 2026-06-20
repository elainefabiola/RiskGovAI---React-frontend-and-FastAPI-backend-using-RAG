import { useState } from "react";
import { ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { getVisibleNavGroups } from "../config/navigation";

type SidebarProps = {
  activeItem: string;
  onNavigate: (id: string) => void;
};

export function Sidebar({ activeItem, onNavigate }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const navGroups = getVisibleNavGroups();

  return (
    <aside
      style={{
        width: collapsed ? 64 : 240,
        backgroundColor: "#0D1B3E",
        transition: "width 0.2s ease",
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        position: "sticky",
        top: 0,
      }}
    >
      {/* Logo */}
      <div
        style={{
          height: 56,
          display: "flex",
          alignItems: "center",
          paddingLeft: collapsed ? 0 : 20,
          paddingRight: collapsed ? 0 : 16,
          justifyContent: collapsed ? "center" : "flex-start",
          gap: 10,
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          flexShrink: 0,
        }}
      >
        <ShieldCheck size={22} color="#0A9396" strokeWidth={2} />
        {!collapsed && (
          <span
            style={{
              fontFamily: "'DM Serif Display', serif",
              fontSize: 17,
              color: "#FFFFFF",
              letterSpacing: 0.2,
              whiteSpace: "nowrap",
            }}
          >
            RiskGov<span style={{ color: "#0A9396" }}>AI</span>
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, overflowY: "auto", overflowX: "hidden", paddingTop: 8 }}>
        {navGroups.map((group) => (
          <div key={group.title} style={{ marginBottom: 4 }}>
            {!collapsed && (
              <p
                style={{
                  fontFamily: "'IBM Plex Sans', sans-serif",
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: 1.2,
                  color: "rgba(255,255,255,0.35)",
                  textTransform: "uppercase",
                  padding: "12px 20px 4px",
                }}
              >
                {group.title}
              </p>
            )}
            {collapsed && (
              <div style={{ height: 1, backgroundColor: "rgba(255,255,255,0.08)", margin: "8px 12px 4px" }} />
            )}
            {group.items.map((item) => {
              const isActive = activeItem === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  title={collapsed ? item.label : undefined}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    width: "100%",
                    padding: collapsed ? "10px 0" : "9px 20px",
                    justifyContent: collapsed ? "center" : "flex-start",
                    background: isActive ? "rgba(10,147,150,0.12)" : "transparent",
                    borderLeft: isActive ? "3px solid #0A9396" : "3px solid transparent",
                    color: isActive ? "#94D2BD" : "rgba(255,255,255,0.65)",
                    cursor: "pointer",
                    border: "none",
                    borderLeft: isActive ? "3px solid #0A9396" : "3px solid transparent",
                    outline: "none",
                    transition: "background 0.15s, color 0.15s",
                    minHeight: 44,
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.06)";
                      (e.currentTarget as HTMLButtonElement).style.color = "#FFFFFF";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                      (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.65)";
                    }
                  }}
                  onFocus={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.outline = "2px solid #0A9396";
                    (e.currentTarget as HTMLButtonElement).style.outlineOffset = "-2px";
                  }}
                  onBlur={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.outline = "none";
                  }}
                >
                  <span style={{ flexShrink: 0, opacity: isActive ? 1 : 0.8 }}>{item.icon}</span>
                  {!collapsed && (
                    <span
                      style={{
                        fontFamily: "'IBM Plex Sans', sans-serif",
                        fontSize: 13.5,
                        fontWeight: isActive ? 500 : 400,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 44,
          width: "100%",
          background: "rgba(255,255,255,0.04)",
          border: "none",
          borderTop: "1px solid rgba(255,255,255,0.08)",
          color: "rgba(255,255,255,0.4)",
          cursor: "pointer",
          minHeight: 44,
        }}
        onFocus={(e) => {
          (e.currentTarget as HTMLButtonElement).style.outline = "2px solid #0A9396";
          (e.currentTarget as HTMLButtonElement).style.outlineOffset = "-2px";
        }}
        onBlur={(e) => {
          (e.currentTarget as HTMLButtonElement).style.outline = "none";
        }}
        title={collapsed ? "Expand menu" : "Collapse menu"}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>
    </aside>
  );
}
