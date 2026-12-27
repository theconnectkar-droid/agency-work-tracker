"use client";

import React, { useState } from "react";
import {
  X,
  PlusCircle,
  Send,
  Trash2,
  Zap,
  Video,
  Image as ImageIcon,
  Clapperboard,
  Layers,
} from "lucide-react";
import {
  ClientItem,
  PLATFORMS,
  Platform,
  ROLE_META,
  TeamMember,
  WorkCategory,
  WorkCategoryConfig,
  WorkEntry,
  getCategoryMeta,
} from "@/types/tracker";
import { formatReadableDate } from "@/lib/storage";

interface MemberLogModalProps {
  member: TeamMember;
  categories: WorkCategoryConfig[];
  clients: ClientItem[];
  entries: WorkEntry[];
  selectedDate: string;
  onClose: () => void;
  onAddEntry: (entry: Omit<WorkEntry, "id" | "createdAt">) => void;
  onDeleteEntry: (id: string) => void;
}

const QUICK_COUNTS = [1, 2, 5, 10];

export default function MemberLogModal({
  member,
  categories,
  clients,
  entries,
  selectedDate,
  onClose,
  onAddEntry,
  onDeleteEntry,
}: MemberLogModalProps) {
  const isPosting = member.role === "posting";
  const isFlexibleCreator = member.role === "creator";
  const lockedCategory: WorkCategory | null =
    member.role === "video" ||
    member.role === "graphic" ||
    member.role === "reel" ||
    member.role === "ads"
      ? member.role
      : null;

  const [entryKind, setEntryKind] = useState<"created" | "posted">(
    isPosting ? "posted" : "created"
  );
  const [category, setCategory] = useState<WorkCategory>(
    lockedCategory ?? categories[0]?.id ?? "video"
  );
  const [clientId, setClientId] = useState<string>(clients[0]?.id ?? "");
  const [platform, setPlatform] = useState<Platform>("Instagram");
  const [customCount, setCustomCount] = useState<number>(1);
  const [title, setTitle] = useState("");

  const effectiveKind: "created" | "posted" =
    member.role === "admin"
      ? entryKind
      : isPosting
      ? "posted"
      : "created";

  const effectiveCategory: WorkCategory =
    effectiveKind === "created" && lockedCategory && !isFlexibleCreator
      ? lockedCategory
      : category;

  const memberTodayEntries = entries
    .filter((e) => e.date === selectedDate && e.memberId === member.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const doneToday = memberTodayEntries.reduce((s, e) => s + e.count, 0);
  const assignedToday = member.dailyTarget ?? 0;
  const remainingToday = Math.max(0, assignedToday - doneToday);
  const roleMeta = ROLE_META[member.role];
  const activeCatMeta = getCategoryMeta(categories, effectiveCategory);
  const selectedClient = clients.find((c) => c.id === clientId);

  const handleLog = (qty: number) => {
    const safeCount = Math.max(1, Math.floor(Number(qty) || 1));
    const catLabel = activeCatMeta.label;
    const defaultTitle =
      effectiveKind === "posted"
        ? `${safeCount} ${catLabel} Posted (${platform})`
        : `${safeCount} ${catLabel} Created`;

    onAddEntry({
      kind: effectiveKind,
      category: effectiveCategory,
      clientId: selectedClient?.id,
      clientName: selectedClient?.name,
      count: safeCount,
      title: title.trim() || defaultTitle,
      platform: effectiveKind === "posted" ? platform : undefined,
      approvalStatus: effectiveKind === "created" ? "approved" : undefined,
      date: selectedDate,
      memberId: member.id,
      memberName: member.name,
      memberRole: member.role,
    });

    setTitle("");
    setCustomCount(1);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Log work for ${member.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card stack-md">
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <h2 style={{ fontSize: "1.2rem", fontWeight: 800 }}>
                {member.name}
              </h2>
              <span
                className="pill"
                style={{ background: roleMeta.bg, color: roleMeta.color }}
              >
                {roleMeta.label}
              </span>
            </div>
            <p className="form-hint" style={{ marginTop: 2 }}>
              Admin logging entry inside {member.name}&apos;s account ·{" "}
              {formatReadableDate(selectedDate)}
            </p>
          </div>
          <button
            type="button"
            className="icon-circle-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="member-stats-strip">
          <div>
            <div
              className="mono"
              style={{ fontSize: "1.25rem", fontWeight: 800 }}
            >
              {assignedToday}
            </div>
            <div className="form-hint">Assigned Today</div>
          </div>
          <div>
            <div
              className="mono"
              style={{
                fontSize: "1.25rem",
                fontWeight: 800,
                color: "var(--accent)",
              }}
            >
              {doneToday}
            </div>
            <div className="form-hint">Done Today</div>
          </div>
          <div>
            <div
              className="mono"
              style={{
                fontSize: "1.25rem",
                fontWeight: 800,
                color: remainingToday > 0 ? "var(--pink)" : "var(--posting)",
              }}
            >
              {remainingToday}
            </div>
            <div className="form-hint">Remaining</div>
          </div>
        </div>

        {member.role === "admin" && (
          <div className="segmented" style={{ alignSelf: "flex-start" }}>
            <button
              type="button"
              className={`segmented-btn ${
                entryKind === "created" ? "active" : ""
              }`}
              onClick={() => setEntryKind("created")}
            >
              Created
            </button>
            <button
              type="button"
              className={`segmented-btn ${
                entryKind === "posted" ? "active" : ""
              }`}
              onClick={() => setEntryKind("posted")}
            >
              Posted
            </button>
          </div>
        )}

        {clients.length > 0 && (
          <div className="form-group">
            <label className="form-label">Client / Brand</label>
            <div className="chip-row">
              {clients.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`chip-btn ${clientId === c.id ? "active" : ""}`}
                  onClick={() => setClientId(c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {(!lockedCategory || effectiveKind === "posted" || isFlexibleCreator) && (
          <div className="form-group">
            <label className="form-label">Category</label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(95px, 1fr))",
                gap: 8,
              }}
            >
              {categories.map((cat) => {
                const active = effectiveCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setCategory(cat.id)}
                    style={{
                      background: active ? cat.bg : "var(--bg-canvas)",
                      color: active ? cat.color : "var(--text)",
                      borderColor: active ? cat.color : "var(--border)",
                    }}
                  >
                    {cat.id === "video" ? (
                      <Video size={14} />
                    ) : cat.id === "graphic" ? (
                      <ImageIcon size={14} />
                    ) : cat.id === "reel" ? (
                      <Clapperboard size={14} />
                    ) : (
                      <Layers size={14} />
                    )}
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {effectiveKind === "posted" && (
          <div className="form-group">
            <label className="form-label">Platform</label>
            <div className="chip-row">
              {PLATFORMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`chip-btn ${platform === p ? "active" : ""}`}
                  onClick={() => setPlatform(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="form-group">
          <label
            className="form-label"
            style={{ display: "flex", alignItems: "center", gap: 6 }}
          >
            <Zap size={15} color="var(--accent)" />
            Tap to Log {activeCatMeta.label}{" "}
            {effectiveKind === "posted" ? "Posted" : "Created"}
          </label>
          <div className="quick-tap-grid">
            {QUICK_COUNTS.map((n) => (
              <button
                key={n}
                type="button"
                className={`quick-tap-btn ${
                  effectiveKind === "posted" ? "posting" : ""
                }`}
                onClick={() => handleLog(n)}
              >
                +{n}
                <span>
                  {effectiveKind === "posted" ? "Posted" : "Created"}
                </span>
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          className="input"
          placeholder="Optional title / note..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div className="stepper">
            <button
              type="button"
              className="stepper-btn"
              onClick={() => setCustomCount((c) => Math.max(1, c - 1))}
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={500}
              className="stepper-input"
              value={customCount}
              onChange={(e) =>
                setCustomCount(Math.max(1, Number(e.target.value) || 1))
              }
            />
            <button
              type="button"
              className="stepper-btn"
              onClick={() => setCustomCount((c) => c + 1)}
            >
              +
            </button>
          </div>
          <button
            type="button"
            className={
              effectiveKind === "posted" ? "btn btn-posting" : "btn btn-primary"
            }
            style={{ flex: 1, minHeight: 42 }}
            onClick={() => handleLog(customCount)}
          >
            {effectiveKind === "posted" ? (
              <>
                <Send size={15} /> Log +{customCount} Posted
              </>
            ) : (
              <>
                <PlusCircle size={15} /> Log +{customCount} Created
              </>
            )}
          </button>
        </div>

        {memberTodayEntries.length > 0 && (
          <div
            style={{
              borderTop: "1px solid var(--border)",
              paddingTop: 12,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>
              {member.name}&apos;s Entries Today ({memberTodayEntries.length})
            </div>
            {memberTodayEntries.slice(0, 5).map((entry) => {
              const cMeta = getCategoryMeta(categories, entry.category);
              const isPost = entry.kind === "posted";
              return (
                <div
                  key={entry.id}
                  className="feed-item"
                  style={{ padding: "9px 12px" }}
                >
                  <div className="feed-left">
                    <div
                      className="feed-count-box"
                      style={{
                        minWidth: 36,
                        height: 36,
                        fontSize: "0.9rem",
                        background: isPost ? "var(--posting-bg)" : cMeta.bg,
                        color: isPost ? "var(--posting)" : cMeta.color,
                      }}
                    >
                      +{entry.count}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>
                        {entry.title}
                      </div>
                      <div className="form-hint">
                        {isPost ? "Posted" : "Created"} · {cMeta.label}
                        {entry.clientName ? ` · ${entry.clientName}` : ""}
                        {entry.platform ? ` · ${entry.platform}` : ""}
                      </div>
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
        )}
      </div>
    </div>
  );
}
