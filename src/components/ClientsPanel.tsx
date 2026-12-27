"use client";

import React, { useState } from "react";
import {
  Briefcase,
  Plus,
  Trash2,
  CheckCircle2,
  Pencil,
  Check,
  X,
  Users,
  RotateCcw,
  ClipboardCheck,
  Send,
  PlusCircle,
} from "lucide-react";
import {
  ApprovalStatus,
  CATEGORY_COLOR_PRESETS,
  ClientItem,
  PLATFORMS,
  Platform,
  ROLE_META,
  TeamMember,
  WorkCategoryConfig,
  WorkEntry,
  getCategoryMeta,
} from "@/types/tracker";
import {
  formatReadableDate,
  getMonthInfo,
  getWeekRange,
} from "@/lib/storage";

type ClientScope = "daily" | "weekly" | "monthly";

interface ClientsPanelProps {
  clients: ClientItem[];
  categories: WorkCategoryConfig[];
  team: TeamMember[];
  entries: WorkEntry[];
  selectedDate: string;
  isAdmin: boolean;
  onAddClient: (client: Omit<ClientItem, "id">) => void;
  onUpdateClient: (id: string, updates: Partial<Omit<ClientItem, "id">>) => void;
  onDeleteClient: (id: string) => void;
  onAddEntry: (entry: Omit<WorkEntry, "id" | "createdAt">) => void;
  onUpdateApproval: (entryId: string, status: ApprovalStatus) => void;
  onDeleteEntry: (id: string) => void;
}

