"use client";

import React, { useState } from "react";
import { Briefcase, Plus, Trash2, CheckCircle2 } from "lucide-react";
import {
  CATEGORY_COLOR_PRESETS,
  ClientItem,
  WorkEntry,
} from "@/types/tracker";
import { getMonthInfo } from "@/lib/storage";

interface ClientsPanelProps {
  clients: ClientItem[];
  entries: WorkEntry[];
  selectedDate: string;
  isAdmin: boolean;
  onAddClient: (client: Omit<ClientItem, "id">) => void;
  onDeleteClient: (id: string) => void;
}

export default function ClientsPanel({
  clients,
  entries,
  selectedDate,
  isAdmin,
  onAddClient,
  onDeleteClient,
}: ClientsPanelProps) {
  const [name, setName] = useState("");
  const [monthlyTarget, setMonthlyTarget] = useState<number>(60);
  const [color, setColor] = useState<string>(CATEGORY_COLOR_PRESETS[0].color);

  const monthInfo = getMonthInfo(selectedDate);
  const monthEntries = entries.filter((e) =>
    e.date.startsWith(monthInfo.prefix)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddClient({
      name: name.trim(),
      monthlyTarget: Math.max(0, Math.floor(Number(monthlyTarget) || 0)),
      color,
      active: true,
    });
    setName("");
    setMonthlyTarget(60);
  };

  return (
    <div className="stack-lg">
      <div className="section-header">
        <div>
          <h1 className="section-title">Clients & Brands ({monthInfo.label})</h1>
          <p className="section-sub">
            Track monthly content deliverables client-by-client across Created
            and Posted items.
          </p>
        </div>
      </div>

      {isAdmin && (
        <div className="card">
          <h2 style={{ fontSize: "1.02rem", fontWeight: 800, marginBottom: 12 }}>
            Add New Client / Brand
          </h2>
          <form onSubmit={handleSubmit} className="grid-4" style={{ alignItems: "end" }}>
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
              <label htmlFor="client-target" className="form-label">
                Monthly Target
              </label>
              <input
                id="client-target"
                type="number"
                min={0}
                className="input mono"
                value={monthlyTarget}
                onChange={(e) =>
                  setMonthlyTarget(Math.max(0, Number(e.target.value) || 0))
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label">Brand Color</label>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: "6px 0" }}>
                {CATEGORY_COLOR_PRESETS.map((p) => (
                  <button
                    key={p.color}
                    type="button"
                    onClick={() => setColor(p.color)}
                    title={p.name}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 999,
                      background: p.color,
                      border:
                        color === p.color
                          ? "3px solid #161126"
                          : "2px solid rgba(255,255,255,0.9)",
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-primary">
              <Plus size={16} /> Add Client
            </button>
          </form>
        </div>
      )}

      <div className="grid-3">
        {clients.map((client) => {
          const cEntries = monthEntries.filter((e) => e.clientId === client.id);
          const created = cEntries
            .filter((e) => e.kind === "created")
            .reduce((s, e) => s + e.count, 0);
          const posted = cEntries
            .filter((e) => e.kind === "posted")
            .reduce((s, e) => s + e.count, 0);
          const remaining = Math.max(0, client.monthlyTarget - created);
          const pct =
            client.monthlyTarget > 0
              ? Math.min(100, Math.round((created / client.monthlyTarget) * 100))
              : 0;

          return (
            <div key={client.id} className="member-task-card">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    className="squircle-icon"
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 12,
                      background: client.color,
                    }}
                  >
                    <Briefcase size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
                      {client.name}
                    </div>
                    <div className="form-hint">Monthly Goal: {client.monthlyTarget}</div>
                  </div>
                </div>

                {isAdmin && clients.length > 1 && (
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

              <div className="member-stats-strip">
                <div>
                  <div className="mono" style={{ fontWeight: 800, fontSize: "1.05rem" }}>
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
                  <span style={{ color: remaining === 0 ? "var(--posting)" : "var(--text-secondary)" }}>
                    {remaining === 0 ? (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <CheckCircle2 size={13} /> Target Met
                      </span>
                    ) : (
                      `${remaining} left this month`
                    )}
                  </span>
                  <span className="mono">{pct}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${pct}%`,
                      background: remaining === 0 ? "var(--posting)" : client.color,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
