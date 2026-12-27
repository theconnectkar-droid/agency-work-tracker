"use client";

import React, { useEffect, useRef, useState } from "react";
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
  Briefcase,
  Cloud,
} from "lucide-react";
import {
  ADMIN_PERMISSIONS,
  ApprovalStatus,
  AssignedTarget,
  ClientItem,
  DEFAULT_MEMBER_PERMISSIONS,
  MelaSettings,
  ROLE_META,
  TeamMember,
  TrackerState,
  WorkCategory,
  WorkEntry,
  getCategoryMeta,
} from "@/types/tracker";
import {
  createInitialState,
  generateId,
  getTodayISO,
  loadSessionUserId,
  loadTrackerState,
  pullStateFromCloud,
  pushStateToCloud,
  saveSessionUserId,
  saveTrackerState,
} from "@/lib/storage";
import LoginView from "./LoginView";
import OverviewBoard from "./OverviewBoard";
import { ToggleSlotPayload } from "./TeamTodoBoard";
import WorkEntryPanel from "./WorkEntryPanel";
import TargetsPanel from "./TargetsPanel";
import TeamPanel from "./TeamPanel";
import ReportsPanel from "./ReportsPanel";
import ClientsPanel from "./ClientsPanel";
import MemberLogModal from "./MemberLogModal";