export default function ClientsPanel({
  clients,
  categories,
  team,
  entries,
  selectedDate,
  isAdmin,
  onAddClient,
  onUpdateClient,
  onDeleteClient,
  onAddEntry,
  onUpdateApproval,
  onDeleteEntry,
}: ClientsPanelProps) {
  const [scope, setScope] = useState<ClientScope>("monthly");

  // Add client form — ONLY 1 target input (Monthly), Daily & Weekly auto-calculate!
  const [name, setName] = useState("");
  const [monthlyTarget, setMonthlyTarget] = useState<number>(100);
  const [color, setColor] = useState<string>(CATEGORY_COLOR_PRESETS[0].color);

  // Edit client state
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [editClientForm, setEditClientForm] = useState<{
    name: string;
    monthlyTarget: number;
    color: string;
  } | null>(null);

  // Admin Verify & Log Modal for a specific client
  const [auditClientId, setAuditClientId] = useState<string | null>(null);
  const [logMemberId, setLogMemberId] = useState<string>(
    team.find((m) => m.active && m.role !== "admin")?.id ?? team[0]?.id ?? ""
  );
  const [logCategory, setLogCategory] = useState<string>(
    categories[0]?.id ?? "video"
  );
  const [logKind, setLogKind] = useState<"created" | "posted">("created");
  const [logPlatform, setLogPlatform] = useState<Platform>("Instagram");
  const [logCount, setLogCount] = useState<number>(1);
  const [logTitle, setLogTitle] = useState("");

  const weekInfo = getWeekRange(selectedDate);
  const monthInfo = getMonthInfo(selectedDate);

  const inScope = (e: WorkEntry) => {
    if (scope === "daily") return e.date === selectedDate;
    if (scope === "weekly")
      return e.date >= weekInfo.start && e.date <= weekInfo.end;
    return e.date.startsWith(monthInfo.prefix);
  };

  const scopedEntries = entries.filter(inScope);
  const scopeLabel =
    scope === "daily"
      ? formatReadableDate(selectedDate)
      : scope === "weekly"
      ? `Week (${weekInfo.label})`
      : monthInfo.label;

  const getClientTarget = (c: ClientItem) => {
    const monthly = c.monthlyTarget;
    const weekly = Math.max(1, Math.round(monthly / 4));
    const daily = Math.max(1, Math.round(monthly / 25));
    if (scope === "daily") return daily;
    if (scope === "weekly") return weekly;
    return monthly;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const m = Math.max(1, Math.floor(Number(monthlyTarget) || 0));
    onAddClient({
      name: name.trim(),
      dailyTarget: Math.max(1, Math.round(m / 25)),
      weeklyTarget: Math.max(1, Math.round(m / 4)),
      monthlyTarget: m,
      color,
      active: true,
    });
    setName("");
    setMonthlyTarget(100);
  };

  const startEdit = (c: ClientItem) => {
    setEditingClientId(c.id);
    setEditClientForm({
      name: c.name,
      monthlyTarget: c.monthlyTarget,
      color: c.color,
    });
  };

  const saveEdit = (id: string) => {
    if (!editClientForm || !editClientForm.name.trim()) return;
    const m = Math.max(1, Math.floor(editClientForm.monthlyTarget || 0));
    onUpdateClient(id, {
      name: editClientForm.name.trim(),
      dailyTarget: Math.max(1, Math.round(m / 25)),
      weeklyTarget: Math.max(1, Math.round(m / 4)),
      monthlyTarget: m,
      color: editClientForm.color,
    });
    setEditingClientId(null);
    setEditClientForm(null);
  };

  const auditClient = clients.find((c) => c.id === auditClientId) ?? null;
  const activeMembers = team.filter((m) => m.active);

  const handleMemberSelectChange = (memberId: string) => {
    setLogMemberId(memberId);
    const mem = team.find((m) => m.id === memberId);
    if (!mem) return;
    if (mem.role === "posting") {
      setLogKind("posted");
    } else if (
      mem.role === "video" ||
      mem.role === "graphic" ||
      mem.role === "reel"
    ) {
      setLogKind("created");
      setLogCategory(mem.role);
    }
  };

  const handleAdminLogForClient = (qty: number) => {
    if (!auditClient) return;
    const member = team.find((m) => m.id === logMemberId) ?? team[0];
    if (!member) return;
    const safeCount = Math.max(1, Math.floor(Number(qty) || 1));
    const catMeta = getCategoryMeta(categories, logCategory);
    const defaultTitle =
      logKind === "posted"
        ? `${safeCount} ${catMeta.label} Posted for ${auditClient.name} (${logPlatform})`
        : `${safeCount} ${catMeta.label} Created for ${auditClient.name}`;

    onAddEntry({
      kind: logKind,
      category: logCategory,
      clientId: auditClient.id,
      clientName: auditClient.name,
      count: safeCount,
      title: logTitle.trim() || defaultTitle,
      platform: logKind === "posted" ? logPlatform : undefined,
      approvalStatus: logKind === "created" ? "approved" : undefined,
      date: selectedDate,
      memberId: member.id,
      memberName: member.name,
      memberRole: member.role,
    });
    setLogTitle("");
    setLogCount(1);
  };

  return (
    <div className="stack-lg">
      {/* Header + Period Switcher */}
      <div className="section-header">
        <div>
          <h1 className="section-title">
            Client Targets & Team Breakdown ({scopeLabel})
          </h1>
          <p className="section-sub">
            Daily, Weekly, and Monthly targets per client — see exactly which
            team member created or posted how much for each client.
          </p>
        </div>

        <div className="segmented" role="tablist" aria-label="Client period">
          {(["daily", "weekly", "monthly"] as ClientScope[]).map((s) => (
            <button
              key={s}
              type="button"
              className={`segmented-btn ${scope === s ? "active" : ""}`}
              onClick={() => setScope(s)}
            >
              {s === "daily" ? "Daily" : s === "weekly" ? "Weekly" : "Monthly"}
            </button>
          ))}
        </div>
      </div>

      {/* Add New Client Card (Admin) — 1 Simple Monthly Goal */}
      {isAdmin && (
        <div className="card">
          <h2 style={{ fontSize: "1.02rem", fontWeight: 800, marginBottom: 12 }}>
            Add New Client / Brand
          </h2>
          <form onSubmit={handleSubmit} className="grid-3" style={{ alignItems: "end" }}>
            <div className="form-group">
              <label htmlFor="client-name" className="form-label">
                Client Name
              </label>
              <input
                id="client-name"
                type="text"
                className="input"
                placeholder="e.g. Nike India, Sharma Jewellers"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="client-monthly" className="form-label">
                Monthly Goal (Auto: ~{Math.max(1, Math.round(monthlyTarget / 25))}/day · ~{Math.max(1, Math.round(monthlyTarget / 4))}/wk)
              </label>
              <input
                id="client-monthly"
                type="number"
                min={1}
                className="input mono"
                value={monthlyTarget}
                onChange={(e) =>
                  setMonthlyTarget(Math.max(1, Number(e.target.value) || 1))
                }
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                {CATEGORY_COLOR_PRESETS.map((p) => (
                  <button
                    key={p.color}
                    type="button"
                    onClick={() => setColor(p.color)}
                    title={p.name}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 999,
                      background: p.color,
                      border:
                        color === p.color
                          ? "3px solid #161126"
                          : "2px solid #fff",
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>

              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={15} /> Add Client
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Client Cards Grid with Team Breakdown & Admin Verify/Add */}
      <div className="grid-2">
        {clients.map((client) => {
          const isEditing = editingClientId === client.id && editClientForm;
          const cEntries = scopedEntries.filter((e) => e.clientId === client.id);
          const target = getClientTarget(client);
          const created = cEntries
            .filter((e) => e.kind === "created")
            .reduce((s, e) => s + e.count, 0);
          const posted = cEntries
            .filter((e) => e.kind === "posted")
            .reduce((s, e) => s + e.count, 0);
          const remaining = Math.max(0, target - created);
          const pct =
            target > 0 ? Math.min(100, Math.round((created / target) * 100)) : 0;

          // Team member breakdown for this client
          const teamContribution = team
            .filter((m) => m.active)
            .map((m) => {
              const mItems = cEntries.filter((e) => e.memberId === m.id);
              const mCreated = mItems
                .filter((e) => e.kind === "created")
                .reduce((s, e) => s + e.count, 0);
              const mPosted = mItems
                .filter((e) => e.kind === "posted")
                .reduce((s, e) => s + e.count, 0);
              return { member: m, mCreated, mPosted };
            })
            .filter((x) => x.mCreated > 0 || x.mPosted > 0);

          // Category breakdown for this client
          const catBreakdown = categories
            .map((cat) => {
              const catCreated = cEntries
                .filter((e) => e.category === cat.id && e.kind === "created")
                .reduce((s, e) => s + e.count, 0);
              const catPosted = cEntries
                .filter((e) => e.category === cat.id && e.kind === "posted")
                .reduce((s, e) => s + e.count, 0);
              return { cat, catCreated, catPosted };
            })
            .filter((x) => x.catCreated > 0 || x.catPosted > 0);

          if (isEditing && editClientForm) {
            return (
              <div key={client.id} className="edit-box">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <strong>Edit Client: {client.name}</strong>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setEditingClientId(null);
                      setEditClientForm(null);
                    }}
                  >
                    <X size={14} /> Cancel
                  </button>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Client Name</label>
                    <input
                      type="text"
                      className="input"
                      value={editClientForm.name}
                      onChange={(e) =>
                        setEditClientForm({
                          ...editClientForm,
                          name: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Monthly Goal</label>
                    <input
                      type="number"
                      min={1}
                      className="input mono"
                      value={editClientForm.monthlyTarget}
                      onChange={(e) =>
                        setEditClientForm({
                          ...editClientForm,
                          monthlyTarget: Math.max(
                            1,
                            Number(e.target.value) || 1
                          ),
                        })
                      }
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => saveEdit(client.id)}
                >
                  <Check size={14} /> Save Client
                </button>
              </div>
            );
          }

          return (
            <div key={client.id} className="member-task-card">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    className="squircle-icon"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: client.color,
                    }}
                  >
                    <Briefcase size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "0.98rem" }}>
                      {client.name}
                    </div>
                    <div className="form-hint mono">
                      D: {client.dailyTarget ?? 0} · W: {client.weeklyTarget ?? 0}{" "}
                      · M: {client.monthlyTarget}
                    </div>
                  </div>
                </div>

                {isAdmin && (
                  <div style={{ display: "flex", gap: 5 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setAuditClientId(client.id)}
                    >
                      <ClipboardCheck size={13} /> Verify & Log
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => startEdit(client)}
                      title="Edit client targets"
                    >
                      <Pencil size={13} />
                    </button>
                    {clients.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onDeleteClient(client.id)}
                        title="Delete client"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Client Target / Created / Posted / Remaining */}
              <div
                className="member-stats-strip"
                style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}
              >
                <div>
                  <div className="mono" style={{ fontWeight: 800, fontSize: "1.05rem" }}>
                    {target}
                  </div>
                  <div className="form-hint">Target</div>
                </div>
                <div>
                  <div
                    className="mono"
                    style={{
                      fontWeight: 800,
                      fontSize: "1.05rem",
                      color: "var(--accent)",
                    }}
                  >
                    {created}
                  </div>
                  <div className="form-hint">Created</div>
                </div>
                <div>
                  <div
                    className="mono"
                    style={{
                      fontWeight: 800,
                      fontSize: "1.05rem",
                      color: "var(--posting)",
                    }}
                  >
                    {posted}
                  </div>
                  <div className="form-hint">Posted</div>
                </div>
                <div>
                  <div
                    className="mono"
                    style={{
                      fontWeight: 800,
                      fontSize: "1.05rem",
                      color: remaining === 0 ? "var(--posting)" : "var(--pink)",
                    }}
                  >
                    {remaining}
                  </div>
                  <div className="form-hint">Left</div>
                </div>
              </div>

              {/* Progress */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    marginBottom: 5,
                  }}
                >
                  <span
                    style={{
                      color:
                        remaining === 0
                          ? "var(--posting)"
                          : "var(--text-secondary)",
                    }}
                  >
                    {remaining === 0 ? (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <CheckCircle2 size={13} /> Target Met
                      </span>
                    ) : (
                      `${remaining} remaining (${scopeLabel})`
                    )}
                  </span>
                  <span className="mono">{pct}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${pct}%`,
                      background:
                        remaining === 0 ? "var(--posting)" : client.color,
                    }}
                  />
                </div>
              </div>

              {/* Category Breakdown */}
              {catBreakdown.length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {catBreakdown.map(({ cat, catCreated, catPosted }) => (
                    <span
                      key={cat.id}
                      className="pill mono"
                      style={{ background: cat.bg, color: cat.color }}
                    >
                      {cat.label}: {catCreated}C / {catPosted}P
                    </span>
                  ))}
                </div>
              )}

              {/* Team Contribution for this Client */}
              <div
                style={{
                  borderTop: "1px dashed var(--border-strong)",
                  paddingTop: 10,
                }}
              >
                <div
                  style={{
                    fontSize: "0.74rem",
                    fontWeight: 800,
                    color: "var(--text-muted)",
                    marginBottom: 6,
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <Users size={13} /> Team Work on {client.name}
                </div>
                {teamContribution.length === 0 ? (
                  <div className="form-hint">
                    No team entries logged for {client.name} in this period.
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {teamContribution.map(({ member, mCreated, mPosted }) => {
                      const rMeta = ROLE_META[member.role];
                      return (
                        <span
                          key={member.id}
                          className="pill"
                          style={{
                            background: "rgba(255,255,255,0.75)",
                            border: "1px solid var(--border-strong)",
                            color: "var(--text)",
                          }}
                        >
                          <strong style={{ color: rMeta.color }}>
                            {member.name.split(" ")[0]}
                          </strong>
                          <span className="mono">
                            {mCreated > 0 ? `${mCreated} Created` : ""}
                            {mCreated > 0 && mPosted > 0 ? " · " : ""}
                            {mPosted > 0 ? `${mPosted} Posted` : ""}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ADMIN CLIENT VERIFY & LOG MODAL */}
      {isAdmin && auditClient && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAuditClientId(null);
          }}
        >
          <div className="modal-card stack-md">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 10,
              }}
            >
              <div>
                <h2 style={{ fontSize: "1.18rem", fontWeight: 800 }}>
                  {auditClient.name} — Admin Audit & Entry
                </h2>
                <p className="form-hint">
                  Verify team work for {auditClient.name} or add a verified
                  entry on behalf of any team member (
                  {formatReadableDate(selectedDate)}).
                </p>
              </div>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setAuditClientId(null)}
              >
                <X size={18} />
              </button>
            </div>

            {/* Admin Quick Log Form for this Client */}
            <div className="edit-box">
              <div style={{ fontWeight: 800, fontSize: "0.88rem" }}>
                Log Verified Entry for {auditClient.name}
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Team Member</label>
                  <select
                    className="select"
                    value={logMemberId}
                    onChange={(e) => handleMemberSelectChange(e.target.value)}
                  >
                    {activeMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({ROLE_META[m.role].shortLabel})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="select"
                    value={logCategory}
                    onChange={(e) => setLogCategory(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <div className="segmented">
                  <button
                    type="button"
                    className={`segmented-btn ${
                      logKind === "created" ? "active" : ""
                    }`}
                    onClick={() => setLogKind("created")}
                  >
                    Created
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${
                      logKind === "posted" ? "active" : ""
                    }`}
                    onClick={() => setLogKind("posted")}
                  >
                    Posted
                  </button>
                </div>

                {logKind === "posted" && (
                  <select
                    className="select"
                    style={{ width: "auto" }}
                    value={logPlatform}
                    onChange={(e) => setLogPlatform(e.target.value as Platform)}
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <input
                type="text"
                className="input"
                placeholder="Optional work title / remark..."
                value={logTitle}
                onChange={(e) => setLogTitle(e.target.value)}
              />

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <div className="stepper">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setLogCount((c) => Math.max(1, c - 1))}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    className="stepper-input"
                    value={logCount}
                    onChange={(e) =>
                      setLogCount(Math.max(1, Number(e.target.value) || 1))
                    }
                  />
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setLogCount((c) => c + 1)}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className={
                    logKind === "posted" ? "btn btn-posting" : "btn btn-primary"
                  }
                  style={{ flex: 1, minHeight: 42 }}
                  onClick={() => handleAdminLogForClient(logCount)}
                >
                  {logKind === "posted" ? (
                    <>
                      <Send size={15} /> Add +{logCount} Posted
                    </>
                  ) : (
                    <>
                      <PlusCircle size={15} /> Add +{logCount} Created
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Audit / Approve Client's Entries */}
            <div className="stack-md">
              <div style={{ fontWeight: 800, fontSize: "0.9rem" }}>
                Team Entries for {auditClient.name} ({scopeLabel})
              </div>
              {scopedEntries
                .filter((e) => e.clientId === auditClient.id)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .slice(0, 8)
                .map((entry) => {
                  const cMeta = getCategoryMeta(categories, entry.category);
                  const isPost = entry.kind === "posted";
                  const status = entry.approvalStatus ?? "pending";
                  return (
                    <div key={entry.id} className="feed-item">
                      <div className="feed-left">
                        <div
                          className="feed-count-box"
                          style={{
                            minWidth: 38,
                            height: 38,
                            background: isPost
                              ? "var(--posting-bg)"
                              : cMeta.bg,
                            color: isPost ? "var(--posting)" : cMeta.color,
                          }}
                        >
                          +{entry.count}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "0.86rem" }}>
                            {entry.title}
                          </div>
                          <div className="feed-meta">
                            <span>{entry.memberName}</span>
                            <span>· {cMeta.label}</span>
                            <span>· {formatReadableDate(entry.date)}</span>
                          </div>
                          {!isPost && (
                            <div
                              style={{
                                display: "flex",
                                gap: 6,
                                marginTop: 6,
                              }}
                            >
                              {status !== "approved" && (
                                <button
                                  type="button"
                                  className="btn btn-posting btn-sm"
                                  style={{
                                    padding: "2px 8px",
                                    fontSize: "0.72rem",
                                  }}
                                  onClick={() =>
                                    onUpdateApproval(entry.id, "approved")
                                  }
                                >
                                  <Check size={12} /> Approve
                                </button>
                              )}
                              {status !== "revision" && (
                                <button
                                  type="button"
                                  className="btn btn-danger-soft btn-sm"
                                  style={{
                                    padding: "2px 8px",
                                    fontSize: "0.72rem",
                                  }}
                                  onClick={() =>
                                    onUpdateApproval(entry.id, "revision")
                                  }
                                >
                                  <RotateCcw size={12} /> Revision
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onDeleteEntry(entry.id)}
                        title="Delete entry"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
