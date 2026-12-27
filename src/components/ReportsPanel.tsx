"use client";

import React, { useRef, useState } from "react";
import {
  Download,
  Upload,
  FileSpreadsheet,
  Trash2,
  RotateCcw,
  Filter,
  Cloud,
  Copy,
  RefreshCw,
} from "lucide-react";
import {
  TeamMember,
  TrackerState,
  getCategoryMeta,
} from "@/types/tracker";
import {
  exportEntriesToCSV,
  formatReadableDate,
  getMonthInfo,
  getTodayISO,
  getWeekRange,
} from "@/lib/storage";

interface ReportsPanelProps {
  state: TrackerState;
  currentUser: TeamMember;
  syncStatus: "local" | "connected" | "syncing" | "error";
  onSaveCloudSyncUrl: (url: string) => void;
  onManualPullCloud: () => void;
  onImportState: (next: TrackerState) => void;
  onClearEntries: () => void;
  onResetDemo: () => void;
  onNotify: (msg: string) => void;
}

type ReportPeriod = "today" | "week" | "month" | "all";

export default function ReportsPanel({
  state,
  currentUser,
  syncStatus,
  onSaveCloudSyncUrl,
  onManualPullCloud,
  onImportState,
  onClearEntries,
  onResetDemo,
  onNotify,
}: ReportsPanelProps) {
  const [period, setPeriod] = useState<ReportPeriod>("all");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [clientFilter, setClientFilter] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<"all" | "created" | "posted">(
    "all"
  );
  const [cloudUrlInput, setCloudUrlInput] = useState(
    state.settings.cloudSyncUrl || ""
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const todayISO = getTodayISO();
  const weekInfo = getWeekRange(todayISO);
  const monthInfo = getMonthInfo(todayISO);
  const categories = state.settings.categories;

  const filtered = state.entries
    .filter((e) => {
      if (dateFilter) return e.date === dateFilter;
      if (period === "today") return e.date === todayISO;
      if (period === "week")
        return e.date >= weekInfo.start && e.date <= weekInfo.end;
      if (period === "month") return e.date.startsWith(monthInfo.prefix);
      return true;
    })
    .filter((e) =>
      categoryFilter === "all" ? true : e.category === categoryFilter
    )
    .filter((e) =>
      clientFilter === "all" ? true : e.clientId === clientFilter
    )
    .filter((e) => (kindFilter === "all" ? true : e.kind === kindFilter))
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
    );

  const totalCreated = filtered
    .filter((e) => e.kind === "created")
    .reduce((s, e) => s + e.count, 0);
  const totalPosted = filtered
    .filter((e) => e.kind === "posted")
    .reduce((s, e) => s + e.count, 0);

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `agency-tracker-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Backup JSON file downloaded.");
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as TrackerState;
        if (
          !parsed?.settings ||
          !Array.isArray(parsed?.team) ||
          !Array.isArray(parsed?.entries)
        ) {
          onNotify("Invalid backup file format.");
          return;
        }
        onImportState(parsed);
      } catch {
        onNotify("Failed to read JSON backup file.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const copyTeamSyncLink = async () => {
    const url = state.settings.cloudSyncUrl?.trim();
    if (!url || typeof window === "undefined") return;
    const base = window.location.origin + window.location.pathname;
    const shareLink = `${base}?sync=${encodeURIComponent(url)}`;
    try {
      await navigator.clipboard.writeText(shareLink);
      onNotify("Live Team Sync Link copied! Share with your team.");
    } catch {
      onNotify(shareLink);
    }
  };

  return (
    <div className="stack-lg">
      <div className="section-header">
        <div>
          <h1 className="section-title">Agency Reports & Cloud Sync</h1>
          <p className="section-sub">
            Filter Daily, Weekly, Monthly, or Client-wise logs, export Excel CSV
            reports, or connect live multi-device Firebase Cloud Sync.
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              exportEntriesToCSV(filtered, state.settings.melaName)
            }
          >
            <FileSpreadsheet size={16} />
            Export CSV (Excel)
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportJSON}
          >
            <Download size={16} />
            Backup JSON
          </button>
          {currentUser.role === "admin" && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={16} />
                Restore JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                style={{ display: "none" }}
                onChange={handleImportFile}
              />
            </>
          )}
        </div>
      </div>

      {/* Live Multi-Device Cloud Sync (Firebase Realtime DB) */}
      {currentUser.role === "admin" && (
        <div className="card stack-md">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                className="squircle-icon"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background:
                    syncStatus === "connected"
                      ? "var(--posting)"
                      : "var(--accent)",
                }}
              >
                <Cloud size={18} />
              </div>
              <div>
                <h2 style={{ fontSize: "1rem", fontWeight: 800 }}>
                  Live Multi-Device Cloud Sync (Free Firebase Realtime DB)
                </h2>
                <p className="form-hint">
                  Paste your free Firebase Realtime Database URL so every team
                  member&apos;s phone syncs live in real time.
                </p>
              </div>
            </div>

            <span
              className="pill"
              style={{
                background:
                  syncStatus === "connected"
                    ? "var(--posting-bg)"
                    : syncStatus === "error"
                    ? "var(--danger-bg)"
                    : "var(--accent-soft)",
                color:
                  syncStatus === "connected"
                    ? "var(--posting)"
                    : syncStatus === "error"
                    ? "var(--danger)"
                    : "var(--accent)",
              }}
            >
              {syncStatus === "connected"
                ? "Cloud Sync Live"
                : syncStatus === "syncing"
                ? "Syncing..."
                : syncStatus === "error"
                ? "Sync Error — Check DB Rules"
                : "Local Mode"}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <input
              type="url"
              className="input mono"
              style={{ flex: 1, minWidth: 240 }}
              placeholder="https://your-project-default-rtdb.firebaseio.com"
              value={cloudUrlInput}
              onChange={(e) => setCloudUrlInput(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onSaveCloudSyncUrl(cloudUrlInput.trim())}
            >
              Connect & Sync
            </button>
            {state.settings.cloudSyncUrl && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onManualPullCloud}
                >
                  <RefreshCw size={13} /> Refresh
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={copyTeamSyncLink}
                >
                  <Copy size={13} /> Copy Team Sync Link
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card stack-md">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontWeight: 700,
              fontSize: "0.9rem",
            }}
          >
            <Filter size={15} />
            Filter Entries
          </div>

          <div className="segmented">
            {(
              [
                { id: "today", label: "Today" },
                { id: "week", label: "This Week" },
                { id: "month", label: "This Month" },
                { id: "all", label: "All Time" },
              ] as { id: ReportPeriod; label: string }[]
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                className={`segmented-btn ${
                  !dateFilter && period === p.id ? "active" : ""
                }`}
                onClick={() => {
                  setDateFilter("");
                  setPeriod(p.id);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid-4">
          <div className="form-group">
            <label htmlFor="filter-client" className="form-label">
              Client / Brand
            </label>
            <select
              id="filter-client"
              className="select"
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
            >
              <option value="all">All Clients</option>
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-cat" className="form-label">
              Category
            </label>
            <select
              id="filter-cat"
              className="select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-kind" className="form-label">
              Entry Type
            </label>
            <select
              id="filter-kind"
              className="select"
              value={kindFilter}
              onChange={(e) =>
                setKindFilter(e.target.value as "all" | "created" | "posted")
              }
            >
              <option value="all">All (Created + Posted)</option>
              <option value="created">Created</option>
              <option value="posted">Posted</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-date" className="form-label">
              Specific Date
            </label>
            <input
              id="filter-date"
              type="date"
              className="input"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 16,
            fontSize: "0.86rem",
            fontWeight: 700,
          }}
        >
          <span>
            Filtered Created: <strong className="mono">{totalCreated}</strong>
          </span>
          <span style={{ color: "var(--posting)" }}>
            Filtered Posted: <strong className="mono">{totalPosted}</strong>
          </span>
        </div>
      </div>

      {/* Report Table */}
      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Category</th>
                <th>Client</th>
                <th>Count</th>
                <th>Status</th>
                <th>Title</th>
                <th>Member</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    No matching entries found for the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => {
                  const catMeta = getCategoryMeta(categories, entry.category);
                  const isPosted = entry.kind === "posted";
                  const status = entry.approvalStatus ?? "pending";
                  return (
                    <tr key={entry.id}>
                      <td className="mono" style={{ whiteSpace: "nowrap" }}>
                        {formatReadableDate(entry.date)}
                      </td>
                      <td>
                        <span
                          className="pill"
                          style={{
                            background: isPosted
                              ? "var(--posting-bg)"
                              : "var(--accent-soft)",
                            color: isPosted
                              ? "var(--posting)"
                              : "var(--accent)",
                          }}
                        >
                          {isPosted ? "POSTED" : "CREATED"}
                        </span>
                      </td>
                      <td>
                        <span
                          className="pill"
                          style={{
                            background: catMeta.bg,
                            color: catMeta.color,
                          }}
                        >
                          {catMeta.label}
                        </span>
                      </td>
                      <td>{entry.clientName ?? "—"}</td>
                      <td className="mono" style={{ fontWeight: 800 }}>
                        {entry.count}
                      </td>
                      <td>
                        {isPosted ? (
                          <span className="form-hint">
                            {entry.platform ?? "Live"}
                          </span>
                        ) : (
                          <span
                            className="pill"
                            style={{
                              background:
                                status === "approved"
                                  ? "var(--posting-bg)"
                                  : status === "revision"
                                  ? "var(--danger-bg)"
                                  : "rgba(245, 158, 11, 0.14)",
                              color:
                                status === "approved"
                                  ? "var(--posting)"
                                  : status === "revision"
                                  ? "var(--danger)"
                                  : "#d97706",
                            }}
                          >
                            {status === "approved"
                              ? "Approved"
                              : status === "revision"
                              ? "Revision"
                              : "In Review"}
                          </span>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{entry.title}</div>
                        {entry.notes && (
                          <div className="form-hint">{entry.notes}</div>
                        )}
                      </td>
                      <td>{entry.memberName}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Data Controls */}
      {currentUser.role === "admin" && (
        <div className="card">
          <h2 style={{ fontSize: "1rem", fontWeight: 800, marginBottom: 6 }}>
            Admin Data Controls
          </h2>
          <p className="form-hint" style={{ marginBottom: 14 }}>
            Clear sample entries before starting a new month while keeping your
            team, clients, and targets intact.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-danger-soft"
              onClick={onClearEntries}
            >
              <Trash2 size={15} />
              Clear All Work Entries
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onResetDemo}
            >
              <RotateCcw size={15} />
              Reset Default Demo Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
