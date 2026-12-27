"use client";

import React, { useState } from "react";
import {
  UserPlus,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Power,
  AlertCircle,
  Pencil,
  Check,
  X,
  Wand2,
  MessageCircle,
  ShieldCheck,
  Plus,
} from "lucide-react";
import {
  ADMIN_PERMISSIONS,
  DEFAULT_MEMBER_PERMISSIONS,
  MemberPermissions,
  ROLE_META,
  TeamMember,
  UserRole,
  WorkEntry,
} from "@/types/tracker";

const PERMISSION_OPTIONS: {
  key: keyof MemberPermissions;
  label: string;
}[] = [
  { key: "canSeeAgencyStats", label: "Agency KPIs & Chart" },
  { key: "canSeeTeamBoard", label: "Other Team Members" },
  { key: "canSeeClientsTab", label: "Clients Tab" },
  { key: "canSeeReportsTab", label: "Reports & Sync Tab" },
  { key: "canSeeAllActivity", label: "All Team Activity Feed" },
];

interface TeamPanelProps {
  team: TeamMember[];
  entries: WorkEntry[];
  selectedDate: string;
  currentUser: TeamMember;
  onAddMember: (member: Omit<TeamMember, "id" | "createdAt">) => void;
  onUpdateMember: (
    id: string,
    updates: Partial<Omit<TeamMember, "id" | "createdAt">>
  ) => void;
  onToggleActive: (id: string) => void;
  onDeleteMember: (id: string) => void;
  onOpenMemberLog: (member: TeamMember) => void;
  onCopySuccess: (msg: string) => void;
}

const ROLES: UserRole[] = [
  "video",
  "graphic",
  "reel",
  "ads",
  "creator",
  "posting",
  "admin",
];

