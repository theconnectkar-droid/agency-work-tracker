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
  getMonthInfo,
  getWeekRange,
} from "@/lib/storage";

type TrackerScope = "daily" | "weekly" | "monthly" | "overall";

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
  const [scope, setScope] = useState<TrackerScope>("daily");

  const isAdmin = currentUser.role === "admin";
  const q = searchQuery.trim().toLowerCase();

  const weekInfo = getWeekRange(selectedDate);
  const monthInfo = getMonthInfo(selectedDate);
  const deadlineInfo = getDeadlineStatus(selectedDate, settings.dailyDeadline);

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

  const inScope = (e: WorkEntry) => {
    if (scope === "daily") return e.date === selectedDate;
    if (scope === "weekly")
      return e.date >= weekInfo.start && e.date <= weekInfo.end;
    if (scope === "monthly") return e.date.startsWith(monthInfo.prefix);
    return true;
  };

  const scopedAllEntries = entries.filter(inScope);
  const scopedEntries = scopedAllEntries.filter(matchesSearch);

  const scopeLabel =
    scope === "daily"
      ? formatReadableDate(selectedDate)
      : scope === "weekly"
      ? `Week (${weekInfo.label})`
      : scope === "monthly"
      ? monthInfo.label
      : "All Time";

  const scopeShort =
    scope === "daily"
      ? "Today"
      : scope === "weekly"
      ? "This Week"
      : scope === "monthly"
      ? "This Month"
      : "All Time";

  const getCategoryTarget = (cat: WorkCategory) => {
    const t = settings.targets[cat];
    if (scope === "daily") return t.daily;
    if (scope === "weekly") return t.weekly ?? t.daily * 6;
    if (scope === "monthly") return t.monthly ?? t.daily * 25;
    return t.total;
  };

  const getStats = (cat: WorkCategory) => {
    const target = getCategoryTarget(cat);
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

  // Per-member task breakdown scaled for Daily / Weekly / Monthly / All Time
  const scopeMultiplier =
    scope === "daily" ? 1 : scope === "weekly" ? 6 : scope === "monthly" ? 25 : 60;

  const allMemberTaskRows = team
    .filter((m) => m.active && m.role !== "admin")
    .map((member) => {
      const mScopedEntries = scopedAllEntries.filter(
        (e) => e.memberId === member.id
      );
      const doneCount = mScopedEntries.reduce((s, e) => s + e.count, 0);
      const baseDaily =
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
      const assigned = baseDaily * scopeMultiplier;
      const remaining = Math.max(0, assigned - doneCount);
      const pct =
        assigned > 0
          ? Math.min(100, Math.round((doneCount / assigned) * 100))
          : 0;
      return { member, assigned, doneCount, remaining, pct };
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

  // Dynamic Chart Buckets based on active scope
  const chartBuckets = (() => {
    if (scope === "monthly") {
      // 4 Weeks of the selected month
      const ranges = [
        { label: "Week 1", startDay: 1, endDay: 7 },
        { label: "Week 2", startDay: 8, endDay: 14 },
        { label: "Week 3", startDay: 15, endDay: 21 },
        { label: "Week 4", startDay: 22, endDay: monthInfo.daysInMonth },
      ];
      return ranges.map((r) => {
        const sISO = `${monthInfo.prefix}-${String(r.startDay).padStart(2, "0")}`;
        const eISO = `${monthInfo.prefix}-${String(r.endDay).padStart(2, "0")}`;
        const items = entries.filter((e) => e.date >= sISO && e.date <= eISO);
        return {
          key: r.label,
          label: r.label,
          created: items
            .filter((e) => e.kind === "created")
            .reduce((s, e) => s + e.count, 0),
          posted: items
            .filter((e) => e.kind === "posted")
            .reduce((s, e) => s + e.count, 0),
        };
      });
    }

    if (scope === "overall") {
      // Last 6 Months ending on selected month
      return Array.from({ length: 6 }, (_, i) => {
        const dt = new Date(
          monthInfo.year,
          monthInfo.monthIndex - (5 - i),
          1
        );
        const pref = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(
          2,
          "0"
        )}`;
        const lbl = dt.toLocaleDateString("en-US", { month: "short" });
        const items = entries.filter((e) => e.date.startsWith(pref));
        return {
          key: pref,
          label: lbl,
          created: items
            .filter((e) => e.kind === "created")
            .reduce((s, e) => s + e.count, 0),
          posted: items
            .filter((e) => e.kind === "posted")
            .reduce((s, e) => s + e.count, 0),
        };
      });
    }

    // Daily / Weekly: Mon..Sun of selected week
    const [sy, sm, sd] = weekInfo.start.split("-").map(Number);
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(sy, (sm || 1) - 1, (sd || 1) + i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(dt.getDate()).padStart(2, "0")}`;
      const dayItems = entries.filter((e) => e.date === iso);
      const label = dt.toLocaleDateString("en-US", {
        weekday: "short",
      });
      return {
        key: iso,
        label,
        created: dayItems
          .filter((e) => e.kind === "created")
          .reduce((s, e) => s + e.count, 0),
        posted: dayItems
          .filter((e) => e.kind === "posted")
          .reduce((s, e) => s + e.count, 0),
      };
    });
  })();

  const maxBarValue = Math.max(
    10,
    ...chartBuckets.map((d) => Math.max(d.created, d.posted))
  );

  const sortedRecent = [...scopedEntries].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  const canCreate = (cat: WorkCategory) =>
    currentUser.role === "admin" || currentUser.role === cat;
  const canPost =
    currentUser.role === "admin" || currentUser.role === "posting";

  const isDailyOverdue = scope === "daily" && deadlineInfo.isOverdue;

  const renderDeadlineBanner = () => {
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
                  {scopeShort} Target Achieved!
                </div>
                <div style={{ fontSize: "0.82rem", opacity: 0.9 }}>
                  Great work, {currentUser.name} — you completed{" "}
                  <strong className="mono">
                    {myTaskRow.doneCount}/{myTaskRow.assigned}
                  </strong>{" "}
                  assigned tasks for {scopeLabel}.
                </div>
              </div>
            </div>
          </div>
        );
      }

      if (myTaskRow.remaining > 0) {
        const isErr = isDailyOverdue;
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
                    : `${scopeShort} Target Pending — ${myTaskRow.remaining} Tasks Remaining`}
                </div>
                <div style={{ fontSize: "0.82rem", opacity: 0.92 }}>
                  Completed{" "}
                  <strong className="mono">
                    {myTaskRow.doneCount}/{myTaskRow.assigned}
                  </strong>{" "}
                  for {scopeLabel}.{" "}
                  {scope === "daily" ? deadlineInfo.timeRemainingLabel : ""}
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
                  All {scopeShort} Team Targets Achieved!
                </div>
                <div style={{ fontSize: "0.82rem", opacity: 0.9 }}>
                  Every team member completed their assigned tasks for{" "}
                  {scopeLabel}.
                </div>
              </div>
            </div>
          </div>
        );
      }

      const isErr = isDailyOverdue;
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
                  : `${scopeShort} Target Alert — ${pendingMembers.length} Team Members Have Pending Work`}
              </div>
              <div style={{ fontSize: "0.82rem", opacity: 0.92, marginTop: 2 }}>
                <strong>Pending:</strong> {summaryNames}
                {scope === "daily"
                  ? ` — ${deadlineInfo.timeRemainingLabel}.`
                  : ` (${scopeLabel}).`}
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
      {/* Period Switcher Bar: Daily / Weekly / Monthly / All Time */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div className="segmented" role="tablist" aria-label="Time period">
          {(["daily", "weekly", "monthly", "overall"] as TrackerScope[]).map(
            (s) => (
              <button
                key={s}
                type="button"
                className={`segmented-btn ${scope === s ? "active" : ""}`}
                onClick={() => setScope(s)}
              >
                {s === "daily"
                  ? "Daily"
                  : s === "weekly"
                  ? "Weekly"
                  : s === "monthly"
                  ? "Monthly"
                  : "All Time"}
              </button>
            )
          )}
        </div>

        <span
          className="pill mono"
          style={{
            background: "rgba(255,255,255,0.65)",
            border: "1px solid rgba(255,255,255,0.85)",
            color: "var(--text-secondary)",
            padding: "5px 12px",
          }}
        >
          {scopeLabel}
        </span>
      </div>

      {/* Deadline & Unmet Target Alert Banner */}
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

      {/* Top 4 Glass KPI Summary */}
      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>{scopeShort} Target</span>
          </div>
          <div className="kpi-value">{totals.target}</div>
          <div className="kpi-hint">
            {scope === "daily"
              ? `Due ${deadlineInfo.formattedDeadline} · Video + Graphic + Reel`
              : `${scopeLabel} goal`}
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
            totals.remainingToCreate > 0 && isDailyOverdue ? "error-tint" : ""
          }`}
        >
          <div className="kpi-label">
            <span>Remaining ({scopeShort})</span>
            <Clock
              size={14}
              color={
                totals.remainingToCreate > 0
                  ? "var(--danger)"
                  : "var(--posting)"
              }
            />
          </div>
          <div
            className="kpi-value"
            style={{
              color:
                totals.remainingToCreate > 0
                  ? "var(--danger)"
                  : "var(--posting)",
            }}
          >
            {totals.remainingToCreate}
          </div>
          <div className="kpi-hint">
            {totals.remainingToCreate === 0
              ? "Target achieved!"
              : isDailyOverdue
              ? "Overdue — target missed"
              : `Still left for ${scopeShort.toLowerCase()}`}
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

      {/* TEAM TASK BOARD */}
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
              Team Task Status — {scopeLabel}
            </h2>
            <p className="form-hint">
              {isAdmin
                ? "Click Log Work on any member to enter updates inside their account."
                : "Assigned target, completed count, and remaining count for each team member."}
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
            ({ member, assigned, doneCount, remaining, pct }) => {
              const rMeta = ROLE_META[member.role];
              const isDone = assigned > 0 && remaining === 0;
              const isOverdueCard = remaining > 0 && isDailyOverdue;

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
                      <div
                        style={{
                          display: "flex",
                          gap: 6,
                          marginTop: 4,
                          flexWrap: "wrap",
                        }}
                      >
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
                        {doneCount}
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
                            <CheckCircle2 size={13} /> {scopeShort} Goal Completed
                          </>
                        ) : isOverdueCard ? (
                          <>
                            <AlertTriangle size={13} /> {remaining} overdue
                          </>
                        ) : (
                          `${remaining} left (${scopeShort.toLowerCase()})`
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
              {scope === "monthly"
                ? `Weekly breakdown for ${monthInfo.label}`
                : scope === "overall"
                ? "Last 6 months agency performance"
                : `Daily breakdown for week ${weekInfo.label}`}
            </p>
          </div>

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
        </div>

        <div className="pill-chart-stage">
          <div
            className="pill-chart-grid"
            style={{
              gridTemplateColumns: `repeat(${chartBuckets.length}, minmax(0, 1fr))`,
            }}
          >
            {chartBuckets.map((bucket) => {
              const cHeight = Math.max(
                10,
                Math.round((bucket.created / maxBarValue) * 100)
              );
              const pHeight = Math.max(
                10,
                Math.round((bucket.posted / maxBarValue) * 100)
              );
              return (
                <div key={bucket.key} className="pill-col">
                  <span className="pill-col-values">
                    {bucket.created}/{bucket.posted}
                  </span>
                  <div
                    className="pill-bars-pair"
                    title={`${bucket.label}: ${bucket.created} Created, ${bucket.posted} Posted`}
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
                  <span className="pill-col-label">{bucket.label}</span>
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
              Work Channels ({scopeShort})
            </h2>
            <p className="form-hint">
              Tap +1 to log directly on any channel.
            </p>
          </div>

          <div className="stack-md">
            {CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat];
              const s = getStats(cat);
              const isMissed = s.remainingToCreate > 0 && isDailyOverdue;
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
              {q ? `Filtered by "${searchQuery}"` : `Updates for ${scopeLabel}`}
            </p>
          </div>

          {sortedRecent.length === 0 ? (
            <div className="empty-state">
              {q
                ? `No entries match "${searchQuery}".`
                : `No entries yet for ${scopeShort.toLowerCase()}.`}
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
