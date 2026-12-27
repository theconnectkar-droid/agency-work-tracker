"use client";

import React, { useState } from "react";
import {
  Video,
  Image as ImageIcon,
  Clapperboard,
  Send,
  UserPlus,
  Trash2,
  ExternalLink,
  Plus,
} from "lucide-react";
import {
  CATEGORY_META,
  MelaSettings,
  TeamMember,
  WorkCategory,
  WorkEntry,
} from "@/types/tracker";
import { formatReadableDate, getOffsetDateISO } from "@/lib/storage";

interface OverviewBoardProps {
  settings: MelaSettings;
  entries: WorkEntry[];
  selectedDate: string;
  searchQuery: string;
  currentUser: TeamMember;
  canManageTeam: boolean;
  onGoToAddWork: () => void;
  onGoToTeam: () => void;
  onQuickAdd: (kind: "created" | "posted", category: WorkCategory) => void;
  onDeleteEntry: (id: string) => void;
}

const CATEGORIES: WorkCategory[] = ["video", "graphic", "reel"];

const SQUIRCLE_GRADIENTS: Record<WorkCategory, string> = {
  video: "linear-gradient(135deg, #6c2bd9 0%, #8b5cf6 100%)",
  graphic: "linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)",
  reel: "linear-gradient(135deg, #ff5c8d 0%, #fb7185 100%)",
};

function CategoryIcon({
  category,
  size = 19,
}: {
  category: WorkCategory;
  size?: number;
}) {
  if (category === "video") return <Video size={size} />;
  if (category === "graphic") return <ImageIcon size={size} />;
  return <Clapperboard size={size} />;
}

