"use client";

import React, { useState } from "react";
import {
  Save,
  Video,
  Image as ImageIcon,
  Clapperboard,
  Megaphone,
  Layers,
  Plus,
  Trash2,
  Clock,
  Sparkles,
  Users,
  Briefcase,
  Target,
  CheckCircle2,
} from "lucide-react";
import {
  AssignedTarget,
  CATEGORY_COLOR_PRESETS,
  ClientItem,
  MelaSettings,
  ROLE_META,
  TargetPeriod,
  TeamMember,
  WorkCategoryConfig,
  WorkEntry,
  getCategoryMeta,
} from "@/types/tracker";
import { getMonthInfo, getWeekRange } from "@/lib/storage";

interface TargetsPanelProps {
  settings: MelaSettings;
  team: TeamMember[];
  clients: ClientItem[];
  entries: WorkEntry[];
  assignedTargets: AssignedTarget[];
  selectedDate: string;
  onSaveSettings: (next: MelaSettings) => void;
  onAddAssignedTarget: (target: Omit<AssignedTarget, "id" | "createdAt">) => void;
  onDeleteAssignedTarget: (id: string) => void;
  onUpdateMemberTarget: (memberId: string, dailyTarget: number) => void;
  onUpdateClientTarget: (clientId: string, monthlyTarget: number) => void;
  onAddClient: (client: Omit<ClientItem, "id">) => void;
}

const WORKING_DAYS_PER_WEEK = 6;
const WORKING_DAYS_PER_MONTH = 25;