export default function TeamPanel({
  team,
  entries,
  selectedDate,
  currentUser,
  onAddMember,
  onUpdateMember,
  onToggleActive,
  onDeleteMember,
  onOpenMemberLog,
  onCopySuccess,
}: TeamPanelProps) {
  const isAdmin = currentUser.role === "admin";

  const [name, setName] = useState("");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("video");
  const [dailyTarget, setDailyTarget] = useState<number>(5);
  const [phone, setPhone] = useState("");
  const [canManageTeam, setCanManageTeam] = useState(false);
  const [permissions, setPermissions] = useState<MemberPermissions>({
    ...DEFAULT_MEMBER_PERMISSIONS,
  });
  const [error, setError] = useState("");

  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{
    name: string;
    loginId: string;
    password: string;
    role: UserRole;
    dailyTarget: number;
    phone: string;
    canManageTeam: boolean;
    permissions: MemberPermissions;
  } | null>(null);
  const [editError, setEditError] = useState("");

  const todayEntries = entries.filter((e) => e.date === selectedDate);

  const autoGenerateCreds = () => {
    const baseName = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 8);
    const prefix = baseName || role;
    let candidate = `${prefix}_${role.slice(0, 3)}`;
    let suffix = 1;
    while (team.some((m) => m.loginId.toLowerCase() === candidate)) {
      candidate = `${prefix}${suffix}`;
      suffix += 1;
    }
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    setLoginId(candidate);
    setPassword(pin);
    setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanId = loginId.trim().toLowerCase().replace(/\s+/g, "");
    if (!name.trim()) {
      setError("Please enter the member's name.");
      return;
    }
    if (!cleanId) {
      setError("Login ID is required.");
      return;
    }
    if (team.some((m) => m.loginId.toLowerCase() === cleanId)) {
      setError(`Login ID "${cleanId}" is already in use.`);
      return;
    }
    if (password.trim().length < 3) {
      setError("Password must be at least 3 characters long.");
      return;
    }

    const finalRole = !isAdmin && role === "admin" ? "video" : role;
    onAddMember({
      name: name.trim(),
      loginId: cleanId,
      password: password.trim(),
      role: finalRole,
      dailyTarget: Math.max(0, Math.floor(Number(dailyTarget) || 0)),
      phone: phone.trim() || undefined,
      canManageTeam: finalRole === "admin" ? true : canManageTeam,
      permissions:
        finalRole === "admin" ? { ...ADMIN_PERMISSIONS } : { ...permissions },
      active: true,
    });

    setName("");
    setLoginId("");
    setPassword("");
    setDailyTarget(5);
    setPhone("");
    setCanManageTeam(false);
    setPermissions({ ...DEFAULT_MEMBER_PERMISSIONS });
  };

  const startEdit = (m: TeamMember) => {
    setEditingId(m.id);
    setEditError("");
    setEditForm({
      name: m.name,
      loginId: m.loginId,
      password: m.password,
      role: m.role,
      dailyTarget: m.dailyTarget ?? 0,
      phone: m.phone ?? "",
      canManageTeam: Boolean(m.canManageTeam || m.role === "admin"),
      permissions:
        m.role === "admin"
          ? { ...ADMIN_PERMISSIONS }
          : {
              ...DEFAULT_MEMBER_PERMISSIONS,
              ...(m.permissions || {}),
            },
    });
  };

  const saveEdit = (id: string) => {
    if (!editForm) return;
    setEditError("");

    const cleanId = editForm.loginId.trim().toLowerCase().replace(/\s+/g, "");
    if (
      !editForm.name.trim() ||
      !cleanId ||
      editForm.password.trim().length < 3
    ) {
      setEditError("Name, Login ID, and a 3+ character Password are required.");
      return;
    }

    const duplicate = team.some(
      (m) => m.id !== id && m.loginId.toLowerCase() === cleanId
    );
    if (duplicate) {
      setEditError(
        `Login ID "${cleanId}" is already assigned to another member.`
      );
      return;
    }

    onUpdateMember(id, {
      name: editForm.name.trim(),
      loginId: cleanId,
      password: editForm.password.trim(),
      role: editForm.role,
      dailyTarget: Math.max(0, Math.floor(Number(editForm.dailyTarget) || 0)),
      phone: editForm.phone.trim() || undefined,
      canManageTeam:
        editForm.role === "admin" ? true : editForm.canManageTeam,
      permissions:
        editForm.role === "admin"
          ? { ...ADMIN_PERMISSIONS }
          : { ...editForm.permissions },
    });

    setEditingId(null);
    setEditForm(null);
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const buildShareText = (m: TeamMember) => {
    const appUrl =
      typeof window !== "undefined"
        ? window.location.origin + window.location.pathname
        : "https://theconnectkar-droid.github.io/agency-work-tracker/";
    return `Agency Work Tracker Login\nLink: ${appUrl}\nName: ${m.name}\nRole: ${ROLE_META[m.role].label}\nDaily Target: ${m.dailyTarget ?? 0}\nLogin ID: ${m.loginId}\nPassword: ${m.password}`;
  };

  const copyCredentials = async (m: TeamMember) => {
    const text = buildShareText(m);
    try {
      await navigator.clipboard.writeText(text);
      onCopySuccess(`Copied login link & credentials for ${m.name}!`);
    } catch {
      onCopySuccess(`ID: ${m.loginId} | Pass: ${m.password}`);
    }
  };

  const shareOnWhatsApp = (m: TeamMember) => {
    const text = encodeURIComponent(buildShareText(m));
    const cleanPhone = (m.phone || "").replace(/\D/g, "");
    const url = cleanPhone
      ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}?text=${text}`
      : `https://wa.me/?text=${text}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const activeAdminCount = team.filter(
    (m) => m.role === "admin" && m.active
  ).length;
  const assignableRoles = isAdmin
    ? ROLES
    : ROLES.filter((r) => r !== "admin");

  return (
    <div className="stack-lg">
      <div className="section-header">
        <div>
          <h1 className="section-title">Team, Tasks & Login Credentials</h1>
          <p className="section-sub">
            Assign daily tasks, create Login IDs & Passwords, and log work
            directly inside any team member.
          </p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        {/* Add Team Member Form */}
        <div className="card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              marginBottom: 14,
              flexWrap: "wrap",
            }}
          >
            <h2 style={{ fontSize: "1.08rem", fontWeight: 800 }}>
              Create New Team Member
            </h2>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={autoGenerateCreds}
            >
              <Wand2 size={14} />
              Auto-Generate ID & Pass
            </button>
          </div>

          <form onSubmit={handleSubmit} className="stack-md">
            {error && (
              <div className="alert alert-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="member-name" className="form-label">
                  Member Name
                </label>
                <input
                  id="member-name"
                  type="text"
                  className="input"
                  placeholder="e.g. Rohit (Video)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="member-daily-target" className="form-label">
                  Daily Task Target
                </label>
                <input
                  id="member-daily-target"
                  type="number"
                  min={0}
                  className="input mono"
                  placeholder="e.g. 5"
                  value={dailyTarget}
                  onChange={(e) =>
                    setDailyTarget(Math.max(0, Number(e.target.value) || 0))
                  }
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Select Role</label>
              <div className="chip-row">
                {assignableRoles.map((r) => {
                  const meta = ROLE_META[r];
                  const active = role === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setRole(r)}
                      style={{
                        background: active ? meta.color : "var(--bg-canvas)",
                        color: active ? "#fff" : "var(--text)",
                        borderColor: active
                          ? meta.color
                          : "var(--border-strong)",
                      }}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
              <div className="form-hint">{ROLE_META[role].description}</div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="member-login-id" className="form-label">
                  Login ID
                </label>
                <input
                  id="member-login-id"
                  type="text"
                  className="input mono"
                  placeholder="e.g. rohit1"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="member-password" className="form-label">
                  Password
                </label>
                <input
                  id="member-password"
                  type="text"
                  className="input mono"
                  placeholder="e.g. 1234"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="member-phone" className="form-label">
                WhatsApp Number (Optional — for direct sharing)
              </label>
              <input
                id="member-phone"
                type="tel"
                className="input"
                placeholder="e.g. 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            {isAdmin && role !== "admin" && (
              <>
                <label className="checkbox-card">
                  <input
                    type="checkbox"
                    checked={canManageTeam}
                    onChange={(e) => setCanManageTeam(e.target.checked)}
                  />
                  <div>
                    <div style={{ fontSize: "0.84rem", fontWeight: 700 }}>
                      Allow Creating & Editing Team IDs / Passwords
                    </div>
                    <div className="form-hint">
                      When enabled, this member can also create and edit login
                      credentials for other team members.
                    </div>
                  </div>
                </label>

                <div
                  className="form-group"
                  style={{
                    background: "rgba(255,255,255,0.5)",
                    border: "1px solid var(--border-strong)",
                    borderRadius: 14,
                    padding: 12,
                  }}
                >
                  <div style={{ fontSize: "0.82rem", fontWeight: 800 }}>
                    What Can This Member See? (Admin Control)
                  </div>
                  <div className="form-hint" style={{ marginBottom: 6 }}>
                    By default, members only see their own Daily/Monthly To-Do &
                    Assigned Targets. Turn ON extra sections below:
                  </div>
                  <div className="chip-row">
                    {PERMISSION_OPTIONS.map((opt) => {
                      const active = permissions[opt.key];
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          className={`chip-btn ${active ? "active" : ""}`}
                          style={{ padding: "6px 11px", fontSize: "0.75rem" }}
                          onClick={() =>
                            setPermissions((prev) => ({
                              ...prev,
                              [opt.key]: !prev[opt.key],
                            }))
                          }
                        >
                          {active ? "✓ " : ""}
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <button
              id="add-team-member-btn"
              type="submit"
              className="btn btn-primary btn-full"
            >
              <UserPlus size={16} />
              Save Team Member
            </button>
          </form>
        </div>

        {/* Team List */}
        <div className="card">
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: "1.08rem", fontWeight: 800 }}>
              All Team Members ({team.length})
            </h2>
            <p className="form-hint">
              Click Log Work to enter updates inside any member, or Edit ID/Pass
              to update their daily task target & credentials.
            </p>
          </div>

          <div className="stack-md">
            {team.map((m) => {
              const roleMeta = ROLE_META[m.role];
              const isRevealed = Boolean(revealedIds[m.id]);
              const isEditing = editingId === m.id && editForm;
              const isLastAdmin =
                m.role === "admin" && m.active && activeAdminCount <= 1;
              const isSelf = m.id === currentUser.id;
              const canEditThisMember = isAdmin || m.role !== "admin";

              const doneToday = todayEntries
                .filter((e) => e.memberId === m.id)
                .reduce((s, e) => s + e.count, 0);
              const assignedToday = m.dailyTarget ?? 0;
              const remainingToday = Math.max(0, assignedToday - doneToday);

              if (isEditing && editForm) {
                return (
                  <div key={m.id} className="edit-box">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <strong style={{ fontSize: "0.9rem" }}>
                        Edit Member: {m.name}
                      </strong>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setEditingId(null);
                          setEditForm(null);
                        }}
                      >
                        <X size={14} /> Cancel
                      </button>
                    </div>

                    {editError && (
                      <div className="alert alert-error">{editError}</div>
                    )}

                    <div className="grid-2">
                      <div className="form-group">
                        <label className="form-label">Name</label>
                        <input
                          type="text"
                          className="input"
                          value={editForm.name}
                          onChange={(e) =>
                            setEditForm({ ...editForm, name: e.target.value })
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Daily Task Target</label>
                        <input
                          type="number"
                          min={0}
                          className="input mono"
                          value={editForm.dailyTarget}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              dailyTarget: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Role</label>
                        <select
                          className="select"
                          value={editForm.role}
                          disabled={isLastAdmin}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              role: e.target.value as UserRole,
                            })
                          }
                        >
                          {assignableRoles.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_META[r].label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label">WhatsApp Phone</label>
                        <input
                          type="tel"
                          className="input"
                          value={editForm.phone}
                          onChange={(e) =>
                            setEditForm({ ...editForm, phone: e.target.value })
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Login ID</label>
                        <input
                          type="text"
                          className="input mono"
                          value={editForm.loginId}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              loginId: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                          type="text"
                          className="input mono"
                          value={editForm.password}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              password: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    {isAdmin && editForm.role !== "admin" && (
                      <>
                        <label className="checkbox-card">
                          <input
                            type="checkbox"
                            checked={editForm.canManageTeam}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                canManageTeam: e.target.checked,
                              })
                            }
                          />
                          <span style={{ fontSize: "0.82rem", fontWeight: 700 }}>
                            Allow Creating & Editing Team IDs / Passwords
                          </span>
                        </label>

                        <div
                          className="form-group"
                          style={{
                            background: "rgba(255,255,255,0.6)",
                            border: "1px solid var(--border-strong)",
                            borderRadius: 12,
                            padding: 10,
                          }}
                        >
                          <div style={{ fontSize: "0.78rem", fontWeight: 800 }}>
                            Visible Sections for {editForm.name}
                          </div>
                          <div className="chip-row" style={{ marginTop: 4 }}>
                            {PERMISSION_OPTIONS.map((opt) => {
                              const active = editForm.permissions[opt.key];
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  className={`chip-btn ${active ? "active" : ""}`}
                                  style={{
                                    padding: "5px 10px",
                                    fontSize: "0.73rem",
                                  }}
                                  onClick={() =>
                                    setEditForm({
                                      ...editForm,
                                      permissions: {
                                        ...editForm.permissions,
                                        [opt.key]: !active,
                                      },
                                    })
                                  }
                                >
                                  {active ? "✓ " : ""}
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => saveEdit(m.id)}
                    >
                      <Check size={14} /> Save Changes
                    </button>
                  </div>
                );
              }

              return (
                <div
                  key={m.id}
                  className="feed-item"
                  style={{
                    opacity: m.active ? 1 : 0.55,
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      width: "100%",
                      gap: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
                        {m.name}{" "}
                        {isSelf && <span className="form-hint">(You)</span>}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: 6,
                          marginTop: 5,
                          flexWrap: "wrap",
                        }}
                      >
                        <span
                          className="pill"
                          style={{
                            background: roleMeta.bg,
                            color: roleMeta.color,
                          }}
                        >
                          {roleMeta.label}
                        </span>
                        {m.role !== "admin" && (
                          <span
                            className="pill mono"
                            style={{
                              background:
                                remainingToday > 0
                                  ? "var(--pink-soft)"
                                  : "var(--posting-bg)",
                              color:
                                remainingToday > 0
                                  ? "var(--pink)"
                                  : "var(--posting)",
                            }}
                          >
                            {doneToday}/{assignedToday} Done · {remainingToday}{" "}
                            Left
                          </span>
                        )}
                        {(m.canManageTeam || m.role === "admin") && (
                          <span
                            className="pill"
                            style={{
                              background: "var(--accent-soft)",
                              color: "var(--accent)",
                            }}
                          >
                            <ShieldCheck size={12} /> Team Manager
                          </span>
                        )}
                        {!m.active && (
                          <span
                            className="pill"
                            style={{
                              background: "var(--danger-bg)",
                              color: "var(--danger)",
                            }}
                          >
                            Disabled
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className="mono"
                      style={{
                        background: "rgba(244, 241, 250, 0.8)",
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius-sm)",
                        padding: "6px 10px",
                        fontSize: "0.8rem",
                      }}
                    >
                      <div>
                        ID: <strong>{m.loginId}</strong>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <span>
                          Pass:{" "}
                          <strong>{isRevealed ? m.password : "••••"}</strong>
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ padding: "1px 4px" }}
                          onClick={() => toggleReveal(m.id)}
                          title={isRevealed ? "Hide" : "Show"}
                        >
                          {isRevealed ? (
                            <EyeOff size={13} />
                          ) : (
                            <Eye size={13} />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 6,
                      flexWrap: "wrap",
                      width: "100%",
                    }}
                  >
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onOpenMemberLog(m)}
                      >
                        <Plus size={13} /> Log Work
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-whatsapp btn-sm"
                      onClick={() => shareOnWhatsApp(m)}
                    >
                      <MessageCircle size={13} /> WhatsApp
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => copyCredentials(m)}
                    >
                      <Copy size={13} /> Copy
                    </button>
                    {canEditThisMember && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => startEdit(m)}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                    )}
                    {canEditThisMember && !isLastAdmin && !isSelf && (
                      <>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onToggleActive(m.id)}
                          title={m.active ? "Disable" : "Enable"}
                        >
                          <Power size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-soft btn-sm"
                          onClick={() => onDeleteMember(m.id)}
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
