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
  CheckCircle2,
  Clock,
  AlertTriangle,
  AlertOctagon,
} from "lucide-react";
import {
  CATEGORY_META,
  MelaSettings,
  ROLE_META,
  TeamMember,
  WorkCategory,
  WorkEntry,
} from "@/types/tracker";
import {
  formatReadableDate,
  getDeadlineStatus,
  getOffsetDateISO,
} from "@/lib/storage";

interface OverviewBoardProps {
  settings: MelaSettings;
  team: TeamMember[];
  entries: WorkEntry[];
  selectedDate: string;
  searchQuery: string;
  currentUser: TeamMember;
  canManageTeam: boolean;
  onGoToAddWork: () => void;
  onGoToTeam: () => void;
  onOpenMemberLog: (member: TeamMember) => void;
  onQuickAdd: (kind: "created" | "posted", category: WorkCategory) => void;
  onDeleteEntry: (id: string) => void;
}

const CATEGORIES: WorkCategory[] = ["video", "graphic", "reel"];

const SQUIRCLE_GRADIENTS: Record<WorkCategory, string> = {
  video: "linear-gradient(135deg, #6c2bd9 0%, #8b5cf6 100%)",
  graphic: "linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)",
  reel: "linear-gradient(135deg, #ff4d82 0%, #fb7185 100%)",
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
  team,
  entries,
  selectedDate,
  searchQuery,
  currentUser,
  canManageTeam,
  onGoToAddWork,
  onGoToTeam,
  onOpenMemberLog,
  onQuickAdd,
  onDeleteEntry,
}: OverviewBoardProps) {
  const [scope, setScope] = useState<"daily" | "overall">("daily");

  const isAdmin = currentUser.role === "admin";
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

  const todayAllEntries = entries.filter((e) => e.date === selectedDate);
  const deadlineInfo = getDeadlineStatus(selectedDate, settings.dailyDeadline);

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
    const remainingToCreate = Math.max(0, target - created);
    const metAgainstTarget = Math.min(created, target);
    const ready = Math.max(0, created - posted);
    const createdPct =
      target > 0 ? Math.min(100, Math.round((created / target) * 100)) : 0;
    const postedPct =
      target > 0 ? Math.min(100, Math.round((posted / target) * 100)) : 0;
    return {
      target,
      created,
      posted,
      remainingToCreate,
      metAgainstTarget,
      ready,
      createdPct,
      postedPct,
    };
  };

  const totals = CATEGORIES.reduce(
    (acc, cat) => {
      const s = getStats(cat);
      acc.target += s.target;
      acc.created += s.created;
      acc.posted += s.posted;
      acc.remainingToCreate += s.remainingToCreate;
      acc.metAgainstTarget += s.metAgainstTarget;
      acc.ready += s.ready;
      return acc;
    },
    {
      target: 0,
      created: 0,
      posted: 0,
      remainingToCreate: 0,
      metAgainstTarget: 0,
      ready: 0,
    }
  );

  const trueTargetPct =
    totals.target > 0
      ? Math.round((totals.metAgainstTarget / totals.target) * 100)
      : 100;

  // Per-member task breakdown for selected date
  const allMemberTaskRows = team
    .filter((m) => m.active && m.role !== "admin")
    .map((member) => {
      const mTodayEntries = todayAllEntries.filter(
        (e) => e.memberId === member.id
      );
      const doneToday = mTodayEntries.reduce((s, e) => s + e.count, 0);
      const assigned =
        member.dailyTarget && member.dailyTarget > 0
          ? member.dailyTarget
          : member.role === "posting"
          ? settings.targets.video.daily +
            settings.targets.graphic.daily +
            settings.targets.reel.daily
          : member.role === "video" ||
            member.role === "graphic" ||
            member.role === "reel"
          ? settings.targets[member.role].daily
          : 0;
      const remaining = Math.max(0, assigned - doneToday);
      const pct =
        assigned > 0
          ? Math.min(100, Math.round((doneToday / assigned) * 100))
          : 0;
      return { member, assigned, doneToday, remaining, pct };
    });

  const memberTaskRows = allMemberTaskRows.filter(({ member }) =>
    q
      ? member.name.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q) ||
        member.loginId.toLowerCase().includes(q)
      : true
  );

  const pendingMembers = allMemberTaskRows.filter((r) => r.remaining > 0);
  const myTaskRow = allMemberTaskRows.find(
    (r) => r.member.id === currentUser.id
  );

  // Build 7-day pill bar chart data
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

  // Determine Banner State (for Team Member OR Admin)
  const renderDeadlineBanner = () => {
    // 1. Logged-in Team Member Banner (their own target status)
    if (!isAdmin && myTaskRow) {
      if (myTaskRow.remaining === 0 && myTaskRow.assigned > 0) {
        return (
          <div className="deadline-banner success" role="status">
            <div className="deadline-banner-left">
              <div className="deadline-icon-box">
                <CheckCircle2 size={20} color="#059669" />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: "0.94rem" }}>
                  Daily Target Achieved!
                </div>
                <div style={{ fontSize: "0.82rem", opacity: 0.9 }}>
                  Great work, {currentUser.name} — you completed{" "}
                  <strong className="mono">
                    {myTaskRow.doneToday}/{myTaskRow.assigned}
                  </strong>{" "}
                  assigned tasks for {formatReadableDate(selectedDate)}.
                </div>
              </div>
            </div>
          </div>
        );
      }

      if (myTaskRow.remaining > 0) {
        const isErr = deadlineInfo.isOverdue;
        return (
          <div
            className={`deadline-banner ${isErr ? "error" : "warning"}`}
            role="alert"
          >
            <div className="deadline-banner-left">
              <div className="deadline-icon-box">
                {isErr ? (
                  <AlertOctagon size={20} color="#dc2626" />
                ) : (
                  <AlertTriangle size={20} color="#d97706" />
                )}
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
                  {isErr
                    ? `Target Not Achieved — Deadline Missed (${myTaskRow.remaining} Left)`
                    : `Daily Target Pending — ${myTaskRow.remaining} Tasks Remaining`}
                </div>
                <div style={{ fontSize: "0.82rem", opacity: 0.92 }}>
                  You have completed{" "}
                  <strong className="mono">
                    {myTaskRow.doneToday}/{myTaskRow.assigned}
                  </strong>{" "}
                  tasks. {deadlineInfo.timeRemainingLabel}.
                </div>
              </div>
            </div>

            <button
              type="button"
              className={
                currentUser.role === "posting"
                  ? "btn btn-posting btn-sm"
                  : "btn btn-primary btn-sm"
              }
              onClick={onGoToAddWork}
            >
              <Plus size={14} /> Log Now
            </button>
          </div>
        );
      }
    }

    // 2. Admin Banner (shows all unmet team targets & missed deadlines)
    if (isAdmin) {
      if (pendingMembers.length === 0) {
        return (
          <div className="deadline-banner success" role="status">
            <div className="deadline-banner-left">
              <div className="deadline-icon-box">
                <CheckCircle2 size={20} color="#059669" />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: "0.94rem" }}>
                  All Daily Team Targets Achieved!
                </div>
                <div style={{ fontSize: "0.82rem", opacity: 0.9 }}>
                  Every team member has completed their assigned tasks for{" "}
                  {formatReadableDate(selectedDate)}.
                </div>
              </div>
            </div>
          </div>
        );
      }

      const isErr = deadlineInfo.isOverdue;
      const summaryNames = pendingMembers
        .map((r) => `${r.member.name.split(" ")[0]} (${r.remaining} left)`)
        .join(" · ");

      return (
        <div
          className={`deadline-banner ${isErr ? "error" : "warning"}`}
          role="alert"
        >
          <div className="deadline-banner-left">
            <div className="deadline-icon-box">
              {isErr ? (
                <AlertOctagon size={20} color="#dc2626" />
              ) : (
                <AlertTriangle size={20} color="#d97706" />
              )}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
                {isErr
                  ? `Deadline Missed Error — ${pendingMembers.length} Team Members Behind Target`
                  : `Target Alert — ${pendingMembers.length} Team Members Still Have Pending Work`}
              </div>
              <div style={{ fontSize: "0.82rem", opacity: 0.92, marginTop: 2 }}>
                <strong>Pending:</strong> {summaryNames} —{" "}
                {deadlineInfo.timeRemainingLabel}.
              </div>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="stack-lg">
      {/* Deadline & Unmet Target Alert Banner (Team & Admin) */}
      {renderDeadlineBanner()}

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

      {/* Top 4 Glass KPI Summary — Accurate Target Progress */}
      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>{scope === "daily" ? "Today's Target" : "Total Target"}</span>
          </div>
          <div className="kpi-value">{totals.target}</div>
          <div className="kpi-hint">
            Due {deadlineInfo.formattedDeadline} · Video + Graphic + Reel
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Created</span>
          </div>
          <div className="kpi-value" style={{ color: "var(--accent)" }}>
            {totals.created}
          </div>
          <div className="kpi-hint">
            {totals.remainingToCreate === 0
              ? "100% of target met"
              : `${trueTargetPct}% of target met`}
          </div>
        </div>
        <div
          className={`kpi-card ${
            totals.remainingToCreate > 0 && deadlineInfo.isOverdue
              ? "error-tint"
              : ""
          }`}
        >
          <div className="kpi-label">
            <span>Remaining Today</span>
            <Clock
              size={14}
              color={
                totals.remainingToCreate > 0 ? "var(--danger)" : "var(--posting)"
              }
            />
          </div>
          <div
            className="kpi-value"
            style={{
              color:
                totals.remainingToCreate > 0 ? "var(--danger)" : "var(--posting)",
            }}
          >
            {totals.remainingToCreate}
          </div>
          <div className="kpi-hint">
            {totals.remainingToCreate === 0
              ? "Target achieved!"
              : deadlineInfo.isOverdue
              ? "Overdue — target missed"
              : "Still left to create"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Posted Live</span>
          </div>
          <div className="kpi-value" style={{ color: "var(--posting)" }}>
            {totals.posted}
          </div>
          <div className="kpi-hint">
            Ready to post: <strong className="mono">{totals.ready}</strong>
          </div>
        </div>
      </div>

      {/* TEAM TASK BOARD: Assigned vs Done vs Remaining Today */}
      <div className="card stack-md">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2 style={{ fontSize: "1.06rem", fontWeight: 800 }}>
              Team Task Status — Assigned vs Remaining Today (
              {formatReadableDate(selectedDate)})
            </h2>
            <p className="form-hint">
              {isAdmin
                ? "Click Log Work on any member to log entries inside their account. Overdue or unmet targets are flagged automatically."
                : "Live daily task target, completed count, and remaining count for each team member."}
            </p>
          </div>
          {canManageTeam && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onGoToTeam}
            >
              <UserPlus size={14} /> Manage Team & Targets
            </button>
          )}
        </div>

        <div className="member-task-grid">
          {memberTaskRows.map(
            ({ member, assigned, doneToday, remaining, pct }) => {
              const rMeta = ROLE_META[member.role];
              const isDone = assigned > 0 && remaining === 0;
              const isOverdueCard = remaining > 0 && deadlineInfo.isOverdue;

              return (
                <div
                  key={member.id}
                  className={`member-task-card ${isOverdueCard ? "overdue" : ""}`}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
                        {member.name}
                      </div>
                      <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                        <span
                          className="pill"
                          style={{
                            background: rMeta.bg,
                            color: rMeta.color,
                          }}
                        >
                          {rMeta.label}
                        </span>
                        {isOverdueCard && (
                          <span
                            className="pill"
                            style={{
                              background: "var(--danger-bg)",
                              color: "var(--danger)",
                            }}
                          >
                            <AlertOctagon size={11} /> Target Missed
                          </span>
                        )}
                      </div>
                    </div>

                    {isAdmin && (
                      <button
                        type="button"
                        className={
                          member.role === "posting"
                            ? "btn btn-posting btn-sm"
                            : "btn btn-primary btn-sm"
                        }
                        onClick={() => onOpenMemberLog(member)}
                      >
                        <Plus size={14} /> Log Work
                      </button>
                    )}
                  </div>

                  <div className="member-stats-strip">
                    <div>
                      <div
                        className="mono"
                        style={{ fontWeight: 800, fontSize: "1.1rem" }}
                      >
                        {assigned}
                      </div>
                      <div className="form-hint">Assigned</div>
                    </div>
                    <div>
                      <div
                        className="mono"
                        style={{
                          fontWeight: 800,
                          fontSize: "1.1rem",
                          color: "var(--accent)",
                        }}
                      >
                        {doneToday}
                      </div>
                      <div className="form-hint">
                        {member.role === "posting" ? "Posted" : "Done"}
                      </div>
                    </div>
                    <div>
                      <div
                        className="mono"
                        style={{
                          fontWeight: 800,
                          fontSize: "1.1rem",
                          color: isDone
                            ? "var(--posting)"
                            : isOverdueCard
                            ? "var(--danger)"
                            : "var(--pink)",
                        }}
                      >
                        {remaining}
                      </div>
                      <div className="form-hint">Remaining</div>
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        marginBottom: 5,
                      }}
                    >
                      <span
                        style={{
                          color: isDone
                            ? "var(--posting)"
                            : isOverdueCard
                            ? "var(--danger)"
                            : "var(--text-secondary)",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        {isDone ? (
                          <>
                            <CheckCircle2 size={13} /> Daily Goal Completed
                          </>
                        ) : isOverdueCard ? (
                          <>
                            <AlertTriangle size={13} /> {remaining} overdue
                          </>
                        ) : (
                          `${remaining} left before ${deadlineInfo.formattedDeadline}`
                        )}
                      </span>
                      <span className="mono">{pct}%</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          background: isDone
                            ? "var(--posting)"
                            : isOverdueCard
                            ? "var(--danger)"
                            : rMeta.color,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            }
          )}
        </div>
      </div>

      {/* Main Glassmorphism Pill Bar Chart Card */}
      <div className="card">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 14,
          }}
        >
          <div>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800 }}>
              Content Production vs Published
            </h2>
            <p className="form-hint">
              {scope === "daily"
                ? `7-day glass trend & ${formatReadableDate(selectedDate)} totals`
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

        {/* Frosted Glass Chart Stage with Capsule Tracks & Value Pills */}
        <div className="pill-chart-stage">
          <div className="pill-chart-grid">
            {last7Days.map((day) => {
              const cHeight = Math.max(
                10,
                Math.round((day.created / maxBarValue) * 100)
              );
              const pHeight = Math.max(
                10,
                Math.round((day.posted / maxBarValue) * 100)
              );
              return (
                <div key={day.iso} className="pill-col">
                  <span className="pill-col-values">
                    {day.created}/{day.posted}
                  </span>
                  <div
                    className="pill-bars-pair"
                    title={`${day.label}: ${day.created} Created, ${day.posted} Posted`}
                  >
                    <div className="pill-bar-track">
                      <div
                        className="pill-bar created"
                        style={{ height: `${cHeight}%` }}
                      />
                    </div>
                    <div className="pill-bar-track">
                      <div
                        className="pill-bar posted"
                        style={{ height: `${pHeight}%` }}
                      />
                    </div>
                  </div>
                  <span className="pill-col-label">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Squircle Cards + Recent Feed */}
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card stack-md">
          <div>
            <h2 style={{ fontSize: "1.02rem", fontWeight: 800 }}>
              Work Channels (Target & Remaining)
            </h2>
            <p className="form-hint">
              Tap +1 to log directly on any channel.
            </p>
          </div>

          <div className="stack-md">
            {CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat];
              const s = getStats(cat);
              const isMissed =
                s.remainingToCreate > 0 && deadlineInfo.isOverdue;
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
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        <span style={{ fontWeight: 800, fontSize: "0.94rem" }}>
                          {meta.label}
                        </span>
                        <span
                          className="pill"
                          style={{
                            background: isMissed
                              ? "var(--danger-bg)"
                              : s.remainingToCreate > 0
                              ? "var(--pink-soft)"
                              : "var(--posting-bg)",
                            color: isMissed
                              ? "var(--danger)"
                              : s.remainingToCreate > 0
                              ? "var(--pink)"
                              : "var(--posting)",
                          }}
                        >
                          {isMissed
                            ? `Overdue: ${s.remainingToCreate} Left`
                            : s.remainingToCreate > 0
                            ? `${s.remainingToCreate} Left`
                            : "Done"}
                        </span>
                      </div>
                      <div className="form-hint mono" style={{ marginTop: 2 }}>
                        {s.created}/{s.target} Created · {s.posted} Posted
                      </div>
                      <div className="progress-track" style={{ marginTop: 6 }}>
                        <div
                          className="progress-fill"
                          style={{
                            width: `${s.createdPct}%`,
                            background: isMissed ? "var(--danger)" : meta.color,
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