export default function TargetsPanel({
  settings,
  team,
  clients,
  entries,
  assignedTargets,
  selectedDate,
  onSaveSettings,
  onAddAssignedTarget,
  onDeleteAssignedTarget,
  onUpdateMemberTarget,
  onUpdateClientTarget,
  onAddClient,
}: TargetsPanelProps) {
  const [form, setForm] = useState<MelaSettings>(settings);
  const [inputMode, setInputMode] = useState<"daily" | "monthly">("daily");

  const activeTeamMembers = team.filter((m) => m.active && m.role !== "admin");

  // Assign Target (Client + Team Member + Category + Period + Count)
  const [assignClientId, setAssignClientId] = useState<string>(
    clients[0]?.id ?? ""
  );
  const [assignMemberId, setAssignMemberId] = useState<string>(
    activeTeamMembers[0]?.id ?? ""
  );
  const [assignCategory, setAssignCategory] = useState<string>(
    activeTeamMembers[0]?.role === "video" ||
      activeTeamMembers[0]?.role === "graphic" ||
      activeTeamMembers[0]?.role === "reel" ||
      activeTeamMembers[0]?.role === "ads"
      ? activeTeamMembers[0].role
      : settings.categories[0]?.id ?? "video"
  );
  const [assignKind, setAssignKind] = useState<"created" | "posted">(
    activeTeamMembers[0]?.role === "posting" ? "posted" : "created"
  );
  const [assignPeriod, setAssignPeriod] = useState<TargetPeriod>("daily");
  const [assignCount, setAssignCount] = useState<number>(5);
  const [assignNotes, setAssignNotes] = useState("");

  // Add new Category Target form
  const [newCatName, setNewCatName] = useState("");
  const [newCatDaily, setNewCatDaily] = useState<number>(5);
  const [newCatPresetIdx, setNewCatPresetIdx] = useState<number>(4);

  // Add new Client Target form
  const [newClientName, setNewClientName] = useState("");
  const [newClientMonthly, setNewClientMonthly] = useState<number>(100);
  const [newClientColorIdx, setNewClientColorIdx] = useState<number>(1);

  React.useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleAssignMemberChange = (memberId: string) => {
    setAssignMemberId(memberId);
    const mem = team.find((m) => m.id === memberId);
    if (!mem) return;
    if (mem.role === "posting") {
      setAssignKind("posted");
    } else {
      setAssignKind("created");
      if (
        mem.role === "video" ||
        mem.role === "graphic" ||
        mem.role === "reel" ||
        mem.role === "ads"
      ) {
        setAssignCategory(mem.role);
      }
    }
  };

  const handleCreateAssignedTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === assignClientId);
    const member = team.find((m) => m.id === assignMemberId);
    if (!client || !member) return;

    onAddAssignedTarget({
      clientId: client.id,
      clientName: client.name,
      memberId: member.id,
      memberName: member.name,
      memberRole: member.role,
      category: assignCategory,
      kind: assignKind,
      period: assignPeriod,
      targetCount: Math.max(1, Math.floor(Number(assignCount) || 1)),
      notes: assignNotes.trim() || undefined,
    });
    setAssignNotes("");
  };

  const weekInfo = getWeekRange(selectedDate);
  const monthInfo = getMonthInfo(selectedDate);

  const getAssignedProgress = (tgt: AssignedTarget) => {
    const done = entries
      .filter((e) => {
        if (e.memberId !== tgt.memberId) return false;
        if (e.clientId !== tgt.clientId) return false;
        if (e.category !== tgt.category) return false;
        if (e.kind !== tgt.kind) return false;
        if (tgt.period === "daily") return e.date === selectedDate;
        if (tgt.period === "weekly")
          return e.date >= weekInfo.start && e.date <= weekInfo.end;
        return e.date.startsWith(monthInfo.prefix);
      })
      .reduce((s, e) => s + e.count, 0);
    const remaining = Math.max(0, tgt.targetCount - done);
    const pct =
      tgt.targetCount > 0
        ? Math.min(100, Math.round((done / tgt.targetCount) * 100))
        : 0;
    return { done, remaining, pct };
  };

  const updateCategoryTarget = (catId: string, rawVal: string) => {
    const val = Math.max(0, Math.floor(Number(rawVal) || 0));
    setForm((prev) => {
      const nextCats = prev.categories.map((c) => {
        if (c.id !== catId) return c;
        const daily =
          inputMode === "daily"
            ? val
            : Math.max(0, Math.round(val / WORKING_DAYS_PER_MONTH));
        const weekly =
          inputMode === "daily"
            ? val * WORKING_DAYS_PER_WEEK
            : Math.max(0, Math.round(val / 4));
        const monthly =
          inputMode === "daily" ? val * WORKING_DAYS_PER_MONTH : val;
        return {
          ...c,
          daily,
          weekly,
          monthly,
          total: monthly * 3,
        };
      });

      const nextTargets = { ...prev.targets };
      for (const c of nextCats) {
        nextTargets[c.id] = {
          daily: c.daily,
          weekly: c.weekly,
          monthly: c.monthly,
          total: c.total,
        };
      }
      return { ...prev, categories: nextCats, targets: nextTargets };
    });
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newCatName.trim();
    if (!label) return;
    const baseId = label.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    if (!baseId || form.categories.some((c) => c.id === baseId)) return;

    const preset =
      CATEGORY_COLOR_PRESETS[newCatPresetIdx] || CATEGORY_COLOR_PRESETS[0];
    const daily = Math.max(1, Math.floor(Number(newCatDaily) || 5));

    const newCat: WorkCategoryConfig = {
      id: baseId,
      label,
      subtitle: "Custom Target",
      color: preset.color,
      bg: preset.bg,
      border: preset.border,
      daily,
      weekly: daily * WORKING_DAYS_PER_WEEK,
      monthly: daily * WORKING_DAYS_PER_MONTH,
      total: daily * WORKING_DAYS_PER_MONTH * 3,
    };

    const nextForm: MelaSettings = {
      ...form,
      categories: [...form.categories, newCat],
      targets: {
        ...form.targets,
        [newCat.id]: {
          daily: newCat.daily,
          weekly: newCat.weekly,
          monthly: newCat.monthly,
          total: newCat.total,
        },
      },
    };

    setForm(nextForm);
    onSaveSettings(nextForm);
    setNewCatName("");
    setNewCatDaily(5);
  };

  const handleRemoveCategory = (catId: string) => {
    if (form.categories.length <= 1) return;
    const nextCats = form.categories.filter((c) => c.id !== catId);
    const nextTargets = { ...form.targets };
    delete nextTargets[catId];
    const nextForm: MelaSettings = {
      ...form,
      categories: nextCats,
      targets: nextTargets,
    };
    setForm(nextForm);
    onSaveSettings(nextForm);
  };

  const handleAddClientTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newClientName.trim();
    if (!label) return;
    const m = Math.max(1, Math.floor(Number(newClientMonthly) || 100));
    const preset =
      CATEGORY_COLOR_PRESETS[newClientColorIdx] || CATEGORY_COLOR_PRESETS[0];
    onAddClient({
      name: label,
      dailyTarget: Math.max(1, Math.round(m / WORKING_DAYS_PER_MONTH)),
      weeklyTarget: Math.max(1, Math.round(m / 4)),
      monthlyTarget: m,
      color: preset.color,
      active: true,
    });
    setNewClientName("");
    setNewClientMonthly(100);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
  };

  const totalDaily = form.categories.reduce((s, c) => s + c.daily, 0);
  const totalWeekly = form.categories.reduce((s, c) => s + c.weekly, 0);
  const totalMonthly = form.categories.reduce((s, c) => s + c.monthly, 0);

  return (
    <div className="stack-lg">
      {/* Header */}
      <div className="section-header">
        <div>
          <h1 className="section-title">Targets — Assign to Client & Team</h1>
          <p className="section-sub">
            Assign exact targets for any Client + Team Member + Category, and
            manage overall Daily, Weekly, and Monthly goals.
          </p>
        </div>
      </div>

      {/* SECTION 1 (TOP): ASSIGN TARGET TO CLIENT + TEAM MEMBER */}
      <div className="card stack-md">
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div
            className="squircle-icon"
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: "linear-gradient(135deg, #6c2bd9 0%, #ff4d82 100%)",
            }}
          >
            <Target size={19} />
          </div>
          <div>
            <h2 style={{ fontSize: "1.08rem", fontWeight: 800 }}>
              1. Assign Target (Choose Client + Team Member + Category)
            </h2>
            <p className="form-hint">
              Specify exactly which Client and which Team Member owns this
              target. It automatically appears on their Dashboard too.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateAssignedTarget} className="stack-md">
          <div className="grid-4">
            <div className="form-group">
              <label htmlFor="assign-client" className="form-label">
                For Which Client?
              </label>
              <select
                id="assign-client"
                className="select"
                value={assignClientId}
                onChange={(e) => setAssignClientId(e.target.value)}
                required
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="assign-member" className="form-label">
                For Which Team Member?
              </label>
              <select
                id="assign-member"
                className="select"
                value={assignMemberId}
                onChange={(e) => handleAssignMemberChange(e.target.value)}
                required
              >
                {activeTeamMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({ROLE_META[m.role].shortLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="assign-category" className="form-label">
                Work Category
              </label>
              <select
                id="assign-category"
                className="select"
                value={assignCategory}
                onChange={(e) => setAssignCategory(e.target.value)}
              >
                {form.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="assign-period" className="form-label">
                Period
              </label>
              <select
                id="assign-period"
                className="select"
                value={assignPeriod}
                onChange={(e) =>
                  setAssignPeriod(e.target.value as TargetPeriod)
                }
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="grid-4" style={{ alignItems: "end" }}>
            <div className="form-group">
              <label htmlFor="assign-kind" className="form-label">
                Action Type
              </label>
              <select
                id="assign-kind"
                className="select"
                value={assignKind}
                onChange={(e) =>
                  setAssignKind(e.target.value as "created" | "posted")
                }
              >
                <option value="created">Create (Production)</option>
                <option value="posted">Post (Publishing)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="assign-count" className="form-label">
                Target Count
              </label>
              <input
                id="assign-count"
                type="number"
                min={1}
                className="input mono"
                style={{ fontWeight: 800 }}
                value={assignCount}
                onChange={(e) =>
                  setAssignCount(Math.max(1, Number(e.target.value) || 1))
                }
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="assign-notes" className="form-label">
                Note (Optional)
              </label>
              <input
                id="assign-notes"
                type="text"
                className="input"
                placeholder="e.g. Festive campaign reels"
                value={assignNotes}
                onChange={(e) => setAssignNotes(e.target.value)}
              />
            </div>

            <button
              id="assign-target-submit-btn"
              type="submit"
              className="btn btn-primary"
              style={{ minHeight: 42 }}
            >
              <Plus size={16} /> Assign Target
            </button>
          </div>
        </form>

        {/* Active Assigned Targets List */}
        <div style={{ paddingTop: 6 }}>
          <div
            style={{
              fontWeight: 800,
              fontSize: "0.9rem",
              marginBottom: 10,
              color: "var(--text-secondary)",
            }}
          >
            Active Assigned Targets ({assignedTargets.length})
          </div>

          {assignedTargets.length === 0 ? (
            <div className="empty-state">
              No assigned client-team targets yet. Use the form above to assign
              one.
            </div>
          ) : (
            <div className="grid-2">
              {assignedTargets.map((tgt) => {
                const cMeta = getCategoryMeta(form.categories, tgt.category);
                const { done, remaining, pct } = getAssignedProgress(tgt);
                const isDone = remaining === 0;
                return (
                  <div key={tgt.id} className="member-task-card">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 8,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 800, fontSize: "0.94rem" }}>
                          {tgt.clientName} → {tgt.memberName}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            gap: 6,
                            marginTop: 5,
                            flexWrap: "wrap",
                          }}
                        >
                          <span
                            className="pill"
                            style={{ background: cMeta.bg, color: cMeta.color }}
                          >
                            {cMeta.label} ·{" "}
                            {tgt.kind === "posted" ? "Post" : "Create"}
                          </span>
                          <span
                            className="pill"
                            style={{
                              background: "rgba(255,255,255,0.75)",
                              border: "1px solid var(--border-strong)",
                              color: "var(--text-secondary)",
                            }}
                          >
                            {tgt.period.toUpperCase()}
                          </span>
                          <span
                            className="pill mono"
                            style={{
                              background: isDone
                                ? "var(--posting-bg)"
                                : "var(--pink-soft)",
                              color: isDone ? "var(--posting)" : "var(--pink)",
                            }}
                          >
                            {isDone ? (
                              <>
                                <CheckCircle2 size={11} /> Done ({done}/
                                {tgt.targetCount})
                              </>
                            ) : (
                              `${done}/${tgt.targetCount} · ${remaining} Left`
                            )}
                          </span>
                        </div>
                        {tgt.notes && (
                          <div className="form-hint" style={{ marginTop: 4 }}>
                            {tgt.notes}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onDeleteAssignedTarget(tgt.id)}
                        title="Remove assigned target"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          background: isDone ? "var(--posting)" : cMeta.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Live Total Agency Summary */}
      <div className="grid-3">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Agency Daily Goal</span>
            <Sparkles size={14} color="var(--accent)" />
          </div>
          <div className="kpi-value" style={{ color: "var(--accent)" }}>
            {totalDaily}
          </div>
          <div className="kpi-hint">Across {form.categories.length} categories</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Agency Weekly Goal</span>
          </div>
          <div className="kpi-value">{totalWeekly}</div>
          <div className="kpi-hint">Auto-calculated (6 working days)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Agency Monthly Goal</span>
          </div>
          <div className="kpi-value" style={{ color: "var(--pink)" }}>
            {totalMonthly}
          </div>
          <div className="kpi-hint">Auto-calculated (25 working days)</div>
        </div>
      </div>

      {/* SECTION 2: CATEGORY TARGETS */}
      <form onSubmit={handleSubmit} className="stack-md">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <h2 style={{ fontSize: "1.08rem", fontWeight: 800 }}>
            2. Overall Category Targets (Video, Graphic, Reel, Ads & Custom)
          </h2>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <div className="segmented">
              <button
                type="button"
                className={`segmented-btn ${
                  inputMode === "daily" ? "active" : ""
                }`}
                onClick={() => setInputMode("daily")}
              >
                Daily
              </button>
              <button
                type="button"
                className={`segmented-btn ${
                  inputMode === "monthly" ? "active" : ""
                }`}
                onClick={() => setInputMode("monthly")}
              >
                Monthly
              </button>
            </div>
            <button
              id="save-targets-btn"
              type="submit"
              className="btn btn-primary btn-sm"
            >
              <Save size={14} /> Save
            </button>
          </div>
        </div>

        <div className="grid-4">
          {form.categories.map((cat) => {
            const isCore =
              cat.id === "video" ||
              cat.id === "graphic" ||
              cat.id === "reel" ||
              cat.id === "ads";
            const currentVal =
              inputMode === "daily" ? cat.daily : cat.monthly;

            return (
              <div key={cat.id} className="card stack-md" style={{ padding: 16 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <div className="cat-title-wrap">
                    <div
                      className="cat-icon-box"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 11,
                        background: cat.bg,
                        color: cat.color,
                        border: `1px solid ${cat.border}`,
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      {cat.id === "video" ? (
                        <Video size={18} />
                      ) : cat.id === "graphic" ? (
                        <ImageIcon size={18} />
                      ) : cat.id === "reel" ? (
                        <Clapperboard size={18} />
                      ) : cat.id === "ads" ? (
                        <Megaphone size={18} />
                      ) : (
                        <Layers size={18} />
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
                        {cat.label}
                      </div>
                      <div className="form-hint" style={{ fontSize: "0.7rem" }}>
                        {cat.subtitle}
                      </div>
                    </div>
                  </div>

                  {!isCore && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleRemoveCategory(cat.id)}
                      title="Remove target category"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                <div className="form-group">
                  <label
                    htmlFor={`target-${cat.id}-main`}
                    className="form-label"
                  >
                    {inputMode === "daily" ? "Daily Goal" : "Monthly Goal"}
                  </label>
                  <input
                    id={`target-${cat.id}-main`}
                    type="number"
                    min={0}
                    className="input mono"
                    style={{ fontSize: "1.15rem", fontWeight: 800 }}
                    value={currentVal}
                    onChange={(e) =>
                      updateCategoryTarget(cat.id, e.target.value)
                    }
                  />
                </div>

                <div className="member-stats-strip">
                  <div>
                    <div
                      className="mono"
                      style={{ fontWeight: 800, fontSize: "0.85rem" }}
                    >
                      {cat.daily}
                    </div>
                    <div className="form-hint" style={{ fontSize: "0.68rem" }}>
                      Day
                    </div>
                  </div>
                  <div>
                    <div
                      className="mono"
                      style={{ fontWeight: 800, fontSize: "0.85rem" }}
                    >
                      {cat.weekly}
                    </div>
                    <div className="form-hint" style={{ fontSize: "0.68rem" }}>
                      Week
                    </div>
                  </div>
                  <div>
                    <div
                      className="mono"
                      style={{
                        fontWeight: 800,
                        fontSize: "0.85rem",
                        color: cat.color,
                      }}
                    >
                      {cat.monthly}
                    </div>
                    <div className="form-hint" style={{ fontSize: "0.68rem" }}>
                      Month
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Agency Name & Daily Deadline */}
        <div className="card">
          <div className="grid-3" style={{ alignItems: "end" }}>
            <div className="form-group">
              <label htmlFor="agency-name" className="form-label">
                Agency Name
              </label>
              <input
                id="agency-name"
                type="text"
                className="input"
                value={form.melaName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, melaName: e.target.value }))
                }
                required
              />
            </div>

            <div className="form-group">
              <label
                htmlFor="agency-deadline"
                className="form-label"
                style={{ display: "flex", alignItems: "center", gap: 5 }}
              >
                <Clock size={14} color="var(--accent)" /> Daily Deadline Time
              </label>
              <input
                id="agency-deadline"
                type="time"
                className="input mono"
                value={form.dailyDeadline || "20:00"}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    dailyDeadline: e.target.value,
                  }))
                }
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ minHeight: 42 }}
            >
              <Save size={15} /> Save Settings
            </button>
          </div>
        </div>
      </form>

      {/* ADD NEW CATEGORY */}
      <div className="card">
        <h3 style={{ fontSize: "0.96rem", fontWeight: 800, marginBottom: 10 }}>
          + Add Custom Work Category (Carousel, Story, YouTube, Script...)
        </h3>
        <form
          onSubmit={handleAddCategory}
          className="grid-3"
          style={{ alignItems: "end" }}
        >
          <div className="form-group">
            <label htmlFor="new-cat-name" className="form-label">
              Category Name
            </label>
            <input
              id="new-cat-name"
              type="text"
              className="input"
              placeholder="e.g. Carousel / Story / Script"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="new-cat-daily" className="form-label">
              Daily Goal (Auto: {newCatDaily * 6}/wk · {newCatDaily * 25}/mo)
            </label>
            <input
              id="new-cat-daily"
              type="number"
              min={1}
              className="input mono"
              value={newCatDaily}
              onChange={(e) =>
                setNewCatDaily(Math.max(1, Number(e.target.value) || 1))
              }
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", gap: 5 }}>
              {CATEGORY_COLOR_PRESETS.map((p, idx) => (
                <button
                  key={p.color}
                  type="button"
                  onClick={() => setNewCatPresetIdx(idx)}
                  title={p.name}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    background: p.color,
                    border:
                      newCatPresetIdx === idx
                        ? "3px solid #161126"
                        : "2px solid #fff",
                    cursor: "pointer",
                  }}
                />
              ))}
            </div>
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={14} /> Add Category
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 3: TEAM MEMBER DAILY TARGETS */}
      <div className="card stack-md">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Users size={18} color="var(--accent)" />
          <div>
            <h2 style={{ fontSize: "1.06rem", fontWeight: 800 }}>
              3. Team Member Overall Daily Targets
            </h2>
            <p className="form-hint">
              Set each team member&apos;s Daily Target — Weekly and Monthly goals
              update automatically.
            </p>
          </div>
        </div>

        <div className="grid-2">
          {activeTeamMembers.map((m) => {
            const rMeta = ROLE_META[m.role];
            const daily = m.dailyTarget ?? 0;
            return (
              <div key={m.id} className="squircle-row">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: "0.92rem" }}>
                    {m.name}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: 6,
                      marginTop: 4,
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      className="pill"
                      style={{ background: rMeta.bg, color: rMeta.color }}
                    >
                      {rMeta.shortLabel}
                    </span>
                    <span className="form-hint mono">
                      {daily * 6}/wk · {daily * 25}/mo
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span className="form-hint" style={{ fontWeight: 700 }}>
                    Daily:
                  </span>
                  <input
                    type="number"
                    min={0}
                    className="input mono"
                    style={{ width: 82, padding: "7px 10px", fontWeight: 800 }}
                    value={daily}
                    onChange={(e) =>
                      onUpdateMemberTarget(
                        m.id,
                        Math.max(0, Math.floor(Number(e.target.value) || 0))
                      )
                    }
                    aria-label={`${m.name} daily target`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 4: CLIENT MONTHLY TARGETS */}
      <div className="card stack-md">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Briefcase size={18} color="var(--pink)" />
          <div>
            <h2 style={{ fontSize: "1.06rem", fontWeight: 800 }}>
              4. Client Overall Monthly Targets
            </h2>
            <p className="form-hint">
              Set each Client&apos;s Monthly Goal — Daily and Weekly targets
              auto-calculate instantly.
            </p>
          </div>
        </div>

        <div className="grid-2">
          {clients.map((c) => {
            const monthly = c.monthlyTarget;
            const daily = Math.max(
              1,
              Math.round(monthly / WORKING_DAYS_PER_MONTH)
            );
            const weekly = Math.max(1, Math.round(monthly / 4));
            return (
              <div key={c.id} className="squircle-row">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    minWidth: 0,
                  }}
                >
                  <div
                    className="squircle-icon"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      background: c.color,
                    }}
                  >
                    <Briefcase size={15} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: "0.92rem" }}>
                      {c.name}
                    </div>
                    <div className="form-hint mono">
                      ~{daily}/day · ~{weekly}/wk
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span className="form-hint" style={{ fontWeight: 700 }}>
                    Monthly:
                  </span>
                  <input
                    type="number"
                    min={1}
                    className="input mono"
                    style={{ width: 88, padding: "7px 10px", fontWeight: 800 }}
                    value={monthly}
                    onChange={(e) =>
                      onUpdateClientTarget(
                        c.id,
                        Math.max(1, Math.floor(Number(e.target.value) || 1))
                      )
                    }
                    aria-label={`${c.name} monthly target`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleAddClientTarget}
          className="grid-3"
          style={{
            alignItems: "end",
            paddingTop: 12,
            borderTop: "1px dashed var(--border-strong)",
          }}
        >
          <div className="form-group">
            <label htmlFor="target-new-client" className="form-label">
              + Add New Client
            </label>
            <input
              id="target-new-client"
              type="text"
              className="input"
              placeholder="e.g. New Brand Name"
              value={newClientName}
              onChange={(e) => setNewClientName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="target-new-client-mo" className="form-label">
              Monthly Goal (Auto: ~
              {Math.max(1, Math.round(newClientMonthly / 25))}/day)
            </label>
            <input
              id="target-new-client-mo"
              type="number"
              min={1}
              className="input mono"
              value={newClientMonthly}
              onChange={(e) =>
                setNewClientMonthly(Math.max(1, Number(e.target.value) || 1))
              }
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", gap: 5 }}>
              {CATEGORY_COLOR_PRESETS.map((p, idx) => (
                <button
                  key={p.color}
                  type="button"
                  onClick={() => setNewClientColorIdx(idx)}
                  title={p.name}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    background: p.color,
                    border:
                      newClientColorIdx === idx
                        ? "3px solid #161126"
                        : "2px solid #fff",
                    cursor: "pointer",
                  }}
                />
              ))}
            </div>
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={14} /> Add Client
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
