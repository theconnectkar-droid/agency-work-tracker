"use client";

import React, { useState } from "react";
import {
  Video,
  Image as ImageIcon,
  Clapperboard,
  Megaphone,
  Layers,
  Send,
  UserPlus,
  Trash2,
  ExternalLink,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  AlertOctagon,
  MessageCircle,
  Check,
  RotateCcw,
  Coffee,
  Briefcase,
  Target,
} from "lucide-react";
import {
  ADMIN_PERMISSIONS,
  ApprovalStatus,
  AssignedTarget,
  ClientItem,
  CustomTodo,
  DEFAULT_MEMBER_PERMISSIONS,
  MelaSettings,
  ROLE_META,
  TeamMember,
  WorkCategory,
  WorkEntry,
  getCategoryMeta,
} from "@/types/tracker";
import {
  formatReadableDate,
  getDeadlineStatus,
  getMonthInfo,
  getWeekRange,
} from "@/lib/storage";
import TeamTodoBoard, { ToggleSlotPayload } from "./TeamTodoBoard";

type TrackerScope = "daily" | "weekly" | "monthly" | "overall";

interface OverviewBoardProps {
  settings: MelaSettings;
  clients: ClientItem[];
  team: TeamMember[];
  entries: WorkEntry[];
  assignedTargets: AssignedTarget[];
  todos: CustomTodo[];
  checkedSlots: Record<string, number[]>;
  leaveDates: Record<string, string[]>;
  selectedDate: string;
  searchQuery: string;
  currentUser: TeamMember;
  canManageTeam: boolean;
  onGoToAddWork: () => void;
  onGoToTeam: () => void;
  onGoToTargets: () => void;
  onOpenMemberLog: (member: TeamMember) => void;
  onToggleLeave: (memberId: string, date: string) => void;
  onUpdateApproval: (entryId: string, status: ApprovalStatus) => void;
  onQuickAdd: (
    kind: "created" | "posted",
    category: WorkCategory,
    clientIdOverride?: string,
    memberIdOverride?: string
  ) => void;
  onToggleTargetSlot: (payload: ToggleSlotPayload) => void;
  onAddTodo: (title: string) => void;
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
  onDeleteEntry: (id: string) => void;
}

function CategoryIcon({
  categoryId,
  size = 19,
}: {
  categoryId: string;
  size?: number;
}) {
  if (categoryId === "video") return <Video size={size} />;
  if (categoryId === "graphic") return <ImageIcon size={size} />;
  if (categoryId === "reel") return <Clapperboard size={size} />;
  if (categoryId === "ads") return <Megaphone size={size} />;
  return <Layers size={size} />;
}

