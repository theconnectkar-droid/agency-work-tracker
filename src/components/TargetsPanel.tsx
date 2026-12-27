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
} from "lucide-react";
import {
  CATEGORY_COLOR_PRESETS,
  MelaSettings,
  WorkCategoryConfig,
} from "@/types/tracker";

interface TargetsPanelProps {
  settings: MelaSettings;
  onSaveSettings: (next: MelaSettings) => void;
}

const WORKING_DAYS_PER_WEEK = 6;
const WORKING_DAYS_PER_MONTH = 25;

export default function TargetsPanel({
  settings,
  onSaveSettings,
}: TargetsPanelProps) {
  const [form, setForm] = useState<MelaSettings>(settings);
  const [inputMode, setInputMode] = useState<"daily" | "monthly">("daily");
  const [newCatName, setNewCatName] = useState("");
  const [newCatDaily, setNewCatDaily] = useState<number>(5);
  const [newCatPresetIdx, setNewCatPresetIdx] = useState<number>(3);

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

  const handleAddCategory = () => {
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
      subtitle: "Custom Category",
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
  };

  const totalDaily = form.categories.reduce((s, c) => s + c.daily, 0);
  const totalWeekly = form.categories.reduce((s, c) => s + c.weekly, 0);
  const totalMonthly = form.categories.reduce((s, c) => s + c.monthly, 0);

  return (
    <div className="stack-lg">
      <div className="section-header">
        <div>
          <h1 className="section-title">Simple Target Setup</h1>
          <p className="section-sub">
            Just enter one number per category — Daily, Weekly, and Monthly
            goals auto-calculate for you.
          </p>
        </div>

        <div className="segmented" role="tablist" aria-label="Target input mode">
          <button
            type="button"
            className={`segmented-btn ${inputMode === "daily" ? "active" : ""}`}
            onClick={() => setInputMode("daily")}
          >
            Set by Daily
          </button>
          <button
            type="button"
            className={`segmented-btn ${
              inputMode === "monthly" ? "active" : ""
            }`}
            onClick={() => setInputMode("monthly")}
          >
            Set by Monthly
          </button>
        </div>
      </div>

      {/* Live Total Summary Bar */}
      <div className="grid-3">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Total Daily Goal</span>
            <Sparkles size={14} color="var(--accent)" />
          </div>
          <div className="kpi-value" style={{ color: "var(--accent)" }}>
            {totalDaily}
          </div>
          <div className="kpi-hint">Per day across all categories</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Total Weekly Goal</span>
          </div>
          <div className="kpi-value">{totalWeekly}</div>
          <div className="kpi-hint">Auto-calculated (6 working days)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Total Monthly Goal</span>
          </div>
          <div className="kpi-value" style={{ color: "var(--pink)" }}>
            {totalMonthly}
          </div>
          <div className="kpi-hint">Auto-calculated (25 working days)</div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="stack-lg">
        {/* Simple 1-Input Category Cards */}
        <div className="grid-3">
          {form.categories.map((cat) => {
            const isCore =
              cat.id === "video" ||
              cat.id === "graphic" ||
              cat.id === "reel" ||
              cat.id === "ads";
            const currentVal =
              inputMode === "daily" ? cat.daily : cat.monthly;

            return (
              <div key={cat.id} className="card stack-md">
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
                        background: cat.bg,
                        color: cat.color,
                        border: `1px solid ${cat.border}`,
                      }}
                    >
                      {cat.id === "video" ? (
                        <Video size={20} />
                      ) : cat.id === "graphic" ? (
                        <ImageIcon size={20} />
                      ) : cat.id === "reel" ? (
                        <Clapperboard size={20} />
                      ) : cat.id === "ads" ? (
                        <Megaphone size={20} />
                      ) : (
                        <Layers size={20} />
                      )}
                    </div>
                    <div>
                      <div className="cat-name">{cat.label}</div>
                      <div className="cat-hindi">{cat.subtitle}</div>
                    </div>
                  </div>

                  {!isCore && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleRemoveCategory(cat.id)}
                      title="Remove custom category"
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
                    {inputMode === "daily"
                      ? `Daily ${cat.label} Target`
                      : `Monthly ${cat.label} Target`}
                  </label>
                  <input
                    id={`target-${cat.id}-main`}
                    type="number"
                    min={0}
                    className="input mono"
                    style={{ fontSize: "1.2rem", fontWeight: 800 }}
                    value={currentVal}
                    onChange={(e) =>
                      updateCategoryTarget(cat.id, e.target.value)
                    }
                  />
                </div>

                {/* Auto-calculated Breakdown */}
                <div className="member-stats-strip">
                  <div>
                    <div className="mono" style={{ fontWeight: 800 }}>
                      {cat.daily}
                    </div>
                    <div className="form-hint">Daily</div>
                  </div>
                  <div>
                    <div className="mono" style={{ fontWeight: 800 }}>
                      {cat.weekly}
                    </div>
                    <div className="form-hint">Weekly</div>
                  </div>
                  <div>
                    <div
                      className="mono"
                      style={{ fontWeight: 800, color: cat.color }}
                    >
                      {cat.monthly}
                    </div>
                    <div className="form-hint">Monthly</div>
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
              id="save-targets-btn"
              type="submit"
              className="btn btn-primary"
              style={{ minHeight: 44 }}
            >
              <Save size={16} />
              Save All Targets
            </button>
          </div>
        </div>
      </form>

      {/* Add Custom Category */}
      <div className="card">
        <h2 style={{ fontSize: "1rem", fontWeight: 800, marginBottom: 12 }}>
          Add Custom Category (Carousel, Story, Ad Creative, Script...)
        </h2>
        <div className="grid-3" style={{ alignItems: "end" }}>
          <div className="form-group">
            <label htmlFor="new-cat-name" className="form-label">
              Category Name
            </label>
            <input
              id="new-cat-name"
              type="text"
              className="input"
              placeholder="e.g. Carousel"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="new-cat-daily" className="form-label">
              Daily Target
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

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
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
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleAddCategory}
            >
              <Plus size={14} /> Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
