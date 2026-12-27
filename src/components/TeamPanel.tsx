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
} from "lucide-react";
import { ROLE_META, TeamMember, UserRole } from "@/types/tracker";

interface TeamPanelProps {
  team: TeamMember[];
  currentUserId: string;
  onAddMember: (member: Omit<TeamMember, "id" | "createdAt">) => void;
  onToggleActive: (id: string) => void;
  onDeleteMember: (id: string) => void;
  onCopySuccess: (msg: string) => void;
}

const ROLES: UserRole[] = ["video", "graphic", "reel", "posting", "admin"];

export default function TeamPanel({
  team,
  currentUserId,
  onAddMember,
  onToggleActive,
  onDeleteMember,
  onCopySuccess,
}: TeamPanelProps) {
  const [name, setName] = useState("");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("video");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanId = loginId.trim().toLowerCase().replace(/\s+/g, "");
    if (!cleanId) {
      setError("Login ID zaroori hai.");
      return;
    }

    if (team.some((m) => m.loginId.toLowerCase() === cleanId)) {
      setError(`Login ID "${cleanId}" pehle se exist karta hai.`);
      return;
    }

    if (password.trim().length < 3) {
      setError("Password kam se kam 3 characters ka hona chahiye.");
      return;
    }

    onAddMember({
      name: name.trim(),
      loginId: cleanId,
      password: password.trim(),
      role,
      phone: phone.trim() || undefined,
      active: true,
    });

    setName("");
    setLoginId("");
    setPassword("");
    setPhone("");
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyCredentials = async (m: TeamMember) => {
    const text = `Mela Work Tracker Login\nName: ${m.name}\nRole: ${ROLE_META[m.role].label}\nLogin ID: ${m.loginId}\nPassword: ${m.password}`;
    try {
      await navigator.clipboard.writeText(text);
      onCopySuccess(`${m.name} ka ID & Password copy ho gaya!`);
    } catch {
      onCopySuccess(`ID: ${m.loginId} | Pass: ${m.password}`);
    }
  };

  const activeAdminCount = team.filter((m) => m.role === "admin" && m.active).length;

  return (
    <div className="stack-lg">
      <div className="section-header">
        <div>
          <h1 className="section-title">Team & Login ID / Password</h1>
          <p className="section-sub">
            Video, Graphic, Reel aur Posting team members add karein aur unka
            Login ID & Password banayein.
          </p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        {/* Add Team Member Form */}
        <div className="card">
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, marginBottom: 14 }}>
            Naya Team Member Add Karein
          </h2>

          <form onSubmit={handleSubmit} className="stack-md">
            {error && (
              <div className="alert alert-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="member-name" className="form-label">
                Member Name
              </label>
              <input
                id="member-name"
                type="text"
                className="input"
                placeholder="e.g. Rohit Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="member-role" className="form-label">
                Work Role (Kaunsi entry dalega?)
              </label>
              <select
                id="member-role"
                className="select"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_META[r].label} — {ROLE_META[r].description}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="member-login-id" className="form-label">
                  Login ID (Username)
                </label>
                <input
                  id="member-login-id"
                  type="text"
                  className="input mono"
                  placeholder="e.g. rohit_video"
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
                  placeholder="e.g. mela2026"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="member-phone" className="form-label">
                Phone / WhatsApp (Optional)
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

            <button
              id="add-team-member-btn"
              type="submit"
              className="btn btn-primary btn-full"
            >
              <UserPlus size={16} />
              Team Member Add Karein
            </button>
          </form>
        </div>

        {/* Team List Table */}
        <div className="card">
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800 }}>
              All Team Members ({team.length})
            </h2>
            <p className="form-hint">
              Copy icon click karke ID/Password WhatsApp par share kar sakte
              hain.
            </p>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name & Role</th>
                  <th>Login ID / Pass</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {team.map((m) => {
                  const roleMeta = ROLE_META[m.role];
                  const isRevealed = Boolean(revealedIds[m.id]);
                  const isLastAdmin =
                    m.role === "admin" && m.active && activeAdminCount <= 1;
                  const isSelf = m.id === currentUserId;

                  return (
                    <tr
                      key={m.id}
                      style={{ opacity: m.active ? 1 : 0.55 }}
                    >
                      <td>
                        <div style={{ fontWeight: 700 }}>
                          {m.name} {isSelf && <span className="form-hint">(You)</span>}
                        </div>
                        <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                          <span
                            className="pill"
                            style={{
                              background: roleMeta.bg,
                              color: roleMeta.color,
                            }}
                          >
                            {roleMeta.label}
                          </span>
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
                      </td>

                      <td>
                        <div className="mono" style={{ fontWeight: 700, fontSize: "0.84rem" }}>
                          ID: {m.loginId}
                        </div>
                        <div
                          className="mono"
                          style={{
                            fontSize: "0.8rem",
                            color: "var(--text-secondary)",
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <span>
                            Pass: {isRevealed ? m.password : "••••••"}
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: "2px 4px" }}
                            onClick={() => toggleReveal(m.id)}
                            title={isRevealed ? "Hide" : "Show"}
                          >
                            {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                        </div>
                      </td>

                      <td>
                        <div style={{ display: "flex", gap: 4 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => copyCredentials(m)}
                            title="Copy ID & Password"
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onToggleActive(m.id)}
                            disabled={isLastAdmin || isSelf}
                            title={m.active ? "Disable account" : "Enable account"}
                          >
                            <Power size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-soft btn-sm"
                            onClick={() => onDeleteMember(m.id)}
                            disabled={isLastAdmin || isSelf}
                            title="Delete member"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
