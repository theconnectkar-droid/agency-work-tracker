"use client";

import React, { useState } from "react";
import { Save, Video, Image as ImageIcon, Clapperboard } from "lucide-react";
import { CATEGORY_META, MelaSettings, WorkCategory } from "@/types/tracker";

interface TargetsPanelProps {
  settings: MelaSettings;
  onSaveSettings: (next: MelaSettings) => void;
}

const CATEGORIES: WorkCategory[] = ["video", "graphic", "reel"];

export default function TargetsPanel({
  settings,
  onSaveSettings,
}: TargetsPanelProps) {
  const [form, setForm] = useState<MelaSettings>(settings);

  React.useEffect(() => {
    setForm(settings);
  }, [settings]);

  const updateTarget = (
    cat: WorkCategory,
    field: "daily" | "weekly" | "monthly" | "total",
    val: string
  ) => {
    const num = Math.max(0, Math.floor(Number(val) || 0));
    setForm((prev) => ({
      ...prev,
      targets: {
        ...prev.targets,
        [cat]: {
          ...prev.targets[cat],
          [field]: num,
        },
      },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
  };

  return (
    <div className="stack-lg">
      <div className="section-header">
        <div>
          <h1 className="section-title">Agency Targets & Setup</h1>
          <p className="section-sub">
            Set Daily, Weekly, Monthly, and All-Time targets for Video, Graphic,
            and Reel production.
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
              <label htmlFor="agency-start" className="form-label">
                Cycle Start Date
              </label>
              <input
                id="agency-start"
                type="date"
                className="input"
                value={form.startDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, startDate: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="agency-end" className="form-label">
                Cycle End Date
              </label>
              <input
                id="agency-end"
                type="date"
                className="input"
                value={form.endDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, endDate: e.target.value }))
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

        <div className="grid-3">
          {CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const t = form.targets[cat];
            return (
              <div key={cat} className="card stack-md">
                <div className="cat-title-wrap">
                  <div
                    className="cat-icon-box"
                    style={{
                      background: meta.bg,
                      color: meta.color,
                      border: `1px solid ${meta.border}`,
                    }}
                  >
                    {cat === "video" ? (
                      <Video size={20} />
                    ) : cat === "graphic" ? (
                      <ImageIcon size={20} />
                    ) : (
                      <Clapperboard size={20} />
                    )}
                  </div>
                  <div>
                    <div className="cat-name">{meta.label} Targets</div>
                    <div className="cat-hindi">{meta.subtitle}</div>
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label
                      htmlFor={`target-${cat}-daily`}
                      className="form-label"
                    >
                      Daily
                    </label>
                    <input
                      id={`target-${cat}-daily`}
                      type="number"
                      min={0}
                      className="input mono"
                      value={t.daily}
                      onChange={(e) =>
                        updateTarget(cat, "daily", e.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label
                      htmlFor={`target-${cat}-weekly`}
                      className="form-label"
                    >
                      Weekly
                    </label>
                    <input
                      id={`target-${cat}-weekly`}
                      type="number"
                      min={0}
                      className="input mono"
                      value={t.weekly ?? t.daily * 6}
                      onChange={(e) =>
                        updateTarget(cat, "weekly", e.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label
                      htmlFor={`target-${cat}-monthly`}
                      className="form-label"
                    >
                      Monthly
                    </label>
                    <input
                      id={`target-${cat}-monthly`}
                      type="number"
                      min={0}
                      className="input mono"
                      value={t.monthly ?? t.daily * 25}
                      onChange={(e) =>
                        updateTarget(cat, "monthly", e.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label
                      htmlFor={`target-${cat}-total`}
                      className="form-label"
                    >
                      All Time
                    </label>
                    <input
                      id={`target-${cat}-total`}
                      type="number"
                      min={0}
                      className="input mono"
                      value={t.total}
                      onChange={(e) =>
                        updateTarget(cat, "total", e.target.value)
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
    </div>
  );
}
