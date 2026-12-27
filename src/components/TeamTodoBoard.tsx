"use client";

import React, { useState } from "react";
import {
  Check,
  CheckSquare,
  Plus,
  Trash2,
  Calendar,
  CalendarDays,
} from "lucide-react";
import {
  AssignedTarget,
  ClientItem,
  CustomTodo,
  MelaSettings,
  TeamMember,
  WorkCategory,
  WorkEntry,
  getCategoryMeta,
} from "@/types/tracker";
import { formatReadableDate, getMonthInfo } from "@/lib/storage";

interface TeamTodoBoardProps {
  currentUser: TeamMember;
  settings: MelaSettings;
  clients: ClientItem[];
  entries: WorkEntry[];
  assignedTargets: AssignedTarget[];
  todos: CustomTodo[];
  selectedDate: string;
  onQuickAdd: (
    kind: "created" | "posted",
    category: WorkCategory,
    clientIdOverride?: string,
    memberIdOverride?: string
  ) => void;
  onUndoLatestEntry: (
    memberId: string,
    kind: "created" | "posted",
    category: WorkCategory,
    clientId?: string
  ) => void;
  onAddTodo: (title: string) => void;
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
}

export default function TeamTodoBoard({
  currentUser,
  settings,
  clients,
  entries,
  assignedTargets,
  todos,
  selectedDate,
  onQuickAdd,
  onUndoLatestEntry,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo,
}: TeamTodoBoardProps) {
  const [newTodoText, setNewTodoText] = useState("");
  const isAdmin = currentUser.role === "admin";
  const monthInfo = getMonthInfo(selectedDate);
  const categories = settings.categories;

  // Daily & Monthly personal (or agency-wide for Admin) totals
  const dailyEntries = entries.filter(
    (e) => e.date === selectedDate && (isAdmin ? true : e.memberId === currentUser.id)
  );
  const monthEntries = entries.filter(
    (e) =>
      e.date.startsWith(monthInfo.prefix) &&
      (isAdmin ? true : e.memberId === currentUser.id)
  );

  const dailyDone = isAdmin
    ? dailyEntries
        .filter((e) => e.kind === "created")
        .reduce((s, e) => s + e.count, 0)
    : dailyEntries.reduce((s, e) => s + e.count, 0);

  const monthlyDone = isAdmin
    ? monthEntries
        .filter((e) => e.kind === "created")
        .reduce((s, e) => s + e.count, 0)
    : monthEntries.reduce((s, e) => s + e.count, 0);

  const dailyGoal = isAdmin
    ? categories.reduce((s, c) => s + c.daily, 0)
    : currentUser.dailyTarget && currentUser.dailyTarget > 0
    ? currentUser.dailyTarget
    : currentUser.role === "posting"
    ? categories.reduce((s, c) => s + c.daily, 0)
    : getCategoryMeta(categories, currentUser.role).daily;

  const monthlyGoal = isAdmin
    ? categories.reduce((s, c) => s + c.monthly, 0)
    : dailyGoal * 25;

  const dailyLeft = Math.max(0, dailyGoal - dailyDone);
  const monthlyLeft = Math.max(0, monthlyGoal - monthlyDone);
  const dailyPct =
    dailyGoal > 0 ? Math.min(100, Math.round((dailyDone / dailyGoal) * 100)) : 0;
  const monthlyPct =
    monthlyGoal > 0
      ? Math.min(100, Math.round((monthlyDone / monthlyGoal) * 100))
      : 0;

  // Auto-generated Daily Target Checklists for this user
  const myDailyAssigned = assignedTargets.filter(
    (t) =>
      t.period === "daily" && (isAdmin ? true : t.memberId === currentUser.id)
  );

  // Fallback generic daily target checklist if team member has no assigned client targets
  const fallbackCategory =
    currentUser.role === "video" ||
    currentUser.role === "graphic" ||
    currentUser.role === "reel" ||
    currentUser.role === "ads"
      ? currentUser.role
      : categories[0]?.id ?? "video";
  const fallbackKind: "created" | "posted" =
    currentUser.role === "posting" ? "posted" : "created";

  const myCustomTodos = todos.filter(
    (t) =>
      t.date === selectedDate && (isAdmin ? true : t.memberId === currentUser.id)
  );

  const handleAddCustomTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoText.trim()) return;
    onAddTodo(newTodoText.trim());
    setNewTodoText("");
  };

  return (
    <div className="card stack-md">
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div
            className="squircle-icon"
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
            }}
          >
            <CheckSquare size={19} />
          </div>
          <div>
            <h2 style={{ fontSize: "1.06rem", fontWeight: 800 }}>
              {isAdmin
                ? `Daily & Monthly Progress + To-Do (${formatReadableDate(selectedDate)})`
                : `My Daily, Monthly & To-Do Checklist`}
            </h2>
            <p className="form-hint">
              Tap any checkbox below to mark a target task completed — your
              Daily & Monthly progress updates instantly.
            </p>
          </div>
        </div>
      </div>

      {/* Side-by-side DAILY + MONTHLY Progress Strip */}
      <div className="grid-2">
        <div className="member-task-card" style={{ padding: 14 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontWeight: 800,
                fontSize: "0.88rem",
              }}
            >
              <Calendar size={15} color="var(--accent)" />
              Daily ({formatReadableDate(selectedDate)})
            </span>
            <span
              className="pill mono"
              style={{
                background:
                  dailyLeft === 0 ? "var(--posting-bg)" : "var(--pink-soft)",
                color: dailyLeft === 0 ? "var(--posting)" : "var(--pink)",
              }}
            >
              {dailyDone}/{dailyGoal} ·{" "}
              {dailyLeft === 0 ? "Done" : `${dailyLeft} Left`}
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${dailyPct}%`,
                background:
                  dailyLeft === 0 ? "var(--posting)" : "var(--accent)",
              }}
            />
          </div>
        </div>

        <div className="member-task-card" style={{ padding: 14 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontWeight: 800,
                fontSize: "0.88rem",
              }}
            >
              <CalendarDays size={15} color="var(--pink)" />
              Monthly ({monthInfo.label})
            </span>
            <span
              className="pill mono"
              style={{
                background:
                  monthlyLeft === 0
                    ? "var(--posting-bg)"
                    : "var(--accent-soft)",
                color: monthlyLeft === 0 ? "var(--posting)" : "var(--accent)",
              }}
            >
              {monthlyDone}/{monthlyGoal} ·{" "}
              {monthlyLeft === 0 ? "Done" : `${monthlyLeft} Left`}
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${monthlyPct}%`,
                background:
                  monthlyLeft === 0 ? "var(--posting)" : "var(--pink)",
              }}
            />
          </div>
        </div>
      </div>

      {/* AUTO-GENERATED DAILY TARGET CHECKMARK TO-DOS */}
      <div className="stack-md">
        <div
          style={{
            fontSize: "0.8rem",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            color: "var(--text-muted)",
          }}
        >
          Today&apos;s Target To-Do (Tap Checkmarks)
        </div>

        {myDailyAssigned.length > 0 ? (
          <div className="stack-md">
            {myDailyAssigned.map((tgt) => {
              const cMeta = getCategoryMeta(categories, tgt.category);
              const done = entries
                .filter(
                  (e) =>
                    e.date === selectedDate &&
                    e.memberId === tgt.memberId &&
                    e.clientId === tgt.clientId &&
                    e.category === tgt.category &&
                    e.kind === tgt.kind
                )
                .reduce((s, e) => s + e.count, 0);

              const slotCount = Math.min(tgt.targetCount, 20);

              return (
                <div key={tgt.id} className="todo-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 10 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: "0.9rem" }}>
                      {tgt.clientName} — {cMeta.label}{" "}
                      {tgt.kind === "posted" ? "Posting" : "Creation"}
                      {isAdmin && (
                        <span className="form-hint" style={{ marginLeft: 6 }}>
                          ({tgt.memberName})
                        </span>
                      )}
                    </div>
                    <span
                      className="pill mono"
                      style={{
                        background:
                          done >= tgt.targetCount
                            ? "var(--posting-bg)"
                            : cMeta.bg,
                        color:
                          done >= tgt.targetCount
                            ? "var(--posting)"
                            : cMeta.color,
                      }}
                    >
                      {done}/{tgt.targetCount} Checked
                    </span>
                  </div>

                  <div className="todo-slot-grid">
                    {Array.from({ length: slotCount }, (_, idx) => {
                      const isChecked = idx < done;
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`todo-slot ${isChecked ? "checked" : ""}`}
                          onClick={() => {
                            if (isChecked) {
                              onUndoLatestEntry(
                                tgt.memberId,
                                tgt.kind,
                                tgt.category,
                                tgt.clientId
                              );
                            } else {
                              onQuickAdd(
                                tgt.kind,
                                tgt.category,
                                tgt.clientId,
                                tgt.memberId
                              );
                            }
                          }}
                          title={
                            isChecked
                              ? "Click to uncheck"
                              : "Click to mark completed"
                          }
                        >
                          <span
                            className={`todo-check-box ${
                              isChecked ? "checked" : ""
                            }`}
                            style={{ width: 18, height: 18, borderRadius: 6 }}
                          >
                            {isChecked && <Check size={12} strokeWidth={3} />}
                          </span>
                          <span>
                            {cMeta.label} #{idx + 1}
                          </span>
                        </button>
                      );
                    })}
                    {tgt.targetCount > 20 && (
                      <button
                        type="button"
                        className="todo-slot"
                        onClick={() =>
                          onQuickAdd(
                            tgt.kind,
                            tgt.category,
                            tgt.clientId,
                            tgt.memberId
                          )
                        }
                      >
                        +1 More ({tgt.targetCount - 20} more)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          !isAdmin &&
          dailyGoal > 0 && (
            <div
              className="todo-row"
              style={{
                flexDirection: "column",
                alignItems: "stretch",
                gap: 10,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontWeight: 800, fontSize: "0.9rem" }}>
                  Daily {getCategoryMeta(categories, fallbackCategory).label}{" "}
                  Target ({dailyDone}/{dailyGoal})
                </span>
              </div>
              <div className="todo-slot-grid">
                {Array.from({ length: Math.min(dailyGoal, 20) }, (_, idx) => {
                  const isChecked = idx < dailyDone;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`todo-slot ${isChecked ? "checked" : ""}`}
                      onClick={() => {
                        if (isChecked) {
                          onUndoLatestEntry(
                            currentUser.id,
                            fallbackKind,
                            fallbackCategory
                          );
                        } else {
                          onQuickAdd(
                            fallbackKind,
                            fallbackCategory,
                            clients[0]?.id,
                            currentUser.id
                          );
                        }
                      }}
                    >
                      <span
                        className={`todo-check-box ${
                          isChecked ? "checked" : ""
                        }`}
                        style={{ width: 18, height: 18, borderRadius: 6 }}
                      >
                        {isChecked && <Check size={12} strokeWidth={3} />}
                      </span>
                      <span>Task #{idx + 1}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )
        )}

        {/* CUSTOM TO-DO ITEMS */}
        <form
          onSubmit={handleAddCustomTodo}
          style={{ display: "flex", gap: 8, marginTop: 4 }}
        >
          <input
            type="text"
            className="input"
            placeholder="+ Add extra to-do for today (e.g. Export client reel, send Drive link)..."
            value={newTodoText}
            onChange={(e) => setNewTodoText(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={15} /> Add
          </button>
        </form>

        {myCustomTodos.length > 0 && (
          <div className="stack-md" style={{ gap: 8 }}>
            {myCustomTodos.map((item) => (
              <div
                key={item.id}
                className={`todo-row ${item.done ? "done" : ""}`}
              >
                <button
                  type="button"
                  className="todo-check-btn"
                  onClick={() => onToggleTodo(item.id)}
                >
                  <span
                    className={`todo-check-box ${item.done ? "checked" : ""}`}
                  >
                    {item.done && <Check size={14} strokeWidth={3} />}
                  </span>
                  <span
                    style={{
                      textDecoration: item.done ? "line-through" : "none",
                      opacity: item.done ? 0.7 : 1,
                    }}
                  >
                    {item.title}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onDeleteTodo(item.id)}
                  title="Delete to-do"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
