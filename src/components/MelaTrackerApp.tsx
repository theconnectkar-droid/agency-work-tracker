"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  LayoutDashboard,
  Plus,
  Target,
  Users,
  FileBarChart2,
  LogOut,
  Calendar,
  CheckCircle2,
  Search,
  UserPlus,
  Bell,
} from "lucide-react";
import {
  CATEGORY_META,
  MelaSettings,
  ROLE_META,
  TeamMember,
  TrackerState,
  WorkCategory,
  WorkEntry,
} from "@/types/tracker";
import {
  createInitialState,
  generateId,
  getTodayISO,
  loadSessionUserId,
  loadTrackerState,
  saveSessionUserId,
  saveTrackerState,
} from "@/lib/storage";
import LoginView from "./LoginView";
import OverviewBoard from "./OverviewBoard";
import WorkEntryPanel from "./WorkEntryPanel";
import TargetsPanel from "./TargetsPanel";
import TeamPanel from "./TeamPanel";
import ReportsPanel from "./ReportsPanel";
import MemberLogModal from "./MemberLogModal";

type ActiveTab = "overview" | "add" | "targets" | "team" | "reports";

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #6c2bd9, #a855f7)",
  "linear-gradient(135deg, #ff5c8d, #fb7185)",
  "linear-gradient(135deg, #f59e0b, #fbbf24)",
  "linear-gradient(135deg, #10b981, #34d399)",
  "linear-gradient(135deg, #3b82f6, #60a5fa)",
];

