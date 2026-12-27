"use client";

import React, { useEffect, useState } from "react";
import {
  Flame,
  LayoutDashboard,
  PlusSquare,
  Target,
  Users,
  FileBarChart2,
  LogOut,
  Calendar,
  CheckCircle2,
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

type ActiveTab = "overview" | "add" | "targets" | "team" | "reports";

export default function MelaTrackerApp() {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<TrackerState>(() => createInitialState());
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayISO());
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

  const handleLogin = (member: TeamMember) => {
    setSessionUserId(member.id);
    saveSessionUserId(member.id);
    setActiveTab(member.role === "admin" ? "overview" : "add");
    notify(`Welcome, ${member.name}!`);
  };

  const handleLogout = () => {
    setSessionUserId(null);
    saveSessionUserId(null);
    setActiveTab("overview");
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
        ? `+${entryData.count} ${CATEGORY_META[entryData.category].label} Post Hua save!`
        : `+${entryData.count} ${CATEGORY_META[entryData.category].label} Bana save!`
    );
  };

  const handleQuickAdd = (kind: "created" | "posted", category: WorkCategory) => {
    if (!currentUser) return;
    handleAddEntry({
      kind,
      category,
      count: 1,
      title:
        kind === "posted"
          ? `1 ${CATEGORY_META[category].label} Post Hua`
          : `1 ${CATEGORY_META[category].label} Bana`,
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
    notify("Entry hata di gayi.");
  };

  const handleSaveSettings = (nextSettings: MelaSettings) => {
    updateState((prev) => ({
      ...prev,
      settings: nextSettings,
    }));
    notify("Targets save ho gaye!");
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
    notify(`${newMember.name} ka ID/Password ban gaya!`);
  };

  const handleUpdateMember = (
    id: string,
    updates: Partial<Omit<TeamMember, "id" | "createdAt">>
  ) => {
    updateState((prev) => ({
      ...prev,
      team: prev.team.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
    notify("Member ID / Password update ho gaya!");
  };

  const handleToggleActive = (id: string) => {
    updateState((prev) => ({
      ...prev,
      team: prev.team.map((m) =>
        m.id === id ? { ...m, active: !m.active } : m
      ),
    }));
    notify("Member status update ho gaya.");
  };

  const handleDeleteMember = (id: string) => {
    updateState((prev) => ({
      ...prev,
      team: prev.team.filter((m) => m.id !== id),
    }));
    notify("Team member delete ho gaya.");
  };

  const handleImportState = (next: TrackerState) => {
    setState(next);
    saveTrackerState(next);
    notify("Backup data restore ho gaya!");
  };

  const handleClearEntries = () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "Kya aap saari work entries clear karna chahte hain? Team aur Targets safe rahenge."
      )
    ) {
      return;
    }
    updateState((prev) => ({ ...prev, entries: [] }));
    notify("Saari work entries clear ho gayi.");
  };

  const handleResetDemo = () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Default demo data wapas load karein?")
    ) {
      return;
    }
    const fresh = createInitialState();
    setState(fresh);
    saveTrackerState(fresh);
    notify("Default demo data reset ho gaya.");
  };

  if (!hydrated) {
    return (
      <div className="login-shell">
        <div className="card" style={{ padding: "28px 36px", textAlign: "center" }}>
          <div style={{ fontWeight: 700 }}>Loading Mela Work Tracker...</div>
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

  const tabs: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    {
      id: "overview",
      label: "Aaj Ka Hisaab",
      icon: <LayoutDashboard size={16} />,
    },
    {
      id: "add",
      label: currentUser.role === "posting" ? "Post Hua (+)" : "Work Daalo (+)",
      icon: <PlusSquare size={16} />,
    },
    ...(canManageTeam
      ? [
          {
            id: "team" as ActiveTab,
            label: "Team & ID/Pass",
            icon: <Users size={16} />,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            id: "targets" as ActiveTab,
            label: "Targets",
            icon: <Target size={16} />,
          },
        ]
      : []),
    {
      id: "reports",
      label: "Report",
      icon: <FileBarChart2 size={16} />,
    },
  ];

  const initials = currentUser.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <div className="topbar-brand-icon">
              <Flame size={20} />
            </div>
            <div>
              <div className="topbar-title">{state.settings.melaName}</div>
              <div className="topbar-meta">
                <span>ConnectKar Mela Work Tracker</span>
                {state.settings.location && (
                  <>
                    <span>·</span>
                    <span>{state.settings.location}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="topbar-right">
            <label className="date-pill" title="Select Tracking Date">
              <Calendar size={15} color="var(--text-muted)" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                aria-label="Tracking date"
              />
            </label>

            <div className="user-badge">
              <div
                className="user-avatar"
                style={{ background: roleMeta.color }}
              >
                {initials}
              </div>
              <div>
                <div className="user-info-name">{currentUser.name}</div>
                <div
                  className="user-info-role"
                  style={{ color: roleMeta.color }}
                >
                  {roleMeta.label}
                </div>
              </div>
            </div>

            <button
              id="logout-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLogout}
            >
              <LogOut size={14} />
              Switch User
            </button>
          </div>
        </div>
      </header>

      <nav className="nav-strip" aria-label="Main navigation">
        <div className="nav-inner">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              type="button"
              className={`nav-tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <main className="main-content">
        {activeTab === "overview" && (
          <OverviewBoard
            settings={state.settings}
            team={state.team}
            entries={state.entries}
            selectedDate={selectedDate}
            currentUser={currentUser}
            canManageTeam={canManageTeam}
            onGoToAddWork={() => setActiveTab("add")}
            onGoToTeam={() => setActiveTab("team")}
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
            currentUser={currentUser}
            onAddMember={handleAddMember}
            onUpdateMember={handleUpdateMember}
            onToggleActive={handleToggleActive}
            onDeleteMember={handleDeleteMember}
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

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={16} color="#34d399" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