export default function OverviewBoard({
  settings,
  entries,
  selectedDate,
  searchQuery,
  currentUser,
  canManageTeam,
  onGoToAddWork,
  onGoToTeam,
  onQuickAdd,
  onDeleteEntry,
}: OverviewBoardProps) {
  const [scope, setScope] = useState<"daily" | "overall">("daily");

  const q = searchQuery.trim().toLowerCase();

  const matchesSearch = (e: WorkEntry) => {
    if (!q) return true;
    return (
      e.title.toLowerCase().includes(q) ||
      e.memberName.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q) ||
      e.kind.toLowerCase().includes(q) ||
      (e.platform?.toLowerCase().includes(q) ?? false) ||
      (e.notes?.toLowerCase().includes(q) ?? false)
    );
  };

  const scopedEntries = (
    scope === "daily"
      ? entries.filter((e) => e.date === selectedDate)
      : entries
  ).filter(matchesSearch);

  const getStats = (cat: WorkCategory) => {
    const target =
      scope === "daily"
        ? settings.targets[cat].daily
        : settings.targets[cat].total;
    const created = scopedEntries
      .filter((e) => e.category === cat && e.kind === "created")
      .reduce((sum, e) => sum + e.count, 0);
    const posted = scopedEntries
      .filter((e) => e.category === cat && e.kind === "posted")
      .reduce((sum, e) => sum + e.count, 0);
    const ready = Math.max(0, created - posted);
    const createdPct =
      target > 0 ? Math.min(100, Math.round((created / target) * 100)) : 0;
    const postedPct =
      target > 0 ? Math.min(100, Math.round((posted / target) * 100)) : 0;
    return { target, created, posted, ready, createdPct, postedPct };
  };

  const totals = CATEGORIES.reduce(
    (acc, cat) => {
      const s = getStats(cat);
      acc.target += s.target;
      acc.created += s.created;
      acc.posted += s.posted;
      acc.ready += s.ready;
      return acc;
    },
    { target: 0, created: 0, posted: 0, ready: 0 }
  );

  // Build 7-day pill bar chart data (ending on today)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const iso = getOffsetDateISO(i - 6);
    const dayItems = entries.filter((e) => e.date === iso);
    const created = dayItems
      .filter((e) => e.kind === "created")
      .reduce((s, e) => s + e.count, 0);
    const posted = dayItems
      .filter((e) => e.kind === "posted")
      .reduce((s, e) => s + e.count, 0);
    const [, m, d] = iso.split("-").map(Number);
    const dt = new Date(2026, (m || 1) - 1, d || 1);
    const label = dt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    return { iso, label, created, posted };
  });

  const maxBarValue = Math.max(
    10,
    ...last7Days.map((d) => Math.max(d.created, d.posted))
  );

  const sortedRecent = [...scopedEntries].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  const canCreate = (cat: WorkCategory) =>
    currentUser.role === "admin" || currentUser.role === cat;
  const canPost =
    currentUser.role === "admin" || currentUser.role === "posting";

  return (
    <div className="stack-lg">
      {/* Instagram-Style Quick Action Story Strip */}
      <div className="story-strip" aria-label="Quick actions">
        {CATEGORIES.map((cat) =>
          canCreate(cat) ? (
            <button
              key={`create-${cat}`}
              type="button"
              className="story-btn"
              onClick={() => onQuickAdd("created", cat)}
            >
              <div className="story-ring">
                <div className="story-inner">
                  <CategoryIcon category={cat} size={18} />
                  <span style={{ fontSize: "0.7rem", marginTop: 1 }}>+1</span>
                </div>
              </div>
              <span className="story-label">+1 {CATEGORY_META[cat].label}</span>
            </button>
          ) : null
        )}

        {canPost &&
          CATEGORIES.map((cat) => (
            <button
              key={`post-${cat}`}
              type="button"
              className="story-btn"
              onClick={() => onQuickAdd("posted", cat)}
            >
              <div className="story-ring posting">
                <div className="story-inner">
                  <Send size={16} color="var(--posting)" />
                  <span
                    style={{
                      fontSize: "0.7rem",
                      marginTop: 1,
                      color: "var(--posting)",
                    }}
                  >
                    +1
                  </span>
                </div>
              </div>
              <span className="story-label">
                Post {CATEGORY_META[cat].label}
              </span>
            </button>
          ))}

        <button type="button" className="story-btn" onClick={onGoToAddWork}>
          <div className="story-ring">
            <div className="story-inner">
              <Plus size={20} color="var(--accent)" />
            </div>
          </div>
          <span className="story-label">Bulk Log</span>
        </button>

        {canManageTeam && (
          <button type="button" className="story-btn" onClick={onGoToTeam}>
            <div className="story-ring">
              <div className="story-inner">
                <UserPlus size={18} color="var(--accent)" />
              </div>
            </div>
            <span className="story-label">New ID/Pass</span>
          </button>
        )}
      </div>

      {/* Main Analytics Pill Bar Card (matching reference screenshot) */}
      <div className="card">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 8,
          }}
        >
          <div>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800 }}>
              Content Production vs Published
            </h2>
            <p className="form-hint">
              {scope === "daily"
                ? `Showing ${formatReadableDate(selectedDate)} summary & 7-day trend`
                : `Overall ${settings.melaName} totals & 7-day trend`}
            </p>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                fontSize: "0.78rem",
                fontWeight: 700,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  color: "var(--accent)",
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 99,
                    background: "var(--accent)",
                  }}
                />
                Created ({totals.created})
              </span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  color: "var(--pink)",
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 99,
                    background: "var(--pink)",
                  }}
                />
                Posted ({totals.posted})
              </span>
            </div>

            <div className="segmented">
              <button
                type="button"
                className={`segmented-btn ${scope === "daily" ? "active" : ""}`}
                onClick={() => setScope("daily")}
              >
                Daily
              </button>
              <button
                type="button"
                className={`segmented-btn ${scope === "overall" ? "active" : ""}`}
                onClick={() => setScope("overall")}
              >
                Overall
              </button>
            </div>
          </div>
        </div>

        {/* 7-Day Dual Pill Chart */}
        <div className="pill-chart-grid">
          {last7Days.map((day) => {
            const cHeight = Math.max(
              8,
              Math.round((day.created / maxBarValue) * 100)
            );
            const pHeight = Math.max(
              8,
              Math.round((day.posted / maxBarValue) * 100)
            );
            return (
              <div key={day.iso} className="pill-col">
                <div
                  className="pill-bars-pair"
                  title={`${day.label}: ${day.created} Created, ${day.posted} Posted`}
                >
                  <div
                    className="pill-bar created"
                    style={{ height: `${cHeight}%` }}
                  />
                  <div
                    className="pill-bar posted"
                    style={{ height: `${pHeight}%` }}
                  />
                </div>
                <span className="pill-col-label">{day.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact 4 KPI Summary */}
      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-label">Target</div>
          <div className="kpi-value">{totals.target}</div>
          <div className="kpi-hint">Video + Graphic + Reel</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Created</div>
          <div className="kpi-value" style={{ color: "var(--accent)" }}>
            {totals.created}
          </div>
          <div className="kpi-hint">
            {totals.target > 0
              ? `${Math.round((totals.created / totals.target) * 100)}% of target`
              : "Production done"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Posted Live</div>
          <div className="kpi-value" style={{ color: "var(--pink)" }}>
            {totals.posted}
          </div>
          <div className="kpi-hint">
            {totals.target > 0
              ? `${Math.round((totals.posted / totals.target) * 100)}% published`
              : "Published"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Ready to Post</div>
          <div className="kpi-value" style={{ color: "var(--posting)" }}>
            {totals.ready}
          </div>
          <div className="kpi-hint">Waiting for posting</div>
        </div>
      </div>

      {/* Category Squircle Cards + Recent Feed (2-column clean split like reference) */}
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card stack-md">
          <div>
            <h2 style={{ fontSize: "1.02rem", fontWeight: 800 }}>
              Work Channels
            </h2>
            <p className="form-hint">
              Tap +1 to log directly on any channel.
            </p>
          </div>

          <div className="stack-md">
            {CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat];
              const s = getStats(cat);
              return (
                <div key={cat} className="squircle-row">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      minWidth: 0,
                      flex: 1,
                    }}
                  >
                    <div
                      className="squircle-icon"
                      style={{ background: SQUIRCLE_GRADIENTS[cat] }}
                    >
                      <CategoryIcon category={cat} size={20} />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: "0.94rem" }}>
                        {meta.label}
                      </div>
                      <div className="form-hint mono">
                        {s.created}/{s.target} Created · {s.posted} Posted
                      </div>
                      <div className="progress-track" style={{ marginTop: 6 }}>
                        <div
                          className="progress-fill"
                          style={{
                            width: `${s.createdPct}%`,
                            background: meta.color,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    {canCreate(cat) && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onQuickAdd("created", cat)}
                        title={`Add +1 ${meta.label} Created`}
                      >
                        +1
                      </button>
                    )}
                    {canPost && (
                      <button
                        type="button"
                        className="btn btn-posting btn-sm"
                        onClick={() => onQuickAdd("posted", cat)}
                        title={`Add +1 ${meta.label} Posted`}
                      >
                        Post
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card stack-md">
          <div>
            <h2 style={{ fontSize: "1.02rem", fontWeight: 800 }}>
              Recent Activity ({sortedRecent.length})
            </h2>
            <p className="form-hint">
              {q ? `Filtered by "${searchQuery}"` : "Latest team updates"}
            </p>
          </div>

          {sortedRecent.length === 0 ? (
            <div className="empty-state">
              {q
                ? `No entries match "${searchQuery}".`
                : "No entries yet. Tap any +1 bubble above to get started!"}
            </div>
          ) : (
            <div className="feed-list">
              {sortedRecent.slice(0, 6).map((entry) => {
                const catMeta = CATEGORY_META[entry.category];
                const isPosted = entry.kind === "posted";
                const canDelete =
                  currentUser.role === "admin" ||
                  currentUser.id === entry.memberId;

                return (
                  <div key={entry.id} className="feed-item">
                    <div className="feed-left">
                      <div
                        className="feed-count-box"
                        style={{
                          background: isPosted
                            ? "var(--posting-bg)"
                            : catMeta.bg,
                          color: isPosted ? "var(--posting)" : catMeta.color,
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
                              background: isPosted
                                ? "var(--posting-bg)"
                                : catMeta.bg,
                              color: isPosted
                                ? "var(--posting)"
                                : catMeta.color,
                            }}
                          >
                            {isPosted ? "POSTED" : "CREATED"} · {catMeta.label}
                          </span>
                          <span>{entry.memberName}</span>
                          {entry.platform && <span>· {entry.platform}</span>}
                        </div>
                        {entry.postLink && (
                          <a
                            href={entry.postLink}
                            target="_blank"
                            rel="noreferrer"
                            className="form-hint"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              color: "var(--accent)",
                              marginTop: 4,
                              fontWeight: 600,
                            }}
                          >
                            View Post <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Delete entry"
                        onClick={() => onDeleteEntry(entry.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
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
