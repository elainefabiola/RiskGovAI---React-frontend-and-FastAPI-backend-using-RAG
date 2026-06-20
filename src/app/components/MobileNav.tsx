import { useEffect, useRef } from "react";
import { ShieldCheck, X } from "lucide-react";
import { getVisibleNavGroups } from "../config/navigation";

type MobileNavProps = {
  open: boolean;
  activeItem: string;
  onNavigate: (id: string) => void;
  onClose: () => void;
};

export function MobileNav({ open, activeItem, onNavigate, onClose }: MobileNavProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const navGroups = getVisibleNavGroups();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200 }}>
      {/* Overlay */}
      <div
        onClick={onClose}
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "rgba(13,27,62,0.5)",
          backdropFilter: "blur(2px)",
        }}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          bottom: 0,
          width: 280,
          backgroundColor: "#0D1B3E",
          display: "flex",
          flexDirection: "column",
          overflowY: "auto",
          animation: "slideInLeft 0.22s ease",
        }}
      >
        {/* Header */}
        <div
          style={{
            height: 56,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 16px 0 20px",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ShieldCheck size={22} color="#0A9396" strokeWidth={2} />
            <span
              style={{
                fontFamily: "'DM Serif Display', serif",
                fontSize: 17,
                color: "#FFFFFF",
                letterSpacing: 0.2,
              }}
            >
              RiskGov<span style={{ color: "#0A9396" }}>AI</span>
            </span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "rgba(255,255,255,0.55)",
              cursor: "pointer",
              padding: 8,
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              minHeight: 44,
              minWidth: 44,
              justifyContent: "center",
            }}
            aria-label="Close menu"
            onFocus={(e) => { e.currentTarget.style.outline = "2px solid #0A9396"; e.currentTarget.style.outlineOffset = "-2px"; }}
            onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, paddingTop: 8, paddingBottom: 16 }}>
          {navGroups.map((group) => (
            <div key={group.title} style={{ marginBottom: 4 }}>
              <p
                style={{
                  fontFamily: "'IBM Plex Sans', sans-serif",
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: 1.2,
                  color: "rgba(255,255,255,0.35)",
                  textTransform: "uppercase",
                  padding: "12px 20px 4px",
                  margin: 0,
                }}
              >
                {group.title}
              </p>
              {group.items.map((item) => {
                const isActive = activeItem === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => { onNavigate(item.id); onClose(); }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      width: "100%",
                      padding: "11px 20px",
                      background: isActive ? "rgba(10,147,150,0.12)" : "transparent",
                      borderLeft: isActive ? "3px solid #0A9396" : "3px solid transparent",
                      color: isActive ? "#94D2BD" : "rgba(255,255,255,0.7)",
                      cursor: "pointer",
                      border: "none",
                      outline: "none",
                      textAlign: "left",
                      minHeight: 48,
                    }}
                    onFocus={(e) => { e.currentTarget.style.outline = "2px solid #0A9396"; e.currentTarget.style.outlineOffset = "-2px"; }}
                    onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
                  >
                    <span style={{ flexShrink: 0, opacity: isActive ? 1 : 0.75 }}>{item.icon}</span>
                    <span
                      style={{
                        fontFamily: "'IBM Plex Sans', sans-serif",
                        fontSize: 14,
                        fontWeight: isActive ? 500 : 400,
                      }}
                    >
                      {item.label}
                    </span>
                    {isActive && (
                      <span
                        style={{
                          marginLeft: "auto",
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          backgroundColor: "#0A9396",
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <style>{`
        @keyframes slideInLeft {
          from { transform: translateX(-100%); }
          to { transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}
