"use client";

import React, { useState } from "react";
import {
  Save,
  Video,
  Image as ImageIcon,
  Clapperboard,
  Layers,
  Plus,
  Trash2,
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

export default function TargetsPanel({
  settings,
  onSaveSettings,
}: TargetsPanelProps) {
  const [form, setForm] = useState<MelaSettings>(settings);
  const [newCatName, setNewCatName] = useState("");
  const [newCatSub, setNewCatSub] = useState("");
  const [newCatDaily, setNewCatDaily] = useState<number>(5);
  const [newCatPresetIdx, setNewCatPresetIdx] = useState<number>(3);

  React.useEffect(() => {
    setForm(settings);
  }, [settings]);

  const updateCategoryField = (
    catId: string,
    field: "daily" | "weekly" | "monthly" | "total",
    val: string
  ) => {
    const num = Math.max(0, Math.floor(Number(val) || 0));
    setForm((prev) => {
      const nextCats = prev.categories.map((c) =>
        c.id === catId ? { ...c, [field]: num } : c
      );
      const nextTargets = { ...prev.targets };
      const updated = nextCats.find((c) => c.id === catId);
      if (updated) {
        nextTargets[catId] = {
          daily: updated.daily,
          weekly: updated.weekly,
          monthly: updated.monthly,
          total: updated.total,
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

    const preset = CATEGORY_COLOR_PRESETS[newCatPresetIdx] || CATEGORY_COLOR_PRESETS[0];
    const daily = Math.max(1, Math.floor(Number(newCatDaily) || 5));

    const newCat: WorkCategoryConfig = {
      id: baseId,
      label,
      subtitle: newCatSub.trim() || "Custom Work Category",
      color: preset.color,
      bg: preset.bg,
      border: preset.border,
      daily,
      weekly: daily * 6,
      monthly: daily * 25,
      total: daily * 60,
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
    setNewCatSub("");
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

  return (
    <div className="stack-lg">
      <div className="section-header">
        <div>
          <h1 className="section-title">Agency Targets & Custom Categories</h1>
          <p className="section-sub">
            Configure Daily, Weekly, Monthly targets, daily deadline, and add
            custom categories (Carousel, Story, Ad Creative, Script, etc.).
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="stack-lg">
        <div className="card">
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, marginBottom: 14 }}>
            Agency Workspace Details
          </h2>
          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="agency-name" className="form-label">
                Agency / Workspace Name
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
              <label htmlFor="agency-location" className="form-label">
                Office / Branch
              </label>
              <input
                id="agency-location"
                type="text"
                className="input"
                value={form.location}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, location: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="agency-deadline" className="form-label">
                Daily Target Deadline Time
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
              <span className="form-hint">
                Shows overdue error alerts if daily targets are missed after
                this time.
              </span>
            </div>
          </div>
        </div>

        {/* Category Target Cards */}
        <div className="grid-3">
          {form.categories.map((cat) => {
            const isCore =
              cat.id === "video" || cat.id === "graphic" || cat.id === "reel";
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

                <div className="grid-2">
                  <div className="form-group">
                    <label
                      htmlFor={`target-${cat.id}-daily`}
                      className="form-label"
                    >
                      Daily
                    </label>
                    <input
                      id={`target-${cat.id}-daily`}
                      type="number"
                      min={0}
                      className="input mono"
                      value={cat.daily}
                      onChange={(e) =>
                        updateCategoryField(cat.id, "daily", e.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label
                      htmlFor={`target-${cat.id}-weekly`}
                      className="form-label"
                    >
                      Weekly
                    </label>
                    <input
                      id={`target-${cat.id}-weekly`}
                      type="number"
                      min={0}
                      className="input mono"
                      value={cat.weekly}
                      onChange={(e) =>
                        updateCategoryField(cat.id, "weekly", e.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label
                      htmlFor={`target-${cat.id}-monthly`}
                      className="form-label"
                    >
                      Monthly
                    </label>
                    <input
                      id={`target-${cat.id}-monthly`}
                      type="number"
                      min={0}
                      className="input mono"
                      value={cat.monthly}
                      onChange={(e) =>
                        updateCategoryField(cat.id, "monthly", e.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label
                      htmlFor={`target-${cat.id}-total`}
                      className="form-label"
                    >
                      All Time
                    </label>
                    <input
                      id={`target-${cat.id}-total`}
                      type="number"
                      min={0}
                      className="input mono"
                      value={cat.total}
                      onChange={(e) =>
                        updateCategoryField(cat.id, "total", e.target.value)
                      }
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button id="save-targets-btn" type="submit" className="btn btn-primary">
            <Save size={16} />
            Save Targets & Settings
          </button>
        </div>
      </form>

      {/* Add Custom Category Card */}
      <div className="card">
        <h2 style={{ fontSize: "1.02rem", fontWeight: 800, marginBottom: 12 }}>
          Add Custom Work Category (e.g. Carousel, Story, Ad Creative, Script)
        </h2>
        <div className="grid-4" style={{ alignItems: "end" }}>
          <div className="form-group">
            <label htmlFor="new-cat-name" className="form-label">
              Category Name
            </label>
            <input
              id="new-cat-name"
              type="text"
              className="input"
              placeholder="e.g. Carousel / Story"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="new-cat-sub" className="form-label">
              Subtitle (Optional)
            </label>
            <input
              id="new-cat-sub"
              type="text"
              className="input"
              placeholder="e.g. Instagram Carousels"
              value={newCatSub}
              onChange={(e) => setNewCatSub(e.target.value)}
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

          <div className="form-group">
            <label className="form-label">Color</label>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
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
    </div>
  );
}
