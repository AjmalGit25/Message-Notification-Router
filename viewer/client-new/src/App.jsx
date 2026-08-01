import { useEffect, useState } from "react";

const ACTION_STYLES = {
  notify: {
    card:   "border-emerald-500 bg-emerald-50",
    badge:  "bg-emerald-500 text-emerald-50",
    panel:  "border-t border-emerald-500",
    output: "bg-emerald-50 border border-emerald-500",
  },
  digest: {
    card:   "border-blue-500 bg-blue-50",
    badge:  "bg-blue-500 text-blue-50",
    panel:  "border-t border-blue-500",
    output: "bg-blue-50 border border-blue-500",
  },
  mute: {
    card:   "border-red-400 bg-red-50",
    badge:  "bg-red-400 text-red-50",
    panel:  "border-t border-red-400",
    output: "bg-red-50 border border-red-400",
  },
};

const TYPE_BADGE = {
  scam:            "bg-red-500 text-white",
  urgent:          "bg-orange-500 text-white",
  business_update: "bg-blue-500 text-white",
  promotion:       "bg-violet-500 text-white",
  greeting:        "bg-gray-400 text-white",
  forward:         "bg-amber-500 text-white",
  personal:        "bg-sky-500 text-white",
  event:           "bg-emerald-500 text-white",
  spam:            "bg-red-600 text-white",
  unknown:         "bg-gray-400 text-white",
};

const confidenceBarCls  = (p) => p >= 85 ? "bg-emerald-500" : p >= 75 ? "bg-amber-400" : "bg-gray-400";
const confidenceTextCls = (p) => p >= 85 ? "text-emerald-600" : p >= 75 ? "text-amber-500" : "text-gray-500";

const CONV_ICONS = { group: "👥", personal: "👤", business: "🏢" };
const ACTIONS    = ["all", "notify", "digest", "mute"];
const TYPES      = ["all", "urgent", "scam", "business_update", "promotion", "greeting", "forward", "personal", "event", "spam", "unknown"];

function Badge({ text, className }) {
  return (
    <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${className}`}>
      {text}
    </span>
  );
}

function ConfidenceBar({ value }) {
  const pct = Math.round(parseFloat(value) * 100);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-200 rounded h-1.5">
        <div
          className={`h-1.5 rounded transition-all duration-300 ${confidenceBarCls(pct)}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`text-xs font-bold w-8 text-right ${confidenceTextCls(pct)}`}>{pct}%</span>
    </div>
  );
}

