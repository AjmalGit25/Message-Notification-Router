import React, { useEffect, useState } from "react";

const ACTION_COLORS = {
  notify: { bg: "#d1fae5", border: "#10b981", badge: "#065f46", label: "#ecfdf5" },
  digest: { bg: "#dbeafe", border: "#3b82f6", badge: "#1e3a8a", label: "#eff6ff" },
  mute:   { bg: "#fee2e2", border: "#ef4444", badge: "#7f1d1d", label: "#fef2f2" },
};

const TYPE_COLORS = {
  scam:            "#ef4444",
  urgent:          "#f97316",
  business_update: "#3b82f6",
  promotion:       "#8b5cf6",
  greeting:        "#6b7280",
  forward:         "#d97706",
  personal:        "#0ea5e9",
  event:           "#10b981",
  spam:            "#dc2626",
  unknown:         "#9ca3af",
};

const CONV_ICONS = { group: "👥", personal: "👤", business: "🏢" };

function Badge({ text, color, bg }) {
  return (
    <span style={{
      background: bg || "#e5e7eb", color: color || "#374151",
      borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 700,
      textTransform: "uppercase", letterSpacing: 0.5,
    }}>{text}</span>
  );
}

function ConfidenceBar({ value }) {
  const pct = Math.round(parseFloat(value) * 100);
  const color = pct >= 85 ? "#10b981" : pct >= 75 ? "#f59e0b" : "#6b7280";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ flex: 1, background: "#e5e7eb", borderRadius: 4, height: 6 }}>
        <div style={{ width: `${pct}%`, background: color, height: 6, borderRadius: 4, transition: "width 0.4s" }} />
      </div>
      <span style={{ fontSize: 12, color, fontWeight: 700, minWidth: 32 }}>{pct}%</span>
    </div>
  );
}

