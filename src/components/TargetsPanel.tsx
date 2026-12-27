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
} from "lucide-react";
import {
  CATEGORY_COLOR_PRESETS,
  ClientItem,
  MelaSettings,
  ROLE_META,
  TeamMember,
  WorkCategoryConfig,
} from "@/types/tracker";

interface TargetsPanelProps {
  settings: MelaSettings;
  team: TeamMember[];
  clients: ClientItem[];
  onSaveSettings: (next: MelaSettings) => void;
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
  onSaveSettings,
  onUpdateMemberTarget,
  onUpdateClientTarget,
  onAddClient,
}: TargetsPanelProps) {
  const [form, setForm] = useState<MelaSettings>(settings);
  const [inputMode, setInputMode] = useState<"daily" | "monthly">("daily");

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
  const activeTeamMembers = team.filter((m) => m.active && m.role !== "admin");

  return (
    <div className="stack-lg">
      {/* Header */}
      <div className="section-header">
        <div>
          <h1 className="section-title">All Targets — Category, Team & Client</h1>
          <p className="section-sub">
            Manage Category Targets, Team Member Targets, and Client Targets in
            one place — and add new targets anytime.
          </p>
        </div>

        <div className="segmented" role="tablist" aria-label="Target input mode">
          <button
            type="button"
            className={`segmented-btn ${inputMode === "daily" ? "active" : ""}`}
            onClick={() => setInputMode("daily")}
          >
            Edit by Daily
          </button>
          <button
            type="button"
            className={`segmented-btn ${
              inputMode === "monthly" ? "active" : ""
            }`}
            onClick={() => setInputMode("monthly")}
          >
            Edit by Monthly
          </button>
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

      {/* SECTION 1: CATEGORY TARGETS (Video, Graphic, Reel, Ads + Add New Target) */}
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
          <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>
            1. Category Targets (Video, Graphic, Reel, Ads & Custom)
          </h2>
          <button id="save-targets-btn" type="submit" className="btn btn-primary btn-sm">
            <Save size={14} /> Save Category Targets
          </button>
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
                    <div className="mono" style={{ fontWeight: 800, fontSize: "0.85rem" }}>
                      {cat.daily}
                    </div>
                    <div className="form-hint" style={{ fontSize: "0.68rem" }}>
                      Day
                    </div>
                  </div>
                  <div>
                    <div className="mono" style={{ fontWeight: 800, fontSize: "0.85rem" }}>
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

        {/* Workspace Name & Daily Deadline */}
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

            <button type="submit" className="btn btn-primary" style={{ minHeight: 42 }}>
              <Save size={15} /> Save Settings
            </button>
          </div>
        </div>
      </form>

      {/* ADD NEW TARGET CATEGORY */}
      <div className="card">
        <h3 style={{ fontSize: "0.96rem", fontWeight: 800, marginBottom: 10 }}>
          + Add New Target Category (e.g. Carousel, Story, YouTube, Script)
        </h3>
        <form onSubmit={handleAddCategory} className="grid-3" style={{ alignItems: "end" }}>
          <div className="form-group">
            <label htmlFor="new-cat-name" className="form-label">
              Target Name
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

          <div style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "space-between" }}>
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
              <Plus size={14} /> Add Target
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 2: TEAM MEMBER TARGETS */}
      <div className="card stack-md">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Users size={18} color="var(--accent)" />
          <div>
            <h2 style={{ fontSize: "1.06rem", fontWeight: 800 }}>
              2. Team Member Targets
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
                  <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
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

      {/* SECTION 3: CLIENT TARGETS + ADD NEW CLIENT TARGET */}
      <div className="card stack-md">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Briefcase size={18} color="var(--pink)" />
          <div>
            <h2 style={{ fontSize: "1.06rem", fontWeight: 800 }}>
              3. Client Targets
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
            const daily = Math.max(1, Math.round(monthly / WORKING_DAYS_PER_MONTH));
            const weekly = Math.max(1, Math.round(monthly / 4));
            return (
              <div key={c.id} className="squircle-row">
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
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

        {/* Quick Add New Client Target right inside Targets */}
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
              + Add New Client Target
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
              Monthly Goal (Auto: ~{Math.max(1, Math.round(newClientMonthly / 25))}/day)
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

          <div style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "space-between" }}>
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
