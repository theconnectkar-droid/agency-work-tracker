"use client";

import React, { useState } from "react";
import {
  Video,
  Image as ImageIcon,
  Clapperboard,
  Send,
  Target,
  CheckCircle2,
  Clock,
  Trash2,
  Plus,
  UserPlus,
  ExternalLink,
} from "lucide-react";
import {
  CATEGORY_META,
  MelaSettings,
  ROLE_META,
  TeamMember,
  WorkCategory,
  WorkEntry,
} from "@/types/tracker";
import { formatReadableDate } from "@/lib/storage";

interface OverviewBoardProps {
  settings: MelaSettings;
  team: TeamMember[];
  entries: WorkEntry[];
  selectedDate: string;
  currentUser: TeamMember;
  canManageTeam: boolean;
  onGoToAddWork: () => void;
  onGoToTeam: () => void;
  onQuickAdd: (kind: "created" | "posted", category: WorkCategory) => void;
  onDeleteEntry: (id: string) => void;
}

const CATEGORIES: WorkCategory[] = ["video", "graphic", "reel"];

function CategoryIcon({
  category,
  size = 20,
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
  team,
  entries,
  selectedDate,
  currentUser,
  canManageTeam,
  onGoToAddWork,
  onGoToTeam,
  onQuickAdd,
  onDeleteEntry,
}: OverviewBoardProps) {
  const [scope, setScope] = useState<"daily" | "overall">("daily");

  const scopedEntries =
    scope === "daily"
      ? entries.filter((e) => e.date === selectedDate)
      : entries;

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
    const readyToPost = Math.max(0, created - posted);
    const createdPct =
      target > 0 ? Math.min(100, Math.round((created / target) * 100)) : 0;
    const postedPct =
      target > 0 ? Math.min(100, Math.round((posted / target) * 100)) : 0;
    return { target, created, posted, readyToPost, createdPct, postedPct };
  };

  const totals = CATEGORIES.reduce(
    (acc, cat) => {
      const s = getStats(cat);
      acc.target += s.target;
      acc.created += s.created;
      acc.posted += s.posted;
      acc.readyToPost += s.readyToPost;
      return acc;
    },
    { target: 0, created: 0, posted: 0, readyToPost: 0 }
  );

  const teamStats = team
    .filter((m) => m.active)
    .map((member) => {
      const memberEntries = scopedEntries.filter(
        (e) => e.memberId === member.id
      );
      const totalCreated = memberEntries
        .filter((e) => e.kind === "created")
        .reduce((s, e) => s + e.count, 0);
      const totalPosted = memberEntries
        .filter((e) => e.kind === "posted")
        .reduce((s, e) => s + e.count, 0);
      return { member, totalCreated, totalPosted };
    });

  const sortedRecent = [...scopedEntries].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  return (
    <div className="stack-lg">
      {/* Header Row */}
      <div className="section-header">
        <div>
          <h1 className="section-title">
            {scope === "daily"
              ? `Today's Overview (${formatReadableDate(selectedDate)})`
              : `${settings.melaName} — Overall Progress`}
          </h1>
          <p className="section-sub">
            Live summary of Targets, Created work, and Published posts.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <div className="segmented" role="tablist" aria-label="View scope">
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
              Overall Event
            </button>
          </div>

          {canManageTeam && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onGoToTeam}
            >
              <UserPlus size={16} />
              Create Team ID/Pass
            </button>
          )}

          <button
            type="button"
            className={
              currentUser.role === "posting"
                ? "btn btn-posting"
                : "btn btn-primary"
            }
            onClick={onGoToAddWork}
          >
            <Plus size={16} />
            {currentUser.role === "posting" ? "Log Posted" : "Log Work"}
          </button>
        </div>
      </div>

      {/* Top 4 KPIs */}
      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Total Target</span>
            <Target size={16} color="var(--accent)" />
          </div>
          <div className="kpi-value">{totals.target}</div>
          <div className="kpi-hint">Video + Graphic + Reel</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Total Created</span>
            <CheckCircle2 size={16} color="var(--video)" />
          </div>
          <div className="kpi-value" style={{ color: "var(--video)" }}>
            {totals.created}
          </div>
          <div className="kpi-hint">
            {totals.target > 0
              ? `${Math.round((totals.created / totals.target) * 100)}% of target ready`
              : "Completed by team"}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Total Posted</span>
            <Send size={16} color="var(--posting)" />
          </div>
          <div className="kpi-value" style={{ color: "var(--posting)" }}>
            {totals.posted}
          </div>
          <div className="kpi-hint">
            {totals.target > 0
              ? `${Math.round((totals.posted / totals.target) * 100)}% published live`
              : "Published live"}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Ready to Post</span>
            <Clock size={16} color="var(--graphic)" />
          </div>
          <div className="kpi-value" style={{ color: "var(--graphic)" }}>
            {totals.readyToPost}
          </div>
          <div className="kpi-hint">Created and waiting to be posted</div>
        </div>
      </div>

      {/* 3 Category Cards with 1-Tap Quick Add */}
      <div className="grid-3">
        {CATEGORIES.map((cat) => {
          const meta = CATEGORY_META[cat];
          const stats = getStats(cat);
          const canQuickCreate =
            currentUser.role === "admin" || currentUser.role === cat;
          const canQuickPost =
            currentUser.role === "admin" || currentUser.role === "posting";

          return (
            <div key={cat} className="cat-card">
              <div className="cat-header">
                <div className="cat-title-wrap">
                  <div
                    className="cat-icon-box"
                    style={{
                      background: meta.bg,
                      color: meta.color,
                      border: `1px solid ${meta.border}`,
                    }}
                  >
                    <CategoryIcon category={cat} size={20} />
                  </div>
                  <div>
                    <div className="cat-name">{meta.label}</div>
                    <div className="cat-hindi">{meta.subtitle}</div>
                  </div>
                </div>
                <span className="ready-badge">
                  Pending: <strong className="mono">{stats.readyToPost}</strong>
                </span>
              </div>

              <div className="cat-metrics-row">
                <div className="cat-metric">
                  <div className="cat-metric-num">{stats.target}</div>
                  <div className="cat-metric-lbl">Target</div>
                </div>
                <div className="cat-metric">
                  <div className="cat-metric-num" style={{ color: meta.color }}>
                    {stats.created}
                  </div>
                  <div className="cat-metric-lbl">Created</div>
                </div>
                <div className="cat-metric">
                  <div
                    className="cat-metric-num"
                    style={{ color: "var(--posting)" }}
                  >
                    {stats.posted}
                  </div>
                  <div className="cat-metric-lbl">Posted</div>
                </div>
              </div>

              <div className="progress-block">
                <div className="progress-row">
                  <span>Created</span>
                  <span className="mono">{stats.createdPct}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${stats.createdPct}%`,
                      background: meta.color,
                    }}
                  />
                </div>
              </div>

              <div className="progress-block">
                <div className="progress-row">
                  <span>Posted</span>
                  <span className="mono" style={{ color: "var(--posting)" }}>
                    {stats.postedPct}%
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${stats.postedPct}%`,
                      background: "var(--posting)",
                    }}
                  />
                </div>
              </div>

              {(canQuickCreate || canQuickPost) && (
                <div style={{ display: "flex", gap: 8, paddingTop: 4 }}>
                  {canQuickCreate && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => onQuickAdd("created", cat)}
                    >
                      +1 {meta.label} Created
                    </button>
                  )}
                  {canQuickPost && (
                    <button
                      type="button"
                      className="btn btn-posting btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => onQuickAdd("posted", cat)}
                    >
                      +1 Posted
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Team Contribution + Recent Entries */}
      <div className="grid-2">
        <div className="card">
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800 }}>
              Team Performance ({scope === "daily" ? "Daily" : "Overall"})
            </h2>
            <p className="form-hint">
              Items created and published by each team member.
            </p>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Role</th>
                  <th>Created</th>
                  <th>Posted</th>
                </tr>
              </thead>
              <tbody>
                {teamStats.map(({ member, totalCreated, totalPosted }) => {
                  const roleMeta = ROLE_META[member.role];
                  return (
                    <tr key={member.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{member.name}</div>
                        <div className="form-hint mono">@{member.loginId}</div>
                      </td>
                      <td>
                        <span
                          className="pill"
                          style={{
                            color: roleMeta.color,
                            background: roleMeta.bg,
                          }}
                        >
                          {roleMeta.shortLabel}
                        </span>
                      </td>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        {totalCreated}
                      </td>
                      <td
                        className="mono"
                        style={{ fontWeight: 700, color: "var(--posting)" }}
                      >
                        {totalPosted}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800 }}>
              Recent Activity ({sortedRecent.length})
            </h2>
            <p className="form-hint">Latest production and posting entries.</p>
          </div>

          {sortedRecent.length === 0 ? (
            <div className="empty-state">
              No entries yet. Tap any +1 button above or click Log Work to add
              an entry.
            </div>
          ) : (
            <div className="feed-list">
              {sortedRecent.slice(0, 8).map((entry) => {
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
                              color: "var(--posting)",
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