export default function OverviewBoard({
  settings,
  clients,
  team,
  entries,
  assignedTargets,
  todos,
  checkedSlots,
  leaveDates,
  selectedDate,
  searchQuery,
  currentUser,
  canManageTeam,
  onGoToAddWork,
  onGoToTeam,
  onGoToTargets,
  onOpenMemberLog,
  onToggleLeave,
  onUpdateApproval,
  onQuickAdd,
  onToggleTargetSlot,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo,
  onDeleteEntry,
}: OverviewBoardProps) {
  const [scope, setScope] = useState<TrackerScope>("daily");
  const [clientFilter, setClientFilter] = useState<string>("all");

  const isAdmin = currentUser.role === "admin";
  const perms = isAdmin
    ? ADMIN_PERMISSIONS
    : { ...DEFAULT_MEMBER_PERMISSIONS, ...(currentUser.permissions || {}) };
  const categories = settings.categories;
  const q = searchQuery.trim().toLowerCase();

  const weekInfo = getWeekRange(selectedDate);
  const monthInfo = getMonthInfo(selectedDate);
  const deadlineInfo = getDeadlineStatus(selectedDate, settings.dailyDeadline);
  const todayLeaveList = leaveDates[selectedDate] || [];

  const matchesSearch = (e: WorkEntry) => {
    if (!q) return true;
    return (
      e.title.toLowerCase().includes(q) ||
      e.memberName.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q) ||
      e.kind.toLowerCase().includes(q) ||
      (e.clientName?.toLowerCase().includes(q) ?? false) ||
      (e.platform?.toLowerCase().includes(q) ?? false) ||
      (e.notes?.toLowerCase().includes(q) ?? false)
    );
  };

  const inScope = (e: WorkEntry) => {
    if (clientFilter !== "all" && e.clientId !== clientFilter) return false;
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

  const getCategoryTarget = (catId: string) => {
    const cat = getCategoryMeta(categories, catId);
    if (scope === "daily") return cat.daily;
    if (scope === "weekly") return cat.weekly;
    if (scope === "monthly") return cat.monthly;
    return cat.total;
  };

  const getStats = (catId: string) => {
    const target = getCategoryTarget(catId);
    const created = scopedEntries
      .filter((e) => e.category === catId && e.kind === "created")
      .reduce((sum, e) => sum + e.count, 0);
    const approved = scopedEntries
      .filter(
        (e) =>
          e.category === catId &&
          e.kind === "created" &&
          e.approvalStatus === "approved"
      )
      .reduce((sum, e) => sum + e.count, 0);
    const posted = scopedEntries
      .filter((e) => e.category === catId && e.kind === "posted")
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
      approved,
      posted,
      remainingToCreate,
      metAgainstTarget,
      ready,
      createdPct,
      postedPct,
    };
  };

  const totals = categories.reduce(
    (acc, cat) => {
      const s = getStats(cat.id);
      acc.target += s.target;
      acc.created += s.created;
      acc.approved += s.approved;
      acc.posted += s.posted;
      acc.remainingToCreate += s.remainingToCreate;
      acc.metAgainstTarget += s.metAgainstTarget;
      acc.ready += s.ready;
      return acc;
    },
    {
      target: 0,
      created: 0,
      approved: 0,
      posted: 0,
      remainingToCreate: 0,
      metAgainstTarget: 0,
      ready: 0,
    }
  );

  const activeClientObj =
    clientFilter !== "all"
      ? clients.find((c) => c.id === clientFilter) ?? null
      : null;

  const clientScopedTarget = activeClientObj
    ? scope === "daily"
      ? activeClientObj.dailyTarget ??
        Math.max(1, Math.round(activeClientObj.monthlyTarget / 25))
      : scope === "weekly"
      ? activeClientObj.weeklyTarget ??
        (activeClientObj.dailyTarget ??
          Math.max(1, Math.round(activeClientObj.monthlyTarget / 25))) *
          6
      : scope === "monthly"
      ? activeClientObj.monthlyTarget
      : activeClientObj.monthlyTarget * 3
    : null;

  const effectiveTotalTarget =
    clientScopedTarget !== null ? clientScopedTarget : totals.target;
  const effectiveRemaining =
    clientScopedTarget !== null
      ? Math.max(0, clientScopedTarget - totals.created)
      : totals.remainingToCreate;
  const trueTargetPct =
    effectiveTotalTarget > 0
      ? Math.min(
          100,
          Math.round(
            (clientScopedTarget !== null
              ? totals.created / effectiveTotalTarget
              : totals.metAgainstTarget / effectiveTotalTarget) * 100
          )
        )
      : 100;

  const scopeMultiplier =
    scope === "daily"
      ? 1
      : scope === "weekly"
      ? 6
      : scope === "monthly"
      ? 25
      : 60;

  const allMemberTaskRows = team
    .filter((m) => m.active && m.role !== "admin")
    .map((member) => {
      const isOnLeave =
        scope === "daily" && todayLeaveList.includes(member.id);
      const mScopedEntries = scopedAllEntries.filter(
        (e) => e.memberId === member.id
      );
      const doneCount = mScopedEntries.reduce((s, e) => s + e.count, 0);
      const baseDaily =
        member.dailyTarget && member.dailyTarget > 0
          ? member.dailyTarget
          : member.role === "posting"
          ? categories.reduce((sum, c) => sum + c.daily, 0)
          : getCategoryMeta(categories, member.role).daily;
      const assigned = isOnLeave ? 0 : baseDaily * scopeMultiplier;
      const remaining = isOnLeave ? 0 : Math.max(0, assigned - doneCount);
      const pct =
        assigned > 0
          ? Math.min(100, Math.round((doneCount / assigned) * 100))
          : isOnLeave
          ? 100
          : 0;

      // Per-client breakdown for this team member
      const clientMap = new Map<string, number>();
      for (const e of mScopedEntries) {
        const cName = e.clientName || "General";
        clientMap.set(cName, (clientMap.get(cName) ?? 0) + e.count);
      }
      const clientBreakdown = Array.from(clientMap.entries()).map(
        ([name, count]) => ({ name, count })
      );

      return {
        member,
        assigned,
        doneCount,
        remaining,
        pct,
        isOnLeave,
        clientBreakdown,
      };
    });

  const memberTaskRows = allMemberTaskRows.filter(({ member }) =>
    q
      ? member.name.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q) ||
        member.loginId.toLowerCase().includes(q)
      : true
  );

  const pendingMembers = allMemberTaskRows.filter(
    (r) => !r.isOnLeave && r.remaining > 0
  );
  const myTaskRow = allMemberTaskRows.find(
    (r) => r.member.id === currentUser.id
  );

  const chartBuckets = (() => {
    if (scope === "monthly") {
      const ranges = [
        { label: "Week 1", startDay: 1, endDay: 7 },
        { label: "Week 2", startDay: 8, endDay: 14 },
        { label: "Week 3", startDay: 15, endDay: 21 },
        { label: "Week 4", startDay: 22, endDay: monthInfo.daysInMonth },
      ];
      return ranges.map((r) => {
        const sISO = `${monthInfo.prefix}-${String(r.startDay).padStart(
          2,
          "0"
        )}`;
        const eISO = `${monthInfo.prefix}-${String(r.endDay).padStart(2, "0")}`;
        const items = entries.filter(
          (e) =>
            e.date >= sISO &&
            e.date <= eISO &&
            (clientFilter === "all" || e.clientId === clientFilter)
        );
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
        const items = entries.filter(
          (e) =>
            e.date.startsWith(pref) &&
            (clientFilter === "all" || e.clientId === clientFilter)
        );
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

    const [sy, sm, sd] = weekInfo.start.split("-").map(Number);
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(sy, (sm || 1) - 1, (sd || 1) + i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(dt.getDate()).padStart(2, "0")}`;
      const dayItems = entries.filter(
        (e) =>
          e.date === iso &&
          (clientFilter === "all" || e.clientId === clientFilter)
      );
      const label = dt.toLocaleDateString("en-US", { weekday: "short" });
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

  const sortedRecent = [...scopedEntries]
    .filter((e) => (perms.canSeeAllActivity ? true : e.memberId === currentUser.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const canCreate = (catId: string) =>
    currentUser.role === "admin" ||
    currentUser.role === "creator" ||
    currentUser.role === catId;
  const canPost =
    currentUser.role === "admin" || currentUser.role === "posting";

  const isDailyOverdue = scope === "daily" && deadlineInfo.isOverdue;

  const handleShareWhatsAppSummary = () => {
    const channelLines = categories
      .map((c) => {
        const s = getStats(c.id);
        return `• ${c.label}: ${s.created}/${s.target} Created | ${s.posted} Posted (${s.remainingToCreate} Left)`;
      })
      .join("\n");

    const teamLines = allMemberTaskRows
      .map((r) =>
        r.isOnLeave
          ? `• ${r.member.name}: On Leave`
          : `• ${r.member.name}: ${r.doneCount}/${r.assigned} (${
              r.remaining === 0 ? "Done" : `${r.remaining} Left`
            })`
      )
      .join("\n");

    const msg = `*${settings.melaName} — ${scopeShort} Report (${scopeLabel})*\n\n📊 *Summary*\n• Target: ${totals.target}\n• Created: ${totals.created} (${trueTargetPct}% met)\n• Posted Live: ${totals.posted}\n• Remaining: ${totals.remainingToCreate}\n\n📁 *By Category*\n${channelLines}\n\n👥 *Team Status*\n${teamLines}`;

    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const renderDeadlineBanner = () => {
    if (!isAdmin && myTaskRow) {
      if (myTaskRow.isOnLeave) {
        return (
          <div className="deadline-banner success" role="status">
            <div className="deadline-banner-left">
              <div className="deadline-icon-box">
                <Coffee size={20} color="#059669" />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: "0.94rem" }}>
                  You Are Marked On Leave Today
                </div>
                <div style={{ fontSize: "0.82rem", opacity: 0.9 }}>
                  No daily target is required for {formatReadableDate(selectedDate)}.
                </div>
              </div>
            </div>
          </div>
        );
      }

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
                  Every active team member completed their assigned tasks for{" "}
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
      {/* Period Switcher + Client Filter + WhatsApp Summary Button */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <div className="segmented" role="tablist" aria-label="Time period">
          {(["daily", "weekly", "monthly"] as TrackerScope[]).map((s) => (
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
                : "Monthly"}
            </button>
          ))}
        </div>

        {(isAdmin || perms.canSeeClientsTab || perms.canSeeAgencyStats) && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {(isAdmin || perms.canSeeClientsTab || perms.canSeeAgencyStats) && (
              <label
                className="date-pill"
                style={{ padding: "6px 12px" }}
                title="Filter by Client"
              >
                <Briefcase size={14} color="var(--accent)" />
                <select
                  value={clientFilter}
                  onChange={(e) => setClientFilter(e.target.value)}
                  style={{
                    border: "none",
                    background: "transparent",
                    fontWeight: 700,
                    fontSize: "0.82rem",
                    color: "var(--text)",
                    outline: "none",
                    cursor: "pointer",
                  }}
                  aria-label="Filter by client"
                >
                  <option value="all">All Clients</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {(isAdmin || perms.canSeeAgencyStats) && (
              <button
                type="button"
                className="btn btn-whatsapp btn-sm"
                onClick={handleShareWhatsAppSummary}
              >
                <MessageCircle size={14} /> WhatsApp Summary
              </button>
            )}
          </div>
        )}
      </div>

      {/* Deadline & Unmet Target Alert Banner */}
      {renderDeadlineBanner()}

      {/* Daily & Monthly Progress + Interactive Checkmark To-Do Board */}
      <TeamTodoBoard
        currentUser={currentUser}
        settings={settings}
        clients={clients}
        entries={entries}
        assignedTargets={assignedTargets}
        todos={todos}
        checkedSlots={checkedSlots}
        selectedDate={selectedDate}
        onToggleTargetSlot={onToggleTargetSlot}
        onQuickAdd={onQuickAdd}
        onAddTodo={onAddTodo}
        onToggleTodo={onToggleTodo}
        onDeleteTodo={onDeleteTodo}
      />

      {/* Instagram-Style Quick Action Story Strip */}
      <div className="story-strip" aria-label="Quick actions">
        {categories.map((cat) =>
          canCreate(cat.id) ? (
            <button
              key={`create-${cat.id}`}
              type="button"
              className="story-btn"
              onClick={() => onQuickAdd("created", cat.id, clientFilter !== "all" ? clientFilter : undefined)}
            >
              <div className="story-ring">
                <div className="story-inner">
                  <CategoryIcon categoryId={cat.id} size={18} />
                  <span style={{ fontSize: "0.7rem", marginTop: 1 }}>+1</span>
                </div>
              </div>
              <span className="story-label">+1 {cat.label}</span>
            </button>
          ) : null
        )}

        {canPost &&
          categories.slice(0, 4).map((cat) => (
            <button
              key={`post-${cat.id}`}
              type="button"
              className="story-btn"
              onClick={() => onQuickAdd("posted", cat.id, clientFilter !== "all" ? clientFilter : undefined)}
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
              <span className="story-label">Post {cat.label}</span>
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

      {/* Top 4 Glass KPI Summary (Admin or permitted members only) */}
      {perms.canSeeAgencyStats && (
        <div className="grid-4">
          <div className="kpi-card">
            <div className="kpi-label">
              <span>
                {activeClientObj
                  ? `${activeClientObj.name} (${scopeShort})`
                  : `${scopeShort} Target`}
              </span>
            </div>
            <div className="kpi-value">{effectiveTotalTarget}</div>
            <div className="kpi-hint">
              {activeClientObj
                ? `Client ${scopeShort.toLowerCase()} target`
                : scope === "daily"
                ? `Due ${deadlineInfo.formattedDeadline} · ${categories.length} categories`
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
              {effectiveRemaining === 0
                ? "100% of target met"
                : `${trueTargetPct}% met · ${totals.approved} approved`}
            </div>
          </div>
          <div
            className={`kpi-card ${
              effectiveRemaining > 0 && isDailyOverdue ? "error-tint" : ""
            }`}
          >
            <div className="kpi-label">
              <span>Remaining ({scopeShort})</span>
              <Clock
                size={14}
                color={
                  effectiveRemaining > 0 ? "var(--danger)" : "var(--posting)"
                }
              />
            </div>
            <div
              className="kpi-value"
              style={{
                color:
                  effectiveRemaining > 0 ? "var(--danger)" : "var(--posting)",
              }}
            >
              {effectiveRemaining}
            </div>
            <div className="kpi-hint">
              {effectiveRemaining === 0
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
      )}

      {/* ASSIGNED CLIENT x TEAM TARGETS */}
      {(() => {
        const visibleAssigned = assignedTargets
          .filter((t) => (isAdmin ? true : t.memberId === currentUser.id))
          .filter((t) =>
            clientFilter === "all" ? true : t.clientId === clientFilter
          )
          .filter((t) => (scope === "overall" ? true : t.period === scope))
          .filter((t) =>
            q
              ? t.clientName.toLowerCase().includes(q) ||
                t.memberName.toLowerCase().includes(q) ||
                t.category.toLowerCase().includes(q)
              : true
          );

        if (visibleAssigned.length === 0 && !isAdmin) return null;

        return (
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
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Target size={18} color="var(--accent)" />
                <div>
                  <h2 style={{ fontSize: "1.05rem", fontWeight: 800 }}>
                    {isAdmin
                      ? `Assigned Targets (Client × Team — ${scopeShort})`
                      : `Your Assigned Client Targets (${scopeShort})`}
                  </h2>
                  <p className="form-hint">
                    Exact deliverables assigned per Client & Team Member.
                  </p>
                </div>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={onGoToTargets}
                >
                  <Plus size={14} /> Assign New Target
                </button>
              )}
            </div>

            {visibleAssigned.length === 0 ? (
              <div className="empty-state">
                No {scopeShort.toLowerCase()} client-team targets assigned yet.
                Click &ldquo;Assign New Target&rdquo; to add one.
              </div>
            ) : (
              <div className="member-task-grid">
                {visibleAssigned.map((tgt) => {
                  const cMeta = getCategoryMeta(categories, tgt.category);
                  const done = entries
                    .filter((e) => {
                      if (e.memberId !== tgt.memberId) return false;
                      if (e.clientId !== tgt.clientId) return false;
                      if (e.category !== tgt.category) return false;
                      if (e.kind !== tgt.kind) return false;
                      if (tgt.period === "daily") return e.date === selectedDate;
                      if (tgt.period === "weekly")
                        return (
                          e.date >= weekInfo.start && e.date <= weekInfo.end
                        );
                      return e.date.startsWith(monthInfo.prefix);
                    })
                    .reduce((s, e) => s + e.count, 0);
                  const left = Math.max(0, tgt.targetCount - done);
                  const pct =
                    tgt.targetCount > 0
                      ? Math.min(100, Math.round((done / tgt.targetCount) * 100))
                      : 0;
                  const isDone = left === 0;
                  const isMissed =
                    !isDone && tgt.period === "daily" && deadlineInfo.isOverdue;

                  return (
                    <div
                      key={tgt.id}
                      className={`member-task-card ${isMissed ? "overdue" : ""}`}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800, fontSize: "0.94rem" }}>
                            {tgt.clientName} · {tgt.memberName}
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
                                background: cMeta.bg,
                                color: cMeta.color,
                              }}
                            >
                              {cMeta.label} ·{" "}
                              {tgt.kind === "posted" ? "Post" : "Create"}
                            </span>
                            <span
                              className="pill mono"
                              style={{
                                background: isDone
                                  ? "var(--posting-bg)"
                                  : isMissed
                                  ? "var(--danger-bg)"
                                  : "var(--pink-soft)",
                                color: isDone
                                  ? "var(--posting)"
                                  : isMissed
                                  ? "var(--danger)"
                                  : "var(--pink)",
                              }}
                            >
                              {isDone
                                ? `Done (${done}/${tgt.targetCount})`
                                : `${done}/${tgt.targetCount} · ${left} Left`}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          className={
                            tgt.kind === "posted"
                              ? "btn btn-posting btn-sm"
                              : "btn btn-secondary btn-sm"
                          }
                          onClick={() =>
                            onQuickAdd(
                              tgt.kind,
                              tgt.category,
                              tgt.clientId,
                              isAdmin ? tgt.memberId : undefined
                            )
                          }
                        >
                          +1
                        </button>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${pct}%`,
                            background: isDone
                              ? "var(--posting)"
                              : isMissed
                              ? "var(--danger)"
                              : cMeta.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* TEAM TASK BOARD (with Attendance / On-Leave toggle for Admin) */}
      {perms.canSeeTeamBoard && (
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
                ? "Click Log Work to enter updates inside any member, or toggle On Leave for today's attendance."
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
            ({
              member,
              assigned,
              doneCount,
              remaining,
              pct,
              isOnLeave,
              clientBreakdown,
            }) => {
              const rMeta = ROLE_META[member.role];
              const isDone = !isOnLeave && assigned > 0 && remaining === 0;
              const isOverdueCard =
                !isOnLeave && remaining > 0 && isDailyOverdue;

              return (
                <div
                  key={member.id}
                  className={`member-task-card ${isOverdueCard ? "overdue" : ""}`}
                  style={{ opacity: isOnLeave ? 0.78 : 1 }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      flexWrap: "wrap",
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
                        {isOnLeave && (
                          <span
                            className="pill"
                            style={{
                              background: "rgba(37, 99, 235, 0.14)",
                              color: "#2563EB",
                            }}
                          >
                            <Coffee size={11} /> On Leave
                          </span>
                        )}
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
                      <div style={{ display: "flex", gap: 6 }}>
                        {scope === "daily" && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onToggleLeave(member.id, selectedDate)}
                            title={
                              isOnLeave ? "Mark Present" : "Mark On Leave Today"
                            }
                          >
                            <Coffee size={13} />{" "}
                            {isOnLeave ? "Present" : "Leave"}
                          </button>
                        )}
                        <button
                          type="button"
                          className={
                            member.role === "posting"
                              ? "btn btn-posting btn-sm"
                              : "btn btn-primary btn-sm"
                          }
                          onClick={() => onOpenMemberLog(member)}
                        >
                          <Plus size={14} /> Log
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="member-stats-strip">
                    <div>
                      <div
                        className="mono"
                        style={{ fontWeight: 800, fontSize: "1.1rem" }}
                      >
                        {isOnLeave ? "—" : assigned}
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
                          color: isOnLeave
                            ? "#2563EB"
                            : isDone
                            ? "var(--posting)"
                            : isOverdueCard
                            ? "var(--danger)"
                            : "var(--pink)",
                        }}
                      >
                        {isOnLeave ? "0" : remaining}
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
                          color: isOnLeave
                            ? "#2563EB"
                            : isDone
                            ? "var(--posting)"
                            : isOverdueCard
                            ? "var(--danger)"
                            : "var(--text-secondary)",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        {isOnLeave ? (
                          "Marked on leave today"
                        ) : isDone ? (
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
                      <span className="mono">{isOnLeave ? "—" : `${pct}%`}</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          background: isOnLeave
                            ? "#60A5FA"
                            : isDone
                            ? "var(--posting)"
                            : isOverdueCard
                            ? "var(--danger)"
                            : rMeta.color,
                        }}
                      />
                    </div>
                  </div>

                  {clientBreakdown.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        flexWrap: "wrap",
                        paddingTop: 4,
                        borderTop: "1px dashed var(--border-strong)",
                      }}
                    >
                      {clientBreakdown.map((cb) => (
                        <span
                          key={cb.name}
                          className="pill mono"
                          style={{
                            background: "rgba(255,255,255,0.72)",
                            border: "1px solid var(--border-strong)",
                            color: "var(--text-secondary)",
                            fontSize: "0.7rem",
                          }}
                        >
                          {cb.name}: {cb.count}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      </div>
      )}

      {/* Main Glassmorphism Pill Bar Chart Card */}
      {perms.canSeeAgencyStats && (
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
      )}

      {/* Category Squircle Cards + Recent Feed (with Approval / Revision Controls) */}
      <div
        className={perms.canSeeAgencyStats ? "grid-2" : ""}
        style={{ alignItems: "start" }}
      >
        {perms.canSeeAgencyStats && (
        <div className="card stack-md">
          <div>
            <h2 style={{ fontSize: "1.02rem", fontWeight: 800 }}>
              Work Channels ({scopeShort})
            </h2>
            <p className="form-hint">
              Tap +1 to log directly on any category.
            </p>
          </div>

          <div className="stack-md">
            {categories.map((cat) => {
              const s = getStats(cat.id);
              const isMissed = s.remainingToCreate > 0 && isDailyOverdue;
              return (
                <div key={cat.id} className="squircle-row">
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
                      style={{ background: cat.color }}
                    >
                      <CategoryIcon categoryId={cat.id} size={20} />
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
                          {cat.label}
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
                            background: isMissed ? "var(--danger)" : cat.color,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    {canCreate(cat.id) && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onQuickAdd("created", cat.id)}
                        title={`Add +1 ${cat.label} Created`}
                      >
                        +1
                      </button>
                    )}
                    {canPost && (
                      <button
                        type="button"
                        className="btn btn-posting btn-sm"
                        onClick={() => onQuickAdd("posted", cat.id)}
                        title={`Add +1 ${cat.label} Posted`}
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
        )}

        <div className="card stack-md">
          <div>
            <h2 style={{ fontSize: "1.02rem", fontWeight: 800 }}>
              {perms.canSeeAllActivity
                ? `Recent Activity & Approvals (${sortedRecent.length})`
                : `My Recent Activity (${sortedRecent.length})`}
            </h2>
            <p className="form-hint">
              {canManageTeam
                ? "Approve or request revisions on created work before posting."
                : perms.canSeeAllActivity
                ? `Updates for ${scopeLabel}`
                : `Your logged updates for ${scopeLabel}`}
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
              {sortedRecent.slice(0, 7).map((entry) => {
                const catMeta = getCategoryMeta(categories, entry.category);
                const isPosted = entry.kind === "posted";
                const canDelete =
                  currentUser.role === "admin" ||
                  currentUser.id === entry.memberId;
                const status = entry.approvalStatus ?? "pending";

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
                          {entry.clientName && (
                            <span
                              className="pill"
                              style={{
                                background: "rgba(255,255,255,0.75)",
                                color: "var(--text)",
                                border: "1px solid var(--border-strong)",
                              }}
                            >
                              {entry.clientName}
                            </span>
                          )}
                          {!isPosted && (
                            <span
                              className="pill"
                              style={{
                                background:
                                  status === "approved"
                                    ? "var(--posting-bg)"
                                    : status === "revision"
                                    ? "var(--danger-bg)"
                                    : "rgba(245, 158, 11, 0.14)",
                                color:
                                  status === "approved"
                                    ? "var(--posting)"
                                    : status === "revision"
                                    ? "var(--danger)"
                                    : "#d97706",
                              }}
                            >
                              {status === "approved"
                                ? "Approved"
                                : status === "revision"
                                ? "Revision"
                                : "In Review"}
                            </span>
                          )}
                          <span>{entry.memberName}</span>
                          {entry.platform && <span>· {entry.platform}</span>}
                        </div>

                        {/* Approval / Revision Quick Buttons for Admin & Managers */}
                        {!isPosted && canManageTeam && (
                          <div
                            style={{
                              display: "flex",
                              gap: 6,
                              marginTop: 6,
                              flexWrap: "wrap",
                            }}
                          >
                            {status !== "approved" && (
                              <button
                                type="button"
                                className="btn btn-posting btn-sm"
                                style={{ padding: "3px 9px", fontSize: "0.72rem" }}
                                onClick={() =>
                                  onUpdateApproval(entry.id, "approved")
                                }
                              >
                                <Check size={12} /> Approve
                              </button>
                            )}
                            {status !== "revision" && (
                              <button
                                type="button"
                                className="btn btn-danger-soft btn-sm"
                                style={{ padding: "3px 9px", fontSize: "0.72rem" }}
                                onClick={() =>
                                  onUpdateApproval(entry.id, "revision")
                                }
                              >
                                <RotateCcw size={12} /> Revision
                              </button>
                            )}
                          </div>
                        )}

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