type ActiveTab =
  | "overview"
  | "add"
  | "clients"
  | "targets"
  | "team"
  | "reports";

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
  const [syncStatus, setSyncStatus] = useState<
    "local" | "connected" | "syncing" | "error"
  >("local");
  const [toast, setToast] = useState<string | null>(null);
  const stateRef = useRef<TrackerState>(state);
  stateRef.current = state;

  useEffect(() => {
    const loaded = loadTrackerState();
    const savedUser = loadSessionUserId();

    // Support ?sync=<firebase-url> auto-connect for team members
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const syncParam = params.get("sync");
      if (syncParam && syncParam.startsWith("https://")) {
        loaded.settings.cloudSyncUrl = syncParam;
        saveTrackerState(loaded);
      }
    }

    setState(loaded);
    setSessionUserId(savedUser);
    setHydrated(true);

    if (loaded.settings.cloudSyncUrl) {
      setSyncStatus("syncing");
      pullStateFromCloud(loaded.settings.cloudSyncUrl).then((remote) => {
        if (remote) {
          setState(remote);
          saveTrackerState(remote);
          setSyncStatus("connected");
        } else {
          // If remote is empty, seed it with local state
          pushStateToCloud(loaded.settings.cloudSyncUrl!, loaded).then((ok) => {
            setSyncStatus(ok ? "connected" : "error");
          });
        }
      });
    }
  }, []);

  // Poll cloud DB every 6 seconds when Cloud Sync is active
  useEffect(() => {
    const cloudUrl = state.settings.cloudSyncUrl;
    if (!hydrated || !cloudUrl) return;
    const interval = setInterval(async () => {
      const remote = await pullStateFromCloud(cloudUrl);
      if (
        remote &&
        remote.updatedAt &&
        remote.updatedAt > (stateRef.current.updatedAt || "")
      ) {
        setState(remote);
        saveTrackerState(remote);
        setSyncStatus("connected");
      }
    }, 6000);
    return () => clearInterval(interval);
  }, [hydrated, state.settings.cloudSyncUrl]);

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
      const next: TrackerState = {
        ...updater(prev),
        updatedAt: new Date().toISOString(),
      };
      saveTrackerState(next);
      if (next.settings.cloudSyncUrl) {
        setSyncStatus("syncing");
        pushStateToCloud(next.settings.cloudSyncUrl, next).then((ok) => {
          setSyncStatus(ok ? "connected" : "error");
        });
      }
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
    const catMeta = getCategoryMeta(
      state.settings.categories,
      entryData.category
    );
    updateState((prev) => ({
      ...prev,
      entries: [newEntry, ...prev.entries],
    }));
    notify(
      entryData.kind === "posted"
        ? `Saved +${entryData.count} ${catMeta.label} Posted (${entryData.memberName})`
        : `Saved +${entryData.count} ${catMeta.label} Created (${entryData.memberName})`
    );
  };

  const handleQuickAdd = (
    kind: "created" | "posted",
    category: WorkCategory,
    clientIdOverride?: string,
    memberIdOverride?: string
  ) => {
    if (!currentUser) return;
    const targetMember =
      (memberIdOverride
        ? state.team.find((m) => m.id === memberIdOverride)
        : null) ?? currentUser;
    const catMeta = getCategoryMeta(state.settings.categories, category);
    const chosenClient =
      (clientIdOverride
        ? state.clients.find((c) => c.id === clientIdOverride)
        : null) ?? state.clients[0];

    handleAddEntry({
      kind,
      category,
      clientId: chosenClient?.id,
      clientName: chosenClient?.name,
      count: 1,
      title:
        kind === "posted"
          ? `1 ${catMeta.label} Posted${chosenClient ? ` (${chosenClient.name})` : ""}`
          : `1 ${catMeta.label} Created${chosenClient ? ` (${chosenClient.name})` : ""}`,
      platform: kind === "posted" ? "Instagram" : undefined,
      approvalStatus:
        kind === "created"
          ? currentUser.role === "admin"
            ? "approved"
            : "pending"
          : undefined,
      date: selectedDate,
      memberId: targetMember.id,
      memberName: targetMember.name,
      memberRole: targetMember.role,
    });
  };

  const handleAddAssignedTarget = (
    targetData: Omit<AssignedTarget, "id" | "createdAt">
  ) => {
    const newTarget: AssignedTarget = {
      ...targetData,
      id: generateId("tgt"),
      createdAt: new Date().toISOString(),
    };
    updateState((prev) => ({
      ...prev,
      assignedTargets: [newTarget, ...(prev.assignedTargets || [])],
    }));
    notify(
      `Assigned ${newTarget.targetCount} ${newTarget.category} (${newTarget.period}) to ${newTarget.memberName} for ${newTarget.clientName}!`
    );
  };

  const handleDeleteAssignedTarget = (id: string) => {
    updateState((prev) => ({
      ...prev,
      assignedTargets: (prev.assignedTargets || []).filter((t) => t.id !== id),
    }));
    notify("Assigned target removed.");
  };

  const handleToggleTargetSlot = (payload: ToggleSlotPayload) => {
    if (!currentUser) return;
    const {
      slotKey,
      slotIndex,
      baseCheckedIndices,
      isCurrentlyChecked,
      memberId,
      kind,
      category,
      clientId,
    } = payload;

    const targetMember =
      state.team.find((m) => m.id === memberId) ?? currentUser;
    const catMeta = getCategoryMeta(state.settings.categories, category);
    const chosenClient =
      (clientId ? state.clients.find((c) => c.id === clientId) : null) ??
      state.clients[0];

    const nextIndices = isCurrentlyChecked
      ? baseCheckedIndices.filter((i) => i !== slotIndex)
      : Array.from(new Set([...baseCheckedIndices, slotIndex])).sort(
          (a, b) => a - b
        );

    updateState((prev) => {
      const nextCheckedSlots = {
        ...(prev.checkedSlots || {}),
        [slotKey]: nextIndices,
      };

      if (isCurrentlyChecked) {
        // Undo 1 matching entry for selectedDate (prefer matching slot title first)
        const expectedTag = `#${slotIndex + 1}`;
        let idx = prev.entries.findIndex(
          (e) =>
            e.date === selectedDate &&
            e.memberId === memberId &&
            e.kind === kind &&
            e.category === category &&
            (clientId ? e.clientId === clientId : true) &&
            e.title.includes(expectedTag)
        );
        if (idx === -1) {
          idx = prev.entries.findIndex(
            (e) =>
              e.date === selectedDate &&
              e.memberId === memberId &&
              e.kind === kind &&
              e.category === category &&
              (clientId ? e.clientId === clientId : true)
          );
        }
        if (idx === -1) {
          return { ...prev, checkedSlots: nextCheckedSlots };
        }
        const target = prev.entries[idx];
        if (target.count > 1) {
          const nextEntries = [...prev.entries];
          nextEntries[idx] = { ...target, count: target.count - 1 };
          return {
            ...prev,
            checkedSlots: nextCheckedSlots,
            entries: nextEntries,
          };
        }
        return {
          ...prev,
          checkedSlots: nextCheckedSlots,
          entries: prev.entries.filter((_, i) => i !== idx),
        };
      }

      // Add +1 entry for this exact slot
      const newEntry: WorkEntry = {
        id: generateId("ent"),
        createdAt: new Date().toISOString(),
        kind,
        category,
        clientId: chosenClient?.id,
        clientName: chosenClient?.name,
        count: 1,
        title: `${catMeta.label} #${slotIndex + 1} ${
          kind === "posted" ? "Posted" : "Done"
        }${chosenClient ? ` (${chosenClient.name})` : ""}`,
        platform: kind === "posted" ? "Instagram" : undefined,
        approvalStatus:
          kind === "created"
            ? currentUser.role === "admin"
              ? "approved"
              : "pending"
            : undefined,
        date: selectedDate,
        memberId: targetMember.id,
        memberName: targetMember.name,
        memberRole: targetMember.role,
      };

      return {
        ...prev,
        checkedSlots: nextCheckedSlots,
        entries: [newEntry, ...prev.entries],
      };
    });

    notify(
      isCurrentlyChecked
        ? `Unchecked ${catMeta.label} #${slotIndex + 1}`
        : `Marked ${catMeta.label} #${slotIndex + 1} Done!`
    );
  };

  const handleAddTodo = (title: string) => {
    if (!currentUser) return;
    updateState((prev) => ({
      ...prev,
      todos: [
        {
          id: generateId("todo"),
          title,
          memberId: currentUser.id,
          date: selectedDate,
          done: false,
          createdAt: new Date().toISOString(),
        },
        ...(prev.todos || []),
      ],
    }));
    notify("To-do added!");
  };

  const handleToggleTodo = (id: string) => {
    updateState((prev) => ({
      ...prev,
      todos: (prev.todos || []).map((t) =>
        t.id === id ? { ...t, done: !t.done } : t
      ),
    }));
  };

  const handleDeleteTodo = (id: string) => {
    updateState((prev) => ({
      ...prev,
      todos: (prev.todos || []).filter((t) => t.id !== id),
    }));
  };

  const handleUpdateApproval = (entryId: string, status: ApprovalStatus) => {
    updateState((prev) => ({
      ...prev,
      entries: prev.entries.map((e) =>
        e.id === entryId ? { ...e, approvalStatus: status } : e
      ),
    }));
    notify(
      status === "approved"
        ? "Entry approved for posting!"
        : "Marked for revision."
    );
  };

  const handleToggleLeave = (memberId: string, date: string) => {
    updateState((prev) => {
      const existing = prev.leaveDates[date] || [];
      const isCurrentlyOnLeave = existing.includes(memberId);
      const nextList = isCurrentlyOnLeave
        ? existing.filter((id) => id !== memberId)
        : [...existing, memberId];
      return {
        ...prev,
        leaveDates: {
          ...prev.leaveDates,
          [date]: nextList,
        },
      };
    });
    notify("Attendance updated.");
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

  const handleSaveCloudSyncUrl = async (url: string) => {
    if (!url) {
      updateState((prev) => ({
        ...prev,
        settings: { ...prev.settings, cloudSyncUrl: "" },
      }));
      setSyncStatus("local");
      notify("Switched to Local Mode.");
      return;
    }

    setSyncStatus("syncing");
    const nextState: TrackerState = {
      ...state,
      settings: { ...state.settings, cloudSyncUrl: url },
      updatedAt: new Date().toISOString(),
    };
    const remote = await pullStateFromCloud(url);
    if (remote) {
      const merged: TrackerState = {
        ...remote,
        settings: { ...remote.settings, cloudSyncUrl: url },
      };
      setState(merged);
      saveTrackerState(merged);
      setSyncStatus("connected");
      notify("Connected to live Cloud Sync!");
    } else {
      const pushed = await pushStateToCloud(url, nextState);
      if (pushed) {
        setState(nextState);
        saveTrackerState(nextState);
        setSyncStatus("connected");
        notify("Cloud Sync connected & data uploaded!");
      } else {
        setSyncStatus("error");
        notify("Could not connect. Check Firebase URL & public/test rules.");
      }
    }
  };

  const handleManualPullCloud = async () => {
    if (!state.settings.cloudSyncUrl) return;
    setSyncStatus("syncing");
    const remote = await pullStateFromCloud(state.settings.cloudSyncUrl);
    if (remote) {
      setState(remote);
      saveTrackerState(remote);
      setSyncStatus("connected");
      notify("Synced latest data from cloud!");
    } else {
      setSyncStatus("error");
      notify("Cloud refresh failed.");
    }
  };

  const handleAddClient = (clientData: Omit<ClientItem, "id">) => {
    const newClient: ClientItem = {
      ...clientData,
      id: generateId("cli"),
    };
    updateState((prev) => ({
      ...prev,
      clients: [...prev.clients, newClient],
    }));
    notify(`Client "${newClient.name}" added!`);
  };

  const handleDeleteClient = (id: string) => {
    updateState((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== id),
    }));
    notify("Client removed.");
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
    updateState(() => next);
    notify("Backup data restored!");
  };

  const handleClearEntries = () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "Clear all work entries? Your team, clients, and targets will be kept."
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
    updateState(() => fresh);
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
  const userPerms = isAdmin
    ? ADMIN_PERMISSIONS
    : { ...DEFAULT_MEMBER_PERMISSIONS, ...(currentUser.permissions || {}) };
  const roleMeta = ROLE_META[currentUser.role];

  const todayEntries = state.entries.filter((e) => e.date === selectedDate);
  const myTodayEntries = todayEntries.filter(
    (e) => e.memberId === currentUser.id
  );
  const todayTarget = state.settings.categories.reduce(
    (sum, c) => sum + c.daily,
    0
  );
  const todayCreated = todayEntries
    .filter((e) => e.kind === "created")
    .reduce((s, e) => s + e.count, 0);
  const todayRemaining = Math.max(0, todayTarget - todayCreated);
  const completionPct =
    todayTarget > 0
      ? Math.min(100, Math.round((todayCreated / todayTarget) * 100))
      : 0;

  const myTodayTarget =
    currentUser.dailyTarget && currentUser.dailyTarget > 0
      ? currentUser.dailyTarget
      : currentUser.role === "posting"
      ? todayTarget
      : getCategoryMeta(state.settings.categories, currentUser.role).daily;
  const myTodayDone = myTodayEntries.reduce((s, e) => s + e.count, 0);
  const myTodayRemaining = Math.max(0, myTodayTarget - myTodayDone);
  const myCompletionPct =
    myTodayTarget > 0
      ? Math.min(100, Math.round((myTodayDone / myTodayTarget) * 100))
      : 0;

  const activeTeam = state.team.filter((m) => m.active);
  const todayLeaveList = state.leaveDates[selectedDate] || [];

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
      badge:
        (userPerms.canSeeAllActivity ? todayEntries.length : myTodayEntries.length) > 0
          ? userPerms.canSeeAllActivity
            ? todayEntries.length
            : myTodayEntries.length
          : undefined,
    },
    ...(userPerms.canSeeClientsTab
      ? [
          {
            id: "clients" as ActiveTab,
            label: "Clients",
            icon: <Briefcase size={18} />,
            badge: state.clients.length,
          },
        ]
      : []),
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
    ...(userPerms.canSeeReportsTab
      ? [
          {
            id: "reports" as ActiveTab,
            label: "Reports & Sync",
            icon: <FileBarChart2 size={18} />,
          },
        ]
      : []),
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
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "4px 8px",
                fontSize: "0.72rem",
                fontWeight: 700,
                color:
                  syncStatus === "connected"
                    ? "var(--posting)"
                    : "var(--text-muted)",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Cloud size={13} />
                {syncStatus === "connected"
                  ? "Cloud Sync Live"
                  : syncStatus === "syncing"
                  ? "Syncing..."
                  : "Local Storage"}
              </span>
            </div>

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
                  : activeTab === "clients"
                  ? "Clients"
                  : activeTab === "team"
                  ? "Team & IDs"
                  : activeTab === "targets"
                  ? "Targets"
                  : "Reports & Sync"}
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
                    placeholder="Search client, team, video..."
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
              clients={state.clients}
              team={state.team}
              entries={state.entries}
              assignedTargets={state.assignedTargets || []}
              todos={state.todos || []}
              checkedSlots={state.checkedSlots || {}}
              leaveDates={state.leaveDates}
              selectedDate={selectedDate}
              searchQuery={searchQuery}
              currentUser={currentUser}
              canManageTeam={canManageTeam}
              onGoToAddWork={() => setActiveTab("add")}
              onGoToTeam={() => setActiveTab("team")}
              onGoToTargets={() => setActiveTab("targets")}
              onOpenMemberLog={(member) => setActiveMemberModalId(member.id)}
              onToggleLeave={handleToggleLeave}
              onUpdateApproval={handleUpdateApproval}
              onQuickAdd={handleQuickAdd}
              onToggleTargetSlot={handleToggleTargetSlot}
              onAddTodo={handleAddTodo}
              onToggleTodo={handleToggleTodo}
              onDeleteTodo={handleDeleteTodo}
              onDeleteEntry={handleDeleteEntry}
            />
          )}

          {activeTab === "add" && (
            <WorkEntryPanel
              currentUser={currentUser}
              settings={state.settings}
              clients={state.clients}
              entries={state.entries}
              selectedDate={selectedDate}
              onAddEntry={handleAddEntry}
              onDeleteEntry={handleDeleteEntry}
            />
          )}

          {activeTab === "clients" && userPerms.canSeeClientsTab && (
            <ClientsPanel
              clients={state.clients}
              categories={state.settings.categories}
              team={state.team}
              entries={state.entries}
              selectedDate={selectedDate}
              isAdmin={isAdmin}
              onAddClient={handleAddClient}
              onUpdateClient={(id, updates) => {
                updateState((prev) => ({
                  ...prev,
                  clients: prev.clients.map((c) =>
                    c.id === id ? { ...c, ...updates } : c
                  ),
                }));
                notify("Client targets updated!");
              }}
              onDeleteClient={handleDeleteClient}
              onAddEntry={handleAddEntry}
              onUpdateApproval={handleUpdateApproval}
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
              team={state.team}
              clients={state.clients}
              entries={state.entries}
              assignedTargets={state.assignedTargets || []}
              selectedDate={selectedDate}
              onSaveSettings={handleSaveSettings}
              onAddAssignedTarget={handleAddAssignedTarget}
              onDeleteAssignedTarget={handleDeleteAssignedTarget}
              onUpdateMemberTarget={(memberId, dailyTarget) => {
                updateState((prev) => ({
                  ...prev,
                  team: prev.team.map((m) =>
                    m.id === memberId ? { ...m, dailyTarget } : m
                  ),
                }));
              }}
              onUpdateClientTarget={(clientId, monthlyTarget) => {
                updateState((prev) => ({
                  ...prev,
                  clients: prev.clients.map((c) =>
                    c.id === clientId
                      ? {
                          ...c,
                          monthlyTarget,
                          dailyTarget: Math.max(
                            1,
                            Math.round(monthlyTarget / 25)
                          ),
                          weeklyTarget: Math.max(
                            1,
                            Math.round(monthlyTarget / 4)
                          ),
                        }
                      : c
                  ),
                }));
              }}
              onAddClient={handleAddClient}
            />
          )}

          {activeTab === "reports" && userPerms.canSeeReportsTab && (
            <ReportsPanel
              state={state}
              currentUser={currentUser}
              syncStatus={syncStatus}
              onSaveCloudSyncUrl={handleSaveCloudSyncUrl}
              onManualPullCloud={handleManualPullCloud}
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
                {userPerms.canSeeReportsTab && (
                  <button
                    type="button"
                    className="icon-circle-btn"
                    onClick={() => setActiveTab("reports")}
                    title="Reports & Sync"
                  >
                    <Bell size={17} />
                  </button>
                )}
              </div>
              <div
                className="avatar-circle"
                style={{ background: AVATAR_GRADIENTS[0] }}
                title={`${currentUser.name} (${roleMeta.label})`}
              >
                {getInitials(currentUser.name)}
              </div>
            </div>

            {userPerms.canSeeTeamBoard ? (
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
                      const isOnLeave = todayLeaveList.includes(m.id);
                      const done = todayEntries
                        .filter((e) => e.memberId === m.id)
                        .reduce((s, e) => s + e.count, 0);
                      const assigned = m.dailyTarget ?? 0;
                      const left = isOnLeave ? 0 : Math.max(0, assigned - done);
                      const mRole = ROLE_META[m.role];
                      return (
                        <div
                          key={m.id}
                          className="team-mini-row"
                          style={{
                            cursor: isAdmin ? "pointer" : "default",
                            opacity: isOnLeave ? 0.65 : 1,
                          }}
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
                                {isOnLeave
                                  ? "On Leave"
                                  : `${mRole.shortLabel} · ${done}/${assigned} done`}
                              </div>
                            </div>
                          </div>
                          <span
                            className="mono"
                            style={{
                              fontWeight: 800,
                              fontSize: "0.74rem",
                              color: isOnLeave
                                ? "#2563EB"
                                : left > 0
                                ? "var(--pink)"
                                : "var(--posting)",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {isOnLeave
                              ? "Leave"
                              : left > 0
                              ? `${left} left`
                              : "Done"}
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
            ) : (
              <div>
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: "0.95rem",
                    marginBottom: 4,
                  }}
                >
                  My Daily Status
                </div>
                <p className="form-hint" style={{ marginBottom: 12 }}>
                  Your personal progress for today.
                </p>
                <div className="team-mini-row" style={{ cursor: "default" }}>
                  <div className="team-mini-left">
                    <div
                      className="avatar-circle"
                      style={{
                        width: 34,
                        height: 34,
                        fontSize: "0.74rem",
                        background: AVATAR_GRADIENTS[0],
                      }}
                    >
                      {getInitials(currentUser.name)}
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
                        {currentUser.name}
                      </div>
                      <div className="form-hint" style={{ fontSize: "0.72rem" }}>
                        {roleMeta.shortLabel} · {myTodayDone}/{myTodayTarget} done
                      </div>
                    </div>
                  </div>
                  <span
                    className="mono"
                    style={{
                      fontWeight: 800,
                      fontSize: "0.74rem",
                      color:
                        myTodayRemaining > 0 ? "var(--pink)" : "var(--posting)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {myTodayRemaining > 0 ? `${myTodayRemaining} left` : "Done"}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="promo-glass-card">
            <div className="promo-blob-1" />
            <div className="promo-blob-2" />
            <div style={{ position: "relative", zIndex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: "0.98rem" }}>
                {userPerms.canSeeAgencyStats
                  ? `Today: ${completionPct}% Done`
                  : `My Today: ${myCompletionPct}% Done`}
              </div>
              <p
                style={{
                  fontSize: "0.78rem",
                  color: "var(--text-secondary)",
                  marginTop: 5,
                  maxWidth: 190,
                }}
              >
                {userPerms.canSeeAgencyStats ? (
                  <>
                    {todayCreated} completed,{" "}
                    <strong>{todayRemaining} remaining</strong> out of{" "}
                    {todayTarget} daily target.
                  </>
                ) : (
                  <>
                    {myTodayDone} completed,{" "}
                    <strong>{myTodayRemaining} remaining</strong> out of{" "}
                    {myTodayTarget} daily target.
                  </>
                )}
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
          categories={state.settings.categories}
          clients={state.clients}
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

        {userPerms.canSeeClientsTab && (
          <button
            type="button"
            className={`mobile-nav-btn ${activeTab === "clients" ? "active" : ""}`}
            onClick={() => setActiveTab("clients")}
          >
            <Briefcase size={20} />
            <span>Clients</span>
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

        {isAdmin ? (
          <button
            type="button"
            className={`mobile-nav-btn ${activeTab === "targets" ? "active" : ""}`}
            onClick={() => setActiveTab("targets")}
          >
            <Target size={20} />
            <span>Targets</span>
          </button>
        ) : canManageTeam ? (
          <button
            type="button"
            className={`mobile-nav-btn ${activeTab === "team" ? "active" : ""}`}
            onClick={() => setActiveTab("team")}
          >
            <Users size={20} />
            <span>Team</span>
          </button>
        ) : null}

        {userPerms.canSeeReportsTab && (
          <button
            type="button"
            className={`mobile-nav-btn ${activeTab === "reports" ? "active" : ""}`}
            onClick={() => setActiveTab("reports")}
          >
            <FileBarChart2 size={20} />
            <span>Reports</span>
          </button>
        )}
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