function MessageCard({ row, expanded, onToggle }) {
  const ac        = ACTION_STYLES[row.action] || ACTION_STYLES.digest;
  const typeBadge = TYPE_BADGE[row.message_type] || "bg-gray-400 text-white";

  return (
    <div className={`border-[1.5px] rounded-xl mb-3 overflow-hidden shadow-sm ${ac.card}`}>

      {/* ── Header ── */}
      <div onClick={onToggle} className="flex items-center gap-2.5 px-4 py-2.5 cursor-pointer select-none">
        <span className="font-bold text-[13px] text-gray-700 w-20 shrink-0">{row.message_id}</span>
        <span className="text-base">{CONV_ICONS[row.conversation_type] || "💬"}</span>
        <span className="text-xs text-gray-500 flex-1 truncate">
          {row.group_name || row.business_name || row.sender_user_id || row.user_id}
        </span>
        <Badge text={row.action}       className={ac.badge} />
        <Badge text={row.message_type} className={typeBadge} />
        {row.media_type && <Badge text={row.media_type} className="bg-indigo-500 text-white" />}
        <span className="text-[11px] text-gray-400 ml-1 shrink-0">{row.created_at?.slice(5)}</span>
        <span className="text-gray-400 text-sm">{expanded ? "▲" : "▼"}</span>
      </div>

      {/* ── Expanded panel ── */}
      {expanded && (
        <div className={`${ac.panel} bg-white px-4 py-3`}>
          <div className="grid grid-cols-2 gap-4">

            {/* INPUT */}
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Input</p>
              <table className="text-xs w-full">
                <tbody>
                  {[
                    ["User",      row.user_id],
                    ["Type",      row.conversation_type],
                    ["Group",     row.group_name ? `${row.group_name} (${row.group_type})` : "—"],
                    ["Business",  row.business_name || "—"],
                    ["Sender",    row.sender_user_id || "—"],
                    ["Forwarded", row.forwarded_count],
                    ["Media",     row.media_type ? `${row.media_type} / ${row.media_id}` : "—"],
                  ].map(([k, v]) => (
                    <tr key={k}>
                      <td className="text-gray-400 pr-2 pb-1 whitespace-nowrap">{k}</td>
                      <td className="text-gray-700 font-medium pb-1">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {row.message_text && (
                <div className="mt-2 bg-gray-50 border border-gray-200 rounded-md px-2.5 py-2 text-[13px] text-gray-700 whitespace-pre-wrap max-h-28 overflow-y-auto">
                  {row.message_text}
                </div>
              )}

              {row.media_type === "image" && row.media_id && (
                <img
                  src={`/api/media/image/${row.media_id}`}
                  alt={row.media_id}
                  className="mt-2 max-w-full max-h-40 rounded-md border border-gray-200"
                  onError={(e) => { e.target.style.display = "none"; }}
                />
              )}

              {row.media_type === "voice" && row.media_id && (
                <audio controls className="mt-2 w-full">
                  <source src={`/api/media/audio/${row.media_id}`} />
                </audio>
              )}
            </div>

            {/* OUTPUT */}
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Routing Decision</p>
              <div className={`rounded-lg p-3 ${ac.output}`}>
                <div className="flex flex-wrap gap-2 mb-2">
                  <Badge text={`Action: ${row.action}`} className={ac.badge} />
                  <Badge text={row.message_type}        className={typeBadge} />
                </div>
                <p className="text-xs text-gray-700 mb-3">{row.reason}</p>
                <div className="mb-3">
                  <p className="text-[11px] text-gray-400 mb-1">Confidence</p>
                  <ConfidenceBar value={row.confidence} />
                </div>
                {row.evidence_message_ids && row.evidence_message_ids !== "none" && (
                  <div>
                    <p className="text-[11px] text-gray-400 mb-1">Evidence</p>
                    <div className="flex flex-wrap gap-1">
                      {row.evidence_message_ids.split(";").map((id) => (
                        <span key={id} className="bg-gray-100 border border-gray-300 rounded px-1.5 py-0.5 text-[11px] text-gray-600">
                          {id.trim()}
                        </span>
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

export default function App() {
  const [rows, setRows]                 = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(null);
  const [filterAction, setFilterAction] = useState("all");
  const [filterType, setFilterType]     = useState("all");
  const [search, setSearch]             = useState("");
  const [expanded, setExpanded]         = useState({});

  useEffect(() => {
    fetch("/api/simulation")
      .then((r) => r.json())
      .then((data) => { setRows(data); setLoading(false); })
      .catch((e)  => { setError(e.message); setLoading(false); });
  }, []);

  const filtered = rows.filter((r) => {
    if (filterAction !== "all" && r.action !== filterAction) return false;
    if (filterType   !== "all" && r.message_type !== filterType) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        r.message_id.includes(q) ||
        (r.message_text  || "").toLowerCase().includes(q) ||
        (r.group_name    || "").toLowerCase().includes(q) ||
        (r.business_name || "").toLowerCase().includes(q) ||
        (r.reason        || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const counts = { notify: 0, digest: 0, mute: 0 };
  rows.forEach((r) => { if (counts[r.action] !== undefined) counts[r.action]++; });

  const allExpanded = filtered.length > 0 && Object.keys(expanded).length === filtered.length;
  const toggleAll   = () =>
    allExpanded
      ? setExpanded({})
      : setExpanded(Object.fromEntries(filtered.map((r) => [r.message_id, true])));

  const selectCls = "px-2.5 py-1.5 rounded-md border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-400";

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 font-sans">

      <h1 className="text-2xl font-extrabold text-gray-900 mb-1">
        📨 Message Notification Router — Simulation Viewer
      </h1>
      <p className="text-sm text-gray-500 mb-6">
        Input/output simulation for every message in{" "}
        <code className="bg-gray-100 px-1 rounded text-xs">dataset/messages.csv</code>
      </p>

      {/* Stats */}
      <div className="flex flex-wrap gap-3 mb-6">
        {[
          { label: "Total",  value: rows.length,   cls: "bg-gray-100 text-gray-700 border border-gray-300" },
          { label: "Notify", value: counts.notify, cls: "bg-emerald-100 text-emerald-800 border border-emerald-300" },
          { label: "Digest", value: counts.digest, cls: "bg-blue-100 text-blue-800 border border-blue-300" },
          { label: "Mute",   value: counts.mute,   cls: "bg-red-100 text-red-800 border border-red-300" },
        ].map(({ label, value, cls }) => (
          <div key={label} className={`rounded-lg px-8 py-2 text-center ${cls}`}>
            <div className="text-2xl font-extrabold">{value}</div>
            <div className="text-[11px] font-semibold uppercase tracking-wide">{label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center mb-4">
        <input
          placeholder="Search messages, groups, reasons…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-48 px-3 py-1.5 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <select value={filterAction} onChange={(e) => setFilterAction(e.target.value)} className={selectCls}>
          {ACTIONS.map((a) => <option key={a} value={a}>{a === "all" ? "All Actions" : a}</option>)}
        </select>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={selectCls}>
          {TYPES.map((t) => <option key={t} value={t}>{t === "all" ? "All Types" : t}</option>)}
        </select>
        <button
          onClick={toggleAll}
          className="px-3 py-1.5 rounded-md border border-gray-300 bg-gray-50 hover:bg-gray-100 text-sm cursor-pointer transition-colors"
        >
          {allExpanded ? "Collapse All" : "Expand All"}
        </button>
        <span className="text-xs text-gray-400">{filtered.length} shown</span>
      </div>

      {loading && <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>}
      {error   && (
        <div className="text-red-500 bg-red-50 border border-red-200 rounded-md px-4 py-3 text-sm mb-4">
          Error: {error}
        </div>
      )}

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
