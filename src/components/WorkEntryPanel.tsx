"use client";

import React, { useState } from "react";
import {
  PlusCircle,
  Send,
  Video,
  Image as ImageIcon,
  Clapperboard,
  Trash2,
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
import { formatReadableDate } from "@/lib/storage";

interface WorkEntryPanelProps {
  currentUser: TeamMember;
  settings: MelaSettings;
  entries: WorkEntry[];
  selectedDate: string;
  onAddEntry: (entry: Omit<WorkEntry, "id" | "createdAt">) => void;
  onDeleteEntry: (id: string) => void;
}

const CATEGORIES: WorkCategory[] = ["video", "graphic", "reel"];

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
  const [count, setCount] = useState<number>(1);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [platform, setPlatform] = useState<Platform>("Instagram");
  const [postLink, setPostLink] = useState("");
  const [date, setDate] = useState(selectedDate);

  // Sync date when topbar date changes
  React.useEffect(() => {
    setDate(selectedDate);
  }, [selectedDate]);

  const effectiveKind: "created" | "posted" = isAdmin
    ? entryKind
    : isPosting
    ? "posted"
    : "created";

  const effectiveCategory: WorkCategory =
    effectiveKind === "created" && lockedCategory ? lockedCategory : category;

  // Compute today's live numbers for context
  const dayEntries = entries.filter((e) => e.date === date);
  const getDayCategoryStats = (cat: WorkCategory) => {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeCount = Math.max(1, Math.floor(Number(count) || 1));
    const defaultTitle =
      effectiveKind === "posted"
        ? `${safeCount} ${CATEGORY_META[effectiveCategory].label} Posted on ${platform}`
        : `${safeCount} ${CATEGORY_META[effectiveCategory].label} Created`;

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
      date,
      memberId: currentUser.id,
      memberName: currentUser.name,
      memberRole: currentUser.role,
    });

    setCount(1);
    setTitle("");
    setNotes("");
    setPostLink("");
  };

  const roleMeta = ROLE_META[currentUser.role];

  return (
    <div className="stack-lg">
      <div className="section-header">
        <div>
          <h1 className="section-title">
            {effectiveKind === "posted"
              ? "Aaj Kitne Post Hue — Posting Entry"
              : lockedCategory
              ? `${CATEGORY_META[lockedCategory].label} Work Entry`
              : "Add Work / Posting Entry"}
          </h1>
          <p className="section-sub">{roleMeta.description}</p>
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
          Logged in: {currentUser.name} ({roleMeta.label})
        </span>
      </div>

      {/* Live Ready / Target Strip for quick reference */}
      <div className="grid-3">
        {CATEGORIES.map((cat) => {
          const meta = CATEGORY_META[cat];
          const s = getDayCategoryStats(cat);
          const isHighlighted = effectiveCategory === cat;
          return (
            <div
              key={cat}
              className="kpi-card"
              style={{
                borderColor: isHighlighted ? meta.color : "var(--border)",
                background: isHighlighted ? meta.bg : "var(--surface)",
              }}
            >
              <div className="kpi-label">
                <span style={{ color: meta.color, fontWeight: 800 }}>
                  {meta.label} ({formatReadableDate(date)})
                </span>
                {cat === "video" ? (
                  <Video size={16} color={meta.color} />
                ) : cat === "graphic" ? (
                  <ImageIcon size={16} color={meta.color} />
                ) : (
                  <Clapperboard size={16} color={meta.color} />
                )}
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: 8,
                }}
              >
                <div>
                  <span className="mono" style={{ fontSize: "1.25rem", fontWeight: 800 }}>
                    {s.created}
                  </span>
                  <span className="form-hint"> / {s.target} Bana</span>
                </div>
                <div>
                  <span
                    className="mono"
                    style={{
                      fontSize: "1.1rem",
                      fontWeight: 800,
                      color: "var(--posting)",
                    }}
                  >
                    {s.posted}
                  </span>
                  <span className="form-hint"> Post Hua</span>
                </div>
              </div>
              <div className="kpi-hint">
                Posting ke liye ready: <strong className="mono">{s.ready}</strong>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        {/* Entry Form */}
        <div className="card">
          <form onSubmit={handleSubmit} className="stack-md">
            {isAdmin && (
              <div className="form-group">
                <label className="form-label">Entry Type (Admin)</label>
                <div className="segmented">
                  <button
                    type="button"
                    className={`segmented-btn ${
                      entryKind === "created" ? "active" : ""
                    }`}
                    onClick={() => setEntryKind("created")}
                  >
                    Bana (Team Production)
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${
                      entryKind === "posted" ? "active" : ""
                    }`}
                    onClick={() => setEntryKind("posted")}
                  >
                    Post Hua (Published)
                  </button>
                </div>
              </div>
            )}

            {/* Category selector: locked for video/graphic/reel creators, selectable for posting & admin */}
            <div className="form-group">
              <label className="form-label">Work Category</label>
              {effectiveKind === "created" && lockedCategory ? (
                <div
                  className="alert alert-info"
                  style={{
                    background: CATEGORY_META[lockedCategory].bg,
                    color: CATEGORY_META[lockedCategory].color,
                    borderColor: CATEGORY_META[lockedCategory].border,
                  }}
                >
                  <CheckCircle2 size={16} />
                  <span>
                    Aapka role <strong>{ROLE_META[currentUser.role].label}</strong>{" "}
                    hai — ye entry automatically{" "}
                    <strong>{CATEGORY_META[lockedCategory].label}</strong> me save
                    hogi.
                  </span>
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                  {CATEGORIES.map((cat) => {
                    const meta = CATEGORY_META[cat];
                    const active = effectiveCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className="btn"
                        style={{
                          background: active ? meta.bg : "var(--bg)",
                          color: active ? meta.color : "var(--text-secondary)",
                          borderColor: active ? meta.color : "var(--border)",
                        }}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="entry-count" className="form-label">
                  {effectiveKind === "posted"
                    ? "Kitne Post Hue?"
                    : `Kitne ${CATEGORY_META[effectiveCategory].label} Banaye?`}
                </label>
                <div className="stepper">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setCount((c) => Math.max(1, c - 1))}
                    aria-label="Decrease count"
                  >
                    −
                  </button>
                  <input
                    id="entry-count"
                    type="number"
                    min={1}
                    max={500}
                    className="stepper-input"
                    value={count}
                    onChange={(e) =>
                      setCount(Math.max(1, Number(e.target.value) || 1))
                    }
                    required
                  />
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setCount((c) => c + 1)}
                    aria-label="Increase count"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="entry-date" className="form-label">
                  Date
                </label>
                <input
                  id="entry-date"
                  type="date"
                  className="input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {effectiveKind === "posted" && (
              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="entry-platform" className="form-label">
                    Platform (Kahan Post Hua?)
                  </label>
                  <select
                    id="entry-platform"
                    className="select"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as Platform)}
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="entry-link" className="form-label">
                    Post Link (Optional)
                  </label>
                  <input
                    id="entry-link"
                    type="url"
                    className="input"
                    placeholder="https://instagram.com/..."
                    value={postLink}
                    onChange={(e) => setPostLink(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="entry-title" className="form-label">
                Work / Post Title
              </label>
              <input
                id="entry-title"
                type="text"
                className="input"
                placeholder={
                  effectiveKind === "posted"
                    ? "e.g. Evening Cultural Program Reels Live"
                    : "e.g. Gate Entry Promo Video / Food Stall Graphic"
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="entry-notes" className="form-label">
                Notes (Optional)
              </label>
              <textarea
                id="entry-notes"
                className="textarea"
                placeholder="Drive folder link, timing, ya koi remark..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button
              id="submit-work-entry-btn"
              type="submit"
              className={
                effectiveKind === "posted"
                  ? "btn btn-posting btn-full"
                  : "btn btn-primary btn-full"
              }
            >
              {effectiveKind === "posted" ? (
                <>
                  <Send size={17} />
                  Post Hua Entry Save Karein (+{count}{" "}
                  {CATEGORY_META[effectiveCategory].label})
                </>
              ) : (
                <>
                  <PlusCircle size={17} />
                  Work Entry Save Karein (+{count}{" "}
                  {CATEGORY_META[effectiveCategory].label})
                </>
              )}
            </button>
          </form>
        </div>

        {/* Today's Submitted Entries List */}
        <div className="card">
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800 }}>
              {isAdmin ? "All Entries" : "Aapki Entries"} (
              {formatReadableDate(date)})
            </h2>
            <p className="form-hint">
              Total {myDayEntries.length} entries logged on this date.
            </p>
          </div>

          {myDayEntries.length === 0 ? (
            <div className="empty-state">
              Is date par abhi koi entry add nahi hui hai. Left form se apni
              entry add karein.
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
                            {isPost ? "POST HUA" : "BANA"} · {catMeta.label}
                          </span>
                          <span>{entry.memberName}</span>
                          {entry.platform && <span>· {entry.platform}</span>}
                        </div>
                        {entry.notes && (
                          <div className="form-hint" style={{ marginTop: 4 }}>
                            {entry.notes}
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
