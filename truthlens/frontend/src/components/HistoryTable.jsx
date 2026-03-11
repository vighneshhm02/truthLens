import React, { useState } from "react";
import { History, RefreshCw, ChevronUp, ChevronDown } from "lucide-react";

const VERDICT_STYLES = {
  REAL:      "badge-real",
  FAKE:      "badge-fake",
  UNCERTAIN: "badge-uncertain",
};

const VERDICT_DOTS = {
  REAL:      "bg-emerald-400",
  FAKE:      "bg-red-400",
  UNCERTAIN: "bg-amber-400",
};

function ScoreBar({ score }) {
  const color =
    score >= 70 ? "bg-emerald-500" : score >= 40 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-gray-700 overflow-hidden min-w-[50px]">
        <div
          className={`h-full rounded-full ${color} transition-all duration-500`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className="text-xs text-gray-400 w-9 text-right font-mono">{score}%</span>
    </div>
  );
}

function formatDate(isoString) {
  if (!isoString) return "—";
  try {
    const d = new Date(isoString);
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return isoString;
  }
}

function truncate(str, n = 60) {
  if (!str) return "—";
  return str.length > n ? str.slice(0, n) + "…" : str;
}

export default function HistoryTable({ history = [], loading, onRefresh }) {
  const [sortKey, setSortKey] = useState("created_at");
  const [sortDir, setSortDir] = useState("desc");

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const sorted = [...history].sort((a, b) => {
    let av = a[sortKey];
    let bv = b[sortKey];
    if (sortKey === "created_at") {
      av = new Date(av).getTime();
      bv = new Date(bv).getTime();
    }
    if (sortKey === "score") {
      av = Number(av);
      bv = Number(bv);
    }
    if (av < bv) return sortDir === "asc" ? -1 : 1;
    if (av > bv) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  const SortIcon = ({ col }) => {
    if (sortKey !== col)
      return <ChevronUp size={12} className="opacity-20" />;
    return sortDir === "asc" ? (
      <ChevronUp size={12} className="text-primary-400" />
    ) : (
      <ChevronDown size={12} className="text-primary-400" />
    );
  };

  return (
    <div className="card overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <History size={16} className="text-primary-400" />
          <h3 className="font-semibold text-gray-200">Recent Analyses</h3>
          {history.length > 0 && (
            <span className="text-xs text-gray-500 bg-gray-800 rounded-full px-2 py-0.5">
              last {history.length}
            </span>
          )}
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="btn-ghost text-xs py-1.5 px-3"
          title="Refresh history"
        >
          <RefreshCw
            size={13}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Empty / Loading state */}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-gray-500">
          <RefreshCw size={18} className="animate-spin mr-2" />
          Loading history…
        </div>
      ) : history.length === 0 ? (
        <div className="text-center py-12">
          <History size={32} className="mx-auto mb-3 text-gray-700" />
          <p className="text-gray-500 text-sm">No analyses yet.</p>
          <p className="text-gray-600 text-xs mt-1">
            Your first analysis will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="history-table w-full">
            <thead className="bg-gray-800/50">
              <tr>
                <th className="w-8">#</th>
                <th>
                  <button
                    className="flex items-center gap-1 hover:text-gray-200 transition-colors"
                    onClick={() => handleSort("input_text")}
                  >
                    Article <SortIcon col="input_text" />
                  </button>
                </th>
                <th>
                  <button
                    className="flex items-center gap-1 hover:text-gray-200 transition-colors"
                    onClick={() => handleSort("verdict")}
                  >
                    Verdict <SortIcon col="verdict" />
                  </button>
                </th>
                <th>
                  <button
                    className="flex items-center gap-1 hover:text-gray-200 transition-colors"
                    onClick={() => handleSort("score")}
                  >
                    Score <SortIcon col="score" />
                  </button>
                </th>
                <th className="hidden sm:table-cell">Type</th>
                <th className="hidden md:table-cell">
                  <button
                    className="flex items-center gap-1 hover:text-gray-200 transition-colors"
                    onClick={() => handleSort("created_at")}
                  >
                    When <SortIcon col="created_at" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((item, idx) => (
                <tr key={item.id}>
                  <td className="text-gray-600 font-mono text-xs">{idx + 1}</td>
                  <td>
                    <p
                      className="max-w-xs truncate text-gray-300 text-xs"
                      title={item.input_text}
                    >
                      {truncate(item.input_text, 55)}
                    </p>
                  </td>
                  <td>
                    <span className={VERDICT_STYLES[item.verdict] || "badge-uncertain"}>
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          VERDICT_DOTS[item.verdict] || "bg-gray-400"
                        }`}
                      />
                      {item.verdict}
                    </span>
                  </td>
                  <td className="min-w-[100px]">
                    <ScoreBar score={item.score} />
                  </td>
                  <td className="hidden sm:table-cell">
                    <span className="text-xs bg-gray-800 text-gray-400 rounded px-1.5 py-0.5">
                      {item.input_type}
                    </span>
                  </td>
                  <td className="hidden md:table-cell text-gray-500 text-xs whitespace-nowrap">
                    {formatDate(item.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
