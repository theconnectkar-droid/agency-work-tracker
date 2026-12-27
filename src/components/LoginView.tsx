"use client";

import React, { useState } from "react";
import { Sparkles, Eye, EyeOff, LogIn, AlertCircle } from "lucide-react";
import { TeamMember } from "@/types/tracker";

interface LoginViewProps {
  melaName: string;
  team: TeamMember[];
  onLogin: (member: TeamMember) => void;
}

export default function LoginView({ melaName, team, onLogin }: LoginViewProps) {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedId = loginId.trim().toLowerCase();
    const matched = team.find(
      (m) => m.loginId.toLowerCase() === trimmedId && m.password === password
    );

    if (!matched) {
      setError("Invalid Login ID or Password. Please try again.");
      return;
    }

    if (!matched.active) {
      setError("This account has been disabled by an Admin.");
      return;
    }

    onLogin(matched);
  };

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="brand-mark">
          <div className="brand-icon">
            <Sparkles size={22} />
          </div>
          <div>
            <div className="brand-text-title">{melaName}</div>
            <div className="brand-text-sub">ConnectKar Agency Work Tracker</div>
          </div>
        </div>

        <h1 className="login-heading">Team Sign In</h1>
        <p className="login-sub">
          Enter your assigned Login ID and Password to continue.
        </p>

        <form onSubmit={handleSubmit} className="stack-md">
          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="login-id" className="form-label">
              Login ID
            </label>
            <input
              id="login-id"
              type="text"
              className="input"
              placeholder="Enter your Login ID"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">
              Password
            </label>
            <div style={{ position: "relative" }}>
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                className="input"
                style={{ paddingRight: "42px" }}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: "8px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  border: "none",
                  background: "transparent",
                  color: "var(--text-muted)",
                  cursor: "pointer",
                  padding: "4px",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            id="login-submit-btn"
            type="submit"
            className="btn btn-primary btn-full"
          >
            <LogIn size={17} />
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}