function getInitials(name: string): string {
  const clean = name.replace(/\(.*?\)/g, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || "TM";
}

export default function MelaTrackerApp() {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<TrackerState>(() => createInitialState());
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayISO());
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMemberModalId, setActiveMemberModalId] = useState<string | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadTrackerState();
    const savedUser = loadSessionUserId();
    setState(loaded);
    setSessionUserId(savedUser);
    setHydrated(true);
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const updateState = (updater: (prev: TrackerState) => TrackerState) => {
    setState((prev) => {
      const next = updater(prev);
      saveTrackerState(next);
      return next;
    });
  };

  const currentUser =
    state.team.find((m) => m.id === sessionUserId && m.active) ?? null;

  const activeModalMember =
    state.team.find((m) => m.id === activeMemberModalId) ?? null;

  const handleLogin = (member: TeamMember) => {
    setSessionUserId(member.id);
    saveSessionUserId(member.id);
    setActiveTab("overview");
    notify(`Welcome back, ${member.name}!`);
  };

  const handleLogout = () => {
    setSessionUserId(null);
    saveSessionUserId(null);
    setActiveTab("overview");
    setSearchQuery("");
    setActiveMemberModalId(null);
  };

  const handleAddEntry = (entryData: Omit<WorkEntry, "id" | "createdAt">) => {
    const newEntry: WorkEntry = {
      ...entryData,
      id: generateId("ent"),
      createdAt: new Date().toISOString(),
    };
    updateState((prev) => ({
      ...prev,
      entries: [newEntry, ...prev.entries],
    }));
    notify(
      entryData.kind === "posted"
        ? `Saved +${entryData.count} ${CATEGORY_META[entryData.category].label} Posted (${entryData.memberName})`
        : `Saved +${entryData.count} ${CATEGORY_META[entryData.category].label} Created (${entryData.memberName})`
    );
  };

  const handleQuickAdd = (
    kind: "created" | "posted",
    category: WorkCategory
  ) => {
    if (!currentUser) return;
    handleAddEntry({
      kind,
      category,
      count: 1,
      title:
        kind === "posted"
          ? `1 ${CATEGORY_META[category].label} Posted`
          : `1 ${CATEGORY_META[category].label} Created`,
      platform: kind === "posted" ? "Instagram" : undefined,
      date: selectedDate,
      memberId: currentUser.id,
      memberName: currentUser.name,
      memberRole: currentUser.role,
    });
  };

  const handleDeleteEntry = (id: string) => {
    updateState((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== id),
    }));
    notify("Entry removed.");
  };

  const handleSaveSettings = (nextSettings: MelaSettings) => {
    updateState((prev) => ({
      ...prev,
      settings: nextSettings,
    }));
    notify("Targets and settings saved!");
  };

  const handleAddMember = (memberData: Omit<TeamMember, "id" | "createdAt">) => {
    const newMember: TeamMember = {
      ...memberData,
      id: generateId("mem"),
      createdAt: new Date().toISOString(),
    };
    updateState((prev) => ({
      ...prev,
      team: [...prev.team, newMember],
    }));
    notify(`Created login credentials for ${newMember.name}!`);
  };

  const handleUpdateMember = (
    id: string,
    updates: Partial<Omit<TeamMember, "id" | "createdAt">>
  ) => {
    updateState((prev) => ({
      ...prev,
      team: prev.team.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
    notify("Member details updated!");
  };

  const handleToggleActive = (id: string) => {
    updateState((prev) => ({
      ...prev,
      team: prev.team.map((m) =>
        m.id === id ? { ...m, active: !m.active } : m
      ),
    }));
    notify("Member status updated.");
  };

  const handleDeleteMember = (id: string) => {
    updateState((prev) => ({
      ...prev,
      team: prev.team.filter((m) => m.id !== id),
    }));
    notify("Team member removed.");
  };

  const handleImportState = (next: TrackerState) => {
    setState(next);
    saveTrackerState(next);
    notify("Backup data restored!");
  };

  const handleClearEntries = () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "Clear all work entries? Your team members and targets will be kept."
      )
    ) {
      return;
    }
    updateState((prev) => ({ ...prev, entries: [] }));
    notify("All work entries cleared.");
  };

  const handleResetDemo = () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Reset everything back to default demo data?")
    ) {
      return;
    }
    const fresh = createInitialState();
    setState(fresh);
    saveTrackerState(fresh);
    notify("Default demo data restored.");
  };

  if (!hydrated) {
    return (
      <div className="login-shell">
        <div
          className="card"
          style={{ padding: "28px 36px", textAlign: "center" }}
        >
          <div style={{ fontWeight: 700 }}>Loading Agency Work Tracker...</div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginView
        melaName={state.settings.melaName}
        team={state.team}
        onLogin={handleLogin}
      />
    );
  }

  const isAdmin = currentUser.role === "admin";
  const canManageTeam = isAdmin || Boolean(currentUser.canManageTeam);
  const roleMeta = ROLE_META[currentUser.role];

  const todayEntries = state.entries.filter((e) => e.date === selectedDate);
  const todayTarget =
    state.settings.targets.video.daily +
    state.settings.targets.graphic.daily +
    state.settings.targets.reel.daily;
  const todayCreated = todayEntries
    .filter((e) => e.kind === "created")
    .reduce((s, e) => s + e.count, 0);
  const todayRemaining = Math.max(0, todayTarget - todayCreated);
  const completionPct =
    todayTarget > 0
      ? Math.min(100, Math.round((todayCreated / todayTarget) * 100))
      : 0;

  const activeTeam = state.team.filter((m) => m.active);

  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: "overview",
      label: "Dashboard",
      icon: <LayoutDashboard size={18} />,
    },
    {
      id: "add",
      label: currentUser.role === "posting" ? "Log Posted" : "Quick Log",
      icon: <Plus size={18} />,
      badge: todayEntries.length > 0 ? todayEntries.length : undefined,
    },
    ...(canManageTeam
      ? [
          {
            id: "team" as ActiveTab,
            label: "Team & IDs",
            icon: <Users size={18} />,
            badge: activeTeam.length,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            id: "targets" as ActiveTab,
            label: "Targets",
            icon: <Target size={18} />,
          },
        ]
      : []),
    {
      id: "reports",
      label: "Reports",
      icon: <FileBarChart2 size={18} />,
    },
  ];

  const firstName = currentUser.name.split(" ")[0];

  return (
    <div className="glass-viewport">
      <div className="glass-window">
        {/* MOBILE TOP BAR */}
        <header className="mobile-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div className="rail-brand-icon" style={{ width: 34, height: 34 }}>
              <Sparkles size={17} />
            </div>
            <div>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: "0.95rem",
                  lineHeight: 1.1,
                }}
              >
                {state.settings.melaName}
              </div>
              <div
                style={{
                  fontSize: "0.72rem",
                  color: roleMeta.color,
                  fontWeight: 700,
                }}
              >
                {currentUser.name} · {roleMeta.shortLabel}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleLogout}
          >
            <LogOut size={14} /> Switch
          </button>
        </header>

        {/* LEFT SIDEBAR (DESKTOP) */}
        <aside className="left-rail">
          <div>
            <div className="rail-brand">
              <div className="rail-brand-icon">
                <Sparkles size={19} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="rail-brand-title">Agency Work Tracker</div>
                <div className="rail-brand-sub">{state.settings.melaName}</div>
              </div>
            </div>

            <nav className="rail-nav" aria-label="Sidebar navigation">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  type="button"
                  className={`rail-btn ${activeTab === item.id ? "active" : ""}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <span className="rail-btn-left">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="rail-badge">{item.badge}</span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          <div className="rail-footer">
            <div className="rail-section-label">Signed In As</div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px",
                borderRadius: 14,
                background: "rgba(108, 43, 217, 0.06)",
              }}
            >
              <div
                className="avatar-circle"
                style={{
                  width: 34,
                  height: 34,
                  background: AVATAR_GRADIENTS[0],
                }}
              >
                {getInitials(currentUser.name)}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: "0.84rem",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {currentUser.name}
                </div>
                <div
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: roleMeta.color,
                  }}
                >
                  {roleMeta.label}
                </div>
              </div>
            </div>

            <button
              id="logout-btn"
              type="button"
              className="btn btn-secondary btn-sm btn-full"
              onClick={handleLogout}
            >
              <LogOut size={14} />
              Switch User
            </button>
          </div>
        </aside>

        {/* CENTER MAIN STAGE */}
        <main className="center-stage">
          <div className="stage-topbar">
            <div>
              <h1 className="greeting-title">
                {activeTab === "overview"
                  ? "Dashboard"
                  : activeTab === "add"
                  ? "Quick Log"
                  : activeTab === "team"
                  ? "Team & IDs"
                  : activeTab === "targets"
                  ? "Targets"
                  : "Reports"}
              </h1>
              <p className="greeting-sub">
                Hello {firstName}, welcome back!
              </p>
            </div>

            <div className="search-controls">
              {activeTab === "overview" && (
                <label className="search-pill">
                  <Search size={15} color="var(--text-muted)" />
                  <input
                    type="search"
                    placeholder="Search team, video, reel..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search dashboard"
                  />
                </label>
              )}

              <label className="date-pill" title="Select Tracking Date">
                <Calendar size={14} color="var(--accent)" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  aria-label="Tracking date"
                />
              </label>
            </div>
          </div>

          {activeTab === "overview" && (
            <OverviewBoard
              settings={state.settings}
              team={state.team}
              entries={state.entries}
              selectedDate={selectedDate}
              searchQuery={searchQuery}
              currentUser={currentUser}
              canManageTeam={canManageTeam}
              onGoToAddWork={() => setActiveTab("add")}
              onGoToTeam={() => setActiveTab("team")}
              onOpenMemberLog={(member) => setActiveMemberModalId(member.id)}
              onQuickAdd={handleQuickAdd}
              onDeleteEntry={handleDeleteEntry}
            />
          )}

          {activeTab === "add" && (
            <WorkEntryPanel
              currentUser={currentUser}
              settings={state.settings}
              entries={state.entries}
              selectedDate={selectedDate}
              onAddEntry={handleAddEntry}
              onDeleteEntry={handleDeleteEntry}
            />
          )}

          {activeTab === "team" && canManageTeam && (
            <TeamPanel
              team={state.team}
              entries={state.entries}
              selectedDate={selectedDate}
              currentUser={currentUser}
              onAddMember={handleAddMember}
              onUpdateMember={handleUpdateMember}
              onToggleActive={handleToggleActive}
              onDeleteMember={handleDeleteMember}
              onOpenMemberLog={(member) => setActiveMemberModalId(member.id)}
              onCopySuccess={notify}
            />
          )}

          {activeTab === "targets" && isAdmin && (
            <TargetsPanel
              settings={state.settings}
              onSaveSettings={handleSaveSettings}
            />
          )}

          {activeTab === "reports" && (
            <ReportsPanel
              state={state}
              currentUser={currentUser}
              onImportState={handleImportState}
              onClearEntries={handleClearEntries}
              onResetDemo={handleResetDemo}
              onNotify={notify}
            />
          )}
        </main>

        {/* RIGHT FROSTED PASTEL PANEL (DESKTOP) */}
        <aside className="right-rail">
          <div className="stack-lg">
            <div className="right-header">
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="icon-circle-btn"
                  onClick={() => setActiveTab("add")}
                  title="Quick Log"
                >
                  <Plus size={17} />
                </button>
                <button
                  type="button"
                  className="icon-circle-btn"
                  onClick={() => setActiveTab("reports")}
                  title="Reports"
                >
                  <Bell size={17} />
                </button>
              </div>
              <div
                className="avatar-circle"
                style={{ background: AVATAR_GRADIENTS[0] }}
                title={`${currentUser.name} (${roleMeta.label})`}
              >
                {getInitials(currentUser.name)}
              </div>
            </div>

            <div>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: "0.95rem",
                  marginBottom: 4,
                }}
              >
                Active Team (Today)
              </div>
              {isAdmin && (
                <p className="form-hint" style={{ marginBottom: 12 }}>
                  Tap any member to log work for them.
                </p>
              )}

              <div className="team-mini-list">
                {activeTeam
                  .filter((m) => m.role !== "admin")
                  .slice(0, 7)
                  .map((m, idx) => {
                    const done = todayEntries
                      .filter((e) => e.memberId === m.id)
                      .reduce((s, e) => s + e.count, 0);
                    const assigned = m.dailyTarget ?? 0;
                    const left = Math.max(0, assigned - done);
                    const mRole = ROLE_META[m.role];
                    return (
                      <div
                        key={m.id}
                        className="team-mini-row"
                        style={{ cursor: isAdmin ? "pointer" : "default" }}
                        onClick={() => {
                          if (isAdmin) setActiveMemberModalId(m.id);
                        }}
                      >
                        <div className="team-mini-left">
                          <div
                            className="avatar-circle"
                            style={{
                              width: 34,
                              height: 34,
                              fontSize: "0.74rem",
                              background:
                                AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length],
                            }}
                          >
                            {getInitials(m.name)}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontWeight: 700,
                                fontSize: "0.84rem",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {m.name}
                            </div>
                            <div
                              className="form-hint"
                              style={{ fontSize: "0.72rem" }}
                            >
                              {mRole.shortLabel} · {done}/{assigned} done
                            </div>
                          </div>
                        </div>
                        <span
                          className="mono"
                          style={{
                            fontWeight: 800,
                            fontSize: "0.74rem",
                            color: left > 0 ? "var(--pink)" : "var(--posting)",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {left > 0 ? `${left} left` : "Done"}
                        </span>
                      </div>
                    );
                  })}
              </div>

              {canManageTeam && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{
                    marginTop: 10,
                    color: "var(--pink)",
                    paddingLeft: 4,
                  }}
                  onClick={() => setActiveTab("team")}
                >
                  <UserPlus size={14} /> Manage All {state.team.length} Members
                </button>
              )}
            </div>
          </div>

          {/* Bottom Glass Goal Card */}
          <div className="promo-glass-card">
            <div className="promo-blob-1" />
            <div className="promo-blob-2" />
            <div style={{ position: "relative", zIndex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: "0.98rem" }}>
                Today: {completionPct}% Done
              </div>
              <p
                style={{
                  fontSize: "0.78rem",
                  color: "var(--text-secondary)",
                  marginTop: 5,
                  maxWidth: 190,
                }}
              >
                {todayCreated} completed,{" "}
                <strong>{todayRemaining} remaining</strong> out of {todayTarget}{" "}
                daily target.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab(canManageTeam ? "team" : "add")}
                style={{
                  marginTop: 12,
                  border: "none",
                  background: "transparent",
                  color: "var(--pink)",
                  fontWeight: 800,
                  fontSize: "0.82rem",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                {canManageTeam ? "Create Team ID →" : "Log Work Now →"}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* ADMIN LOG-INSIDE-MEMBER MODAL */}
      {isAdmin && activeModalMember && (
        <MemberLogModal
          member={activeModalMember}
          entries={state.entries}
          selectedDate={selectedDate}
          onClose={() => setActiveMemberModalId(null)}
          onAddEntry={handleAddEntry}
          onDeleteEntry={handleDeleteEntry}
        />
      )}

      {/* MOBILE INSTAGRAM-STYLE BOTTOM NAV */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === "overview" ? "active" : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          <LayoutDashboard size={20} />
          <span>Home</span>
        </button>

        {canManageTeam && (
          <button
            type="button"
            className={`mobile-nav-btn ${activeTab === "team" ? "active" : ""}`}
            onClick={() => setActiveTab("team")}
          >
            <Users size={20} />
            <span>Team</span>
          </button>
        )}

        <button
          type="button"
          className="mobile-nav-plus"
          onClick={() => setActiveTab("add")}
          aria-label="Quick Log"
        >
          <Plus size={24} />
        </button>

        {isAdmin && (
          <button
            type="button"
            className={`mobile-nav-btn ${activeTab === "targets" ? "active" : ""}`}
            onClick={() => setActiveTab("targets")}
          >
            <Target size={20} />
            <span>Targets</span>
          </button>
        )}

        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === "reports" ? "active" : ""}`}
          onClick={() => setActiveTab("reports")}
        >
          <FileBarChart2 size={20} />
          <span>Reports</span>
        </button>
      </nav>

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={16} color="#34d399" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
