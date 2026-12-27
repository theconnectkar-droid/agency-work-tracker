"use client";

import React, { useState } from "react";
import {
  PlusCircle,
  Send,
  Video,
  Image as ImageIcon,
  Clapperboard,
  Trash2,
  ChevronDown,
  ChevronUp,
  Zap,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import {
  CATEGORY_META,
  MelaSettings,
  PLATFORMS,
  Platform,
  ROLE_META,
  TeamMember,
  WorkCategory,
  WorkEntry,
} from "@/types/tracker";
import { formatReadableDate, getDeadlineStatus } from "@/lib/storage";

interface WorkEntryPanelProps {
  currentUser: TeamMember;
  settings: MelaSettings;
  entries: WorkEntry[];
  selectedDate: string;
  onAddEntry: (entry: Omit<WorkEntry, "id" | "createdAt">) => void;
  onDeleteEntry: (id: string) => void;
}

const CATEGORIES: WorkCategory[] = ["video", "graphic", "reel"];
const QUICK_COUNTS = [1, 2, 5, 10];

export default function WorkEntryPanel({
  currentUser,
  settings,
  entries,
  selectedDate,
  onAddEntry,
  onDeleteEntry,
}: WorkEntryPanelProps) {
  const isAdmin = currentUser.role === "admin";
  const isPosting = currentUser.role === "posting";
  const lockedCategory: WorkCategory | null =
    currentUser.role === "video" ||
    currentUser.role === "graphic" ||
    currentUser.role === "reel"
      ? currentUser.role
      : null;

  const [entryKind, setEntryKind] = useState<"created" | "posted">(
    isPosting ? "posted" : "created"
  );
  const [category, setCategory] = useState<WorkCategory>(
    lockedCategory ?? "video"
  );
  const [customCount, setCustomCount] = useState<number>(1);
  const [platform, setPlatform] = useState<Platform>("Instagram");
  const [showDetails, setShowDetails] = useState(false);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [postLink, setPostLink] = useState("");

  const effectiveKind: "created" | "posted" = isAdmin
    ? entryKind
    : isPosting
    ? "posted"
    : "created";

  const effectiveCategory: WorkCategory =
    effectiveKind === "created" && lockedCategory ? lockedCategory : category;

  const dayEntries = entries.filter((e) => e.date === selectedDate);
  const getDayStats = (cat: WorkCategory) => {
    const created = dayEntries
      .filter((e) => e.category === cat && e.kind === "created")
      .reduce((s, e) => s + e.count, 0);
    const posted = dayEntries
      .filter((e) => e.category === cat && e.kind === "posted")
      .reduce((s, e) => s + e.count, 0);
    const target = settings.targets[cat].daily;
    return {
      created,
      posted,
      target,
      ready: Math.max(0, created - posted),
    };
  };

  const myDayEntries = dayEntries
    .filter((e) => (isAdmin ? true : e.memberId === currentUser.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const submitEntry = (qty: number) => {
    const safeCount = Math.max(1, Math.floor(Number(qty) || 1));
    const catLabel = CATEGORY_META[effectiveCategory].label;
    const defaultTitle =
      effectiveKind === "posted"
        ? `${safeCount} ${catLabel} Posted (${platform})`
        : `${safeCount} ${catLabel} Created`;

    onAddEntry({
      kind: effectiveKind,
      category: effectiveCategory,
      count: safeCount,
      title: title.trim() || defaultTitle,
      notes: notes.trim() || undefined,
      platform: effectiveKind === "posted" ? platform : undefined,
      postLink:
        effectiveKind === "posted" && postLink.trim()
          ? postLink.trim()
          : undefined,
      date: selectedDate,
      memberId: currentUser.id,
      memberName: currentUser.name,
      memberRole: currentUser.role,
    });

    setTitle("");
    setNotes("");
    setPostLink("");
    setCustomCount(1);
  };

  const activeCatMeta = CATEGORY_META[effectiveCategory];
  const activeStats = getDayStats(effectiveCategory);
  const roleMeta = ROLE_META[currentUser.role];
  const deadlineInfo = getDeadlineStatus(selectedDate, settings.dailyDeadline);

  const myDoneToday = dayEntries
    .filter((e) => e.memberId === currentUser.id)
    .reduce((s, e) => s + e.count, 0);
  const myAssigned =
    currentUser.dailyTarget && currentUser.dailyTarget > 0
      ? currentUser.dailyTarget
      : isPosting
      ? settings.targets.video.daily +
        settings.targets.graphic.daily +
        settings.targets.reel.daily
      : lockedCategory
      ? settings.targets[lockedCategory].daily
      : 0;
  const myRemaining = Math.max(0, myAssigned - myDoneToday);

  return (
    <div className="stack-lg">
      {!isAdmin && myAssigned > 0 && (
        <div
          className={`deadline-banner ${
            myRemaining === 0
              ? "success"
              : deadlineInfo.isOverdue
              ? "error"
              : "warning"
          }`}
          role={myRemaining > 0 ? "alert" : "status"}
        >
          <div className="deadline-banner-left">
            <div className="deadline-icon-box">
              {myRemaining === 0 ? (
                <CheckCircle2 size={20} color="#059669" />
              ) : deadlineInfo.isOverdue ? (
                <AlertOctagon size={20} color="#dc2626" />
              ) : (
                <AlertTriangle size={20} color="#d97706" />
              )}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: "0.94rem" }}>
                {myRemaining === 0
                  ? "Daily Target Achieved!"
                  : deadlineInfo.isOverdue
                  ? `Target Not Achieved — Deadline Missed (${myRemaining} Left)`
                  : `Target Pending — ${myRemaining} Tasks Left Today`}
              </div>
              <div style={{ fontSize: "0.82rem", opacity: 0.92 }}>
                Progress:{" "}
                <strong className="mono">
                  {myDoneToday}/{myAssigned}
                </strong>{" "}
                · {deadlineInfo.timeRemainingLabel}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="section-header">
        <div>
          <h1 className="section-title">
            {effectiveKind === "posted"
              ? "Published Today (1-Tap Entry)"
              : lockedCategory
              ? `${CATEGORY_META[lockedCategory].label} Created (1-Tap Entry)`
              : "Quick Work & Posting Entry"}
          </h1>
          <p className="section-sub">
            Tap any number to save immediately for{" "}
            {formatReadableDate(selectedDate)}.
          </p>
        </div>

        <span
          className="pill"
          style={{
            background: roleMeta.bg,
            color: roleMeta.color,
            padding: "6px 12px",
            fontSize: "0.82rem",
          }}
        >
          {currentUser.name} · {roleMeta.label}
        </span>
      </div>

      {/* Main 1-Tap Entry Card */}
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card stack-md">
          {isAdmin && (
            <div className="segmented" style={{ alignSelf: "flex-start" }}>
              <button
                type="button"
                className={`segmented-btn ${
                  entryKind === "created" ? "active" : ""
                }`}
                onClick={() => setEntryKind("created")}
              >
                Created (Production)
              </button>
              <button
                type="button"
                className={`segmented-btn ${
                  entryKind === "posted" ? "active" : ""
                }`}
                onClick={() => setEntryKind("posted")}
              >
                Posted (Published)
              </button>
            </div>
          )}

          {(!lockedCategory || effectiveKind === "posted") && (
            <div className="form-group">
              <label className="form-label">
                1. Select Category (Video / Graphic / Reel)
              </label>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: 8,
                }}
              >
                {CATEGORIES.map((cat) => {
                  const meta = CATEGORY_META[cat];
                  const st = getDayStats(cat);
                  const active = effectiveCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className="btn"
                      style={{
                        flexDirection: "column",
                        gap: 4,
                        padding: "12px 8px",
                        background: active ? meta.bg : "var(--bg)",
                        color: active ? meta.color : "var(--text)",
                        borderColor: active ? meta.color : "var(--border)",
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        {cat === "video" ? (
                          <Video size={15} />
                        ) : cat === "graphic" ? (
                          <ImageIcon size={15} />
                        ) : (
                          <Clapperboard size={15} />
                        )}
                        {meta.label}
                      </span>
                      <span
                        className="mono"
                        style={{
                          fontSize: "0.72rem",
                          color: "var(--text-muted)",
                        }}
                      >
                        {effectiveKind === "posted"
                          ? `Ready: ${st.ready}`
                          : `${st.created}/${st.target}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Status Banner for Active Category */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 8,
              background: activeCatMeta.bg,
              border: `1px solid ${activeCatMeta.border}`,
              borderRadius: "var(--radius-md)",
              padding: "12px 10px",
              textAlign: "center",
            }}
          >
            <div>
              <div
                className="mono"
                style={{ fontSize: "1.3rem", fontWeight: 800 }}
              >
                {activeStats.target}
              </div>
              <div className="form-hint">Daily Target</div>
            </div>
            <div>
              <div
                className="mono"
                style={{
                  fontSize: "1.3rem",
                  fontWeight: 800,
                  color: activeCatMeta.color,
                }}
              >
                {activeStats.created}
              </div>
              <div className="form-hint">Created</div>
            </div>
            <div>
              <div
                className="mono"
                style={{
                  fontSize: "1.3rem",
                  fontWeight: 800,
                  color: "var(--posting)",
                }}
              >
                {activeStats.posted}
              </div>
              <div className="form-hint">Posted</div>
            </div>
          </div>

          {/* Platform Quick Chips (only for Posting) */}
          {effectiveKind === "posted" && (
            <div className="form-group">
              <label className="form-label">2. Select Platform</label>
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

          {/* BIG 1-TAP BUTTONS */}
          <div className="form-group">
            <label
              className="form-label"
              style={{ display: "flex", alignItems: "center", gap: 6 }}
            >
              <Zap size={15} color="var(--accent)" />
              {effectiveKind === "posted"
                ? `How many ${activeCatMeta.label}s were posted? (Tap to add)`
                : `How many ${activeCatMeta.label}s were created? (Tap to add)`}
            </label>
            <div className="quick-tap-grid">
              {QUICK_COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`quick-tap-btn ${
                    effectiveKind === "posted" ? "posting" : ""
                  }`}
                  onClick={() => submitEntry(n)}
                >
                  +{n}
                  <span>
                    {effectiveKind === "posted" ? "Posted" : "Created"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Number Row */}
          <div
            style={{
              display: "flex",
              gap: 10,
              alignItems: "center",
              flexWrap: "wrap",
              paddingTop: 6,
              borderTop: "1px dashed var(--border)",
            }}
          >
            <div className="stepper">
              <button
                type="button"
                className="stepper-btn"
                onClick={() => setCustomCount((c) => Math.max(1, c - 1))}
                aria-label="Decrease"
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
                aria-label="Custom count"
              />
              <button
                type="button"
                className="stepper-btn"
                onClick={() => setCustomCount((c) => c + 1)}
                aria-label="Increase"
              >
                +
              </button>
            </div>

            <button
              id="submit-work-entry-btn"
              type="button"
              onClick={() => submitEntry(customCount)}
              className={
                effectiveKind === "posted"
                  ? "btn btn-posting"
                  : "btn btn-primary"
              }
              style={{ flex: 1, minHeight: 44 }}
            >
              {effectiveKind === "posted" ? (
                <>
                  <Send size={16} /> Save +{customCount} {activeCatMeta.label}{" "}
                  Posted
                </>
              ) : (
                <>
                  <PlusCircle size={16} /> Save +{customCount}{" "}
                  {activeCatMeta.label} Created
                </>
              )}
            </button>
          </div>

          {/* Collapsible Optional Note / Title / Link */}
          <div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowDetails((prev) => !prev)}
            >
              {showDetails ? (
                <ChevronUp size={15} />
              ) : (
                <ChevronDown size={15} />
              )}
              {showDetails
                ? "Hide optional details"
                : "Add Title / Note / Link (Optional)"}
            </button>

            {showDetails && (
              <div className="stack-md" style={{ marginTop: 10 }}>
                <input
                  type="text"
                  className="input"
                  placeholder="Title (e.g. Main Gate Promo Reel / Food Zone Video)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                {effectiveKind === "posted" && (
                  <input
                    type="url"
                    className="input"
                    placeholder="Post URL (https://instagram.com/...)"
                    value={postLink}
                    onChange={(e) => setPostLink(e.target.value)}
                  />
                )}
                <input
                  type="text"
                  className="input"
                  placeholder="Short note (optional)..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            )}
          </div>
        </div>

        {/* Today's Entries (with 1-tap Undo/Delete) */}
        <div className="card">
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800 }}>
              {isAdmin ? "All Entries Today" : "Your Entries Today"} (
              {myDayEntries.length})
            </h2>
            <p className="form-hint">
              Added by mistake? Click the trash icon to remove an entry.
            </p>
          </div>

          {myDayEntries.length === 0 ? (
            <div className="empty-state">
              No entries yet for this date. Tap +1, +2, or +5 on the left to log
              work.
            </div>
          ) : (
            <div className="feed-list">
              {myDayEntries.map((entry) => {
                const catMeta = CATEGORY_META[entry.category];
                const isPost = entry.kind === "posted";
                return (
                  <div key={entry.id} className="feed-item">
                    <div className="feed-left">
                      <div
                        className="feed-count-box"
                        style={{
                          background: isPost ? "var(--posting-bg)" : catMeta.bg,
                          color: isPost ? "var(--posting)" : catMeta.color,
                        }}
                      >
                        +{entry.count}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="feed-title">{entry.title}</div>
                        <div className="feed-meta">
                          <span
                            className="pill"
                            style={{
                              background: isPost
                                ? "var(--posting-bg)"
                                : catMeta.bg,
                              color: isPost ? "var(--posting)" : catMeta.color,
                            }}
                          >
                            {isPost ? "POSTED" : "CREATED"} · {catMeta.label}
                          </span>
                          <span>{entry.memberName}</span>
                          {entry.platform && <span>· {entry.platform}</span>}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onDeleteEntry(entry.id)}
                      title="Delete entry"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