function MessageCard({ row, expanded, onToggle }) {
  const ac = ACTION_COLORS[row.action] || ACTION_COLORS.digest;
  const typeColor = TYPE_COLORS[row.message_type] || "#9ca3af";

  return (
    <div style={{
      border: `1.5px solid ${ac.border}`, borderRadius: 10, marginBottom: 12,
      background: ac.bg, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.07)",
    }}>
      {/* Header row */}
      <div
        onClick={onToggle}
        style={{
          display: "flex", alignItems: "center", gap: 10, padding: "10px 14px",
          cursor: "pointer", userSelect: "none",
        }}
      >
        <span style={{ fontWeight: 700, fontSize: 13, color: "#374151", minWidth: 80 }}>{row.message_id}</span>
        <span style={{ fontSize: 16 }}>{CONV_ICONS[row.conversation_type] || "💬"}</span>
        <span style={{ fontSize: 12, color: "#6b7280", flex: 1 }}>
          {row.group_name || row.business_name || row.sender_user_id || row.user_id}
        </span>
        <Badge text={row.action} color={ac.label} bg={ac.border} />
        <Badge text={row.message_type} color="#fff" bg={typeColor} />
        {row.media_type && <Badge text={row.media_type} color="#fff" bg="#6366f1" />}
        <span style={{ fontSize: 12, color: "#9ca3af", marginLeft: 4 }}>{row.created_at?.slice(5)}</span>
        <span style={{ fontSize: 14, color: "#9ca3af" }}>{expanded ? "▲" : "▼"}</span>
      </div>

      {expanded && (
        <div style={{ borderTop: `1px solid ${ac.border}`, padding: "12px 14px", background: "#fff" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {/* INPUT */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", marginBottom: 6, textTransform: "uppercase" }}>Input</div>
              <table style={{ fontSize: 12, width: "100%", borderCollapse: "collapse" }}>
                <tbody>
                  {[
                    ["User", row.user_id],
                    ["Type", row.conversation_type],
                    ["Group", row.group_name ? `${row.group_name} (${row.group_type})` : "—"],
                    ["Business", row.business_name || "—"],
                    ["Sender", row.sender_user_id || "—"],
                    ["Forwarded", row.forwarded_count],
                    ["Media", row.media_type ? `${row.media_type} / ${row.media_id}` : "—"],
                  ].map(([k, v]) => (
                    <tr key={k}>
                      <td style={{ color: "#9ca3af", paddingRight: 8, paddingBottom: 3, whiteSpace: "nowrap" }}>{k}</td>
                      <td style={{ color: "#374151", fontWeight: 500 }}>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {row.message_text && (
                <div style={{
                  marginTop: 8, background: "#f9fafb", border: "1px solid #e5e7eb",
                  borderRadius: 6, padding: "8px 10px", fontSize: 13, color: "#374151",
                  whiteSpace: "pre-wrap", maxHeight: 120, overflowY: "auto",
                }}>
                  {row.message_text}
                </div>
              )}

              {row.media_type === "image" && row.media_id && (
                <img
                  src={`/api/media/image/${row.media_id}`}
                  alt={row.media_id}
                  style={{ marginTop: 8, maxWidth: "100%", maxHeight: 160, borderRadius: 6, border: "1px solid #e5e7eb" }}
                  onError={(e) => { e.target.style.display = "none"; }}
                />
              )}

              {row.media_type === "voice" && row.media_id && (
                <audio controls style={{ marginTop: 8, width: "100%" }}>
                  <source src={`/api/media/audio/${row.media_id}`} />
                </audio>
              )}
            </div>

            {/* OUTPUT */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", marginBottom: 6, textTransform: "uppercase" }}>Routing Decision</div>
              <div style={{
                background: ac.bg, border: `1px solid ${ac.border}`,
                borderRadius: 8, padding: "10px 12px",
              }}>
                <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                  <Badge text={`Action: ${row.action}`} color={ac.label} bg={ac.border} />
                  <Badge text={row.message_type} color="#fff" bg={typeColor} />
                </div>
                <div style={{ fontSize: 12, color: "#374151", marginBottom: 8 }}>{row.reason}</div>
                <div style={{ marginBottom: 8 }}>
                  <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 3 }}>Confidence</div>
                  <ConfidenceBar value={row.confidence} />
                </div>
                {row.evidence_message_ids && row.evidence_message_ids !== "none" && (
                  <div>
                    <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 3 }}>Evidence</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {row.evidence_message_ids.split(";").map((id) => (
                        <span key={id} style={{
                          background: "#f3f4f6", border: "1px solid #d1d5db",
                          borderRadius: 4, padding: "1px 6px", fontSize: 11, color: "#374151",
                        }}>{id.trim()}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const ACTIONS = ["all", "notify", "digest", "mute"];
const TYPES = ["all", "urgent", "scam", "business_update", "promotion", "greeting", "forward", "personal", "event", "spam", "unknown"];

export default function App() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterAction, setFilterAction] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    fetch("/api/simulation")
      .then((r) => r.json())
      .then((data) => { setRows(data); setLoading(false); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }, []);

  const filtered = rows.filter((r) => {
    if (filterAction !== "all" && r.action !== filterAction) return false;
    if (filterType !== "all" && r.message_type !== filterType) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        r.message_id.includes(q) ||
        (r.message_text || "").toLowerCase().includes(q) ||
        (r.group_name || "").toLowerCase().includes(q) ||
        (r.business_name || "").toLowerCase().includes(q) ||
        (r.reason || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const counts = { notify: 0, digest: 0, mute: 0 };
  rows.forEach((r) => { if (counts[r.action] !== undefined) counts[r.action]++; });

  const toggleAll = () => {
    if (Object.keys(expanded).length === filtered.length) setExpanded({});
    else setExpanded(Object.fromEntries(filtered.map((r) => [r.message_id, true])));
  };

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 1100, margin: "0 auto", padding: "24px 16px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, color: "#111827", marginBottom: 4 }}>
        📨 Message Notification Router — Simulation Viewer
      </h1>
      <p style={{ color: "#6b7280", fontSize: 13, marginBottom: 20 }}>
        Input/output simulation for every message in <code>dataset/messages.csv</code>
      </p>

      {/* Stats */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "Total", value: rows.length, color: "#374151", bg: "#f3f4f6" },
          { label: "Notify", value: counts.notify, color: "#065f46", bg: "#d1fae5" },
          { label: "Digest", value: counts.digest, color: "#1e3a8a", bg: "#dbeafe" },
          { label: "Mute", value: counts.mute, color: "#7f1d1d", bg: "#fee2e2" },
        ].map(({ label, value, color, bg }) => (
          <div key={label} style={{
            background: bg, borderRadius: 8, padding: "8px 18px",
            textAlign: "center", minWidth: 80,
          }}>
            <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
            <div style={{ fontSize: 11, color, fontWeight: 600 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        <input
          placeholder="Search messages, groups, reasons…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: 1, minWidth: 200, padding: "7px 12px", borderRadius: 6,
            border: "1px solid #d1d5db", fontSize: 13, outline: "none",
          }}
        />
        <select value={filterAction} onChange={(e) => setFilterAction(e.target.value)}
          style={{ padding: "7px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: 13 }}>
          {ACTIONS.map((a) => <option key={a} value={a}>{a === "all" ? "All Actions" : a}</option>)}
        </select>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
          style={{ padding: "7px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: 13 }}>
          {TYPES.map((t) => <option key={t} value={t}>{t === "all" ? "All Types" : t}</option>)}
        </select>
        <button onClick={toggleAll} style={{
          padding: "7px 14px", borderRadius: 6, border: "1px solid #d1d5db",
          background: "#f9fafb", fontSize: 13, cursor: "pointer",
        }}>
          {Object.keys(expanded).length === filtered.length ? "Collapse All" : "Expand All"}
        </button>
        <span style={{ fontSize: 12, color: "#9ca3af" }}>{filtered.length} shown</span>
      </div>

      {loading && <div style={{ textAlign: "center", padding: 40, color: "#6b7280" }}>Loading…</div>}
      {error && <div style={{ color: "#ef4444", padding: 16 }}>Error: {error}</div>}

      {filtered.map((row) => (
        <MessageCard
          key={row.message_id}
          row={row}
          expanded={!!expanded[row.message_id]}
          onToggle={() => setExpanded((prev) => ({ ...prev, [row.message_id]: !prev[row.message_id] }))}
        />
      ))}
    </div>
  );
}
