import {
  DEFAULT_CATEGORIES,
  TrackerState,
  WorkCategoryConfig,
  WorkEntry,
} from "@/types/tracker";

export const STORAGE_KEY = "connectkar_agency_work_tracker_v1";
export const LEGACY_STORAGE_KEY = "connectkar_mela_work_tracker_v1";
export const SESSION_KEY = "connectkar_agency_work_session_v1";
export const LEGACY_SESSION_KEY = "connectkar_mela_work_session_v1";

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getOffsetDateISO(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatReadableDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getWeekRange(dateISO: string): {
  start: string;
  end: string;
  label: string;
} {
  const [y, m, d] = dateISO.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const dayOfWeek = dt.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const startDt = new Date(dt);
  startDt.setDate(dt.getDate() + diffToMonday);
  const endDt = new Date(startDt);
  endDt.setDate(startDt.getDate() + 6);

  const toISO = (x: Date) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(
      x.getDate()
    ).padStart(2, "0")}`;

  const fmtShort = (x: Date) =>
    x.toLocaleDateString("en-US", { day: "numeric", month: "short" });

  return {
    start: toISO(startDt),
    end: toISO(endDt),
    label: `${fmtShort(startDt)} – ${fmtShort(endDt)}`,
  };
}

export function getMonthInfo(dateISO: string): {
  prefix: string;
  label: string;
  daysInMonth: number;
  year: number;
  monthIndex: number;
} {
  const [y, m] = dateISO.split("-").map(Number);
  const year = y || new Date().getFullYear();
  const monthIndex = (m || 1) - 1;
  const dt = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  return {
    prefix: `${year}-${String(monthIndex + 1).padStart(2, "0")}`,
    label: dt.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    daysInMonth,
    year,
    monthIndex,
  };
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatDeadlineTime(hhmm?: string): string {
  const [hStr, mStr] = (hhmm || "20:00").split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return "8:00 PM";
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export function getDeadlineStatus(
  selectedDate: string,
  dailyDeadline?: string
): {
  isOverdue: boolean;
  isPastDate: boolean;
  isFutureDate: boolean;
  timeRemainingLabel: string;
  formattedDeadline: string;
} {
  const today = getTodayISO();
  const formattedDeadline = formatDeadlineTime(dailyDeadline);

  if (selectedDate < today) {
    return {
      isOverdue: true,
      isPastDate: true,
      isFutureDate: false,
      timeRemainingLabel: "Past date — deadline passed",
      formattedDeadline,
    };
  }

  if (selectedDate > today) {
    return {
      isOverdue: false,
      isPastDate: false,
      isFutureDate: true,
      timeRemainingLabel: `Upcoming — due ${formattedDeadline}`,
      formattedDeadline,
    };
  }

  const now = new Date();
  const [hStr, mStr] = (dailyDeadline || "20:00").split(":");
  const deadline = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    Number(hStr) || 20,
    Number(mStr) || 0,
    0
  );

  const diffMs = deadline.getTime() - now.getTime();
  if (diffMs <= 0) {
    const overdueMins = Math.floor(Math.abs(diffMs) / 60000);
    const hrs = Math.floor(overdueMins / 60);
    const mins = overdueMins % 60;
    return {
      isOverdue: true,
      isPastDate: false,
      isFutureDate: false,
      timeRemainingLabel:
        hrs > 0
          ? `Overdue by ${hrs}h ${mins}m`
          : `Overdue by ${Math.max(1, mins)}m`,
      formattedDeadline,
    };
  }

  const leftMins = Math.ceil(diffMs / 60000);
  const hrs = Math.floor(leftMins / 60);
  const mins = leftMins % 60;
  return {
    isOverdue: false,
    isPastDate: false,
    isFutureDate: false,
    timeRemainingLabel:
      hrs > 0
        ? `${hrs}h ${mins}m left until ${formattedDeadline}`
        : `${mins}m left until ${formattedDeadline}`,
    formattedDeadline,
  };
}

export function createInitialState(): TrackerState {
  const today = getTodayISO();
  const yesterday = getOffsetDateISO(-1);
  const endDate = getOffsetDateISO(30);

  const categories: WorkCategoryConfig[] = DEFAULT_CATEGORIES.map((c) => ({
    ...c,
  }));

  return {
    settings: {
      melaName: "ConnectKar Agency",
      location: "Agency HQ",
      startDate: yesterday,
      endDate,
      dailyDeadline: "20:00",
      cloudSyncUrl: "",
      categories,
      targets: {
        video: { daily: 5, weekly: 30, monthly: 120, total: 360 },
        graphic: { daily: 12, weekly: 72, monthly: 280, total: 840 },
        reel: { daily: 8, weekly: 48, monthly: 190, total: 570 },
        ads: { daily: 4, weekly: 24, monthly: 100, total: 300 },
      },
    },
    clients: [
      {
        id: "cli_connectkar",
        name: "ConnectKar Brand",
        dailyTarget: 10,
        weeklyTarget: 60,
        monthlyTarget: 240,
        color: "#6C2BD9",
        active: true,
      },
      {
        id: "cli_alpha",
        name: "Client Alpha",
        dailyTarget: 9,
        weeklyTarget: 54,
        monthlyTarget: 200,
        color: "#FF4D82",
        active: true,
      },
      {
        id: "cli_beta",
        name: "Client Beta",
        dailyTarget: 6,
        weeklyTarget: 36,
        monthlyTarget: 150,
        color: "#059669",
        active: true,
      },
    ],
    team: [
      {
        id: "mem_admin",
        name: "Agency Admin",
        loginId: "admin",
        password: "admin123",
        role: "admin",
        dailyTarget: 0,
        phone: "",
        active: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: "mem_video_1",
        name: "Rahul (Video)",
        loginId: "video1",
        password: "1234",
        role: "video",
        dailyTarget: 5,
        phone: "",
        active: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: "mem_graphic_1",
        name: "Priya (Graphic)",
        loginId: "graphic1",
        password: "1234",
        role: "graphic",
        dailyTarget: 12,
        phone: "",
        active: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: "mem_reel_1",
        name: "Aman (Reel)",
        loginId: "reel1",
        password: "1234",
        role: "reel",
        dailyTarget: 8,
        phone: "",
        active: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: "mem_posting_1",
        name: "Neha (Posting)",
        loginId: "posting1",
        password: "1234",
        role: "posting",
        dailyTarget: 25,
        phone: "",
        active: true,
        createdAt: new Date().toISOString(),
      },
    ],
    entries: [
      {
        id: "ent_demo_1",
        kind: "created",
        category: "video",
        clientId: "cli_connectkar",
        clientName: "ConnectKar Brand",
        count: 3,
        title: "Client Promo & Brand Story Videos",
        notes: "HD export uploaded to shared Drive",
        approvalStatus: "approved",
        date: today,
        memberId: "mem_video_1",
        memberName: "Rahul (Video)",
        memberRole: "video",
        createdAt: new Date().toISOString(),
      },
      {
        id: "ent_demo_2",
        kind: "created",
        category: "graphic",
        clientId: "cli_alpha",
        clientName: "Client Alpha",
        count: 8,
        title: "Campaign Carousels & Offer Creatives",
        notes: "Instagram + WhatsApp sizes ready",
        approvalStatus: "pending",
        date: today,
        memberId: "mem_graphic_1",
        memberName: "Priya (Graphic)",
        memberRole: "graphic",
        createdAt: new Date().toISOString(),
      },
      {
        id: "ent_demo_3",
        kind: "created",
        category: "reel",
        clientId: "cli_beta",
        clientName: "Client Beta",
        count: 5,
        title: "Trending Product & Behind-the-Scenes Reels",
        notes: "Trending audio added",
        approvalStatus: "approved",
        date: today,
        memberId: "mem_reel_1",
        memberName: "Aman (Reel)",
        memberRole: "reel",
        createdAt: new Date().toISOString(),
      },
      {
        id: "ent_demo_4",
        kind: "posted",
        category: "video",
        clientId: "cli_connectkar",
        clientName: "ConnectKar Brand",
        count: 2,
        title: "Client Brand Video & Testimonial Live",
        platform: "YouTube",
        notes: "Uploaded with thumbnails",
        date: today,
        memberId: "mem_posting_1",
        memberName: "Neha (Posting)",
        memberRole: "posting",
        createdAt: new Date().toISOString(),
      },
      {
        id: "ent_demo_5",
        kind: "posted",
        category: "graphic",
        clientId: "cli_alpha",
        clientName: "Client Alpha",
        count: 6,
        title: "Morning Campaign Posts & Stories Live",
        platform: "Instagram",
        notes: "Stories + Feed posted",
        date: today,
        memberId: "mem_posting_1",
        memberName: "Neha (Posting)",
        memberRole: "posting",
        createdAt: new Date().toISOString(),
      },
      {
        id: "ent_demo_6",
        kind: "posted",
        category: "reel",
        clientId: "cli_beta",
        clientName: "Client Beta",
        count: 4,
        title: "Client Reels Published",
        platform: "Instagram",
        notes: "Cross-posted on Facebook",
        date: today,
        memberId: "mem_posting_1",
        memberName: "Neha (Posting)",
        memberRole: "posting",
        createdAt: new Date().toISOString(),
      },
    ],
    assignedTargets: [
      {
        id: "tgt_demo_1",
        clientId: "cli_connectkar",
        clientName: "ConnectKar Brand",
        memberId: "mem_video_1",
        memberName: "Rahul (Video)",
        memberRole: "video",
        category: "video",
        kind: "created",
        period: "daily",
        targetCount: 5,
        notes: "Daily brand videos",
        createdAt: new Date().toISOString(),
      },
      {
        id: "tgt_demo_2",
        clientId: "cli_alpha",
        clientName: "Client Alpha",
        memberId: "mem_graphic_1",
        memberName: "Priya (Graphic)",
        memberRole: "graphic",
        category: "graphic",
        kind: "created",
        period: "daily",
        targetCount: 12,
        notes: "Campaign posts & creatives",
        createdAt: new Date().toISOString(),
      },
      {
        id: "tgt_demo_3",
        clientId: "cli_beta",
        clientName: "Client Beta",
        memberId: "mem_reel_1",
        memberName: "Aman (Reel)",
        memberRole: "reel",
        category: "reel",
        kind: "created",
        period: "daily",
        targetCount: 8,
        notes: "Trending Instagram reels",
        createdAt: new Date().toISOString(),
      },
      {
        id: "tgt_demo_4",
        clientId: "cli_alpha",
        clientName: "Client Alpha",
        memberId: "mem_posting_1",
        memberName: "Neha (Posting)",
        memberRole: "posting",
        category: "graphic",
        kind: "posted",
        period: "daily",
        targetCount: 10,
        notes: "Daily Instagram & FB publishing",
        createdAt: new Date().toISOString(),
      },
    ],
    todos: [],
    checkedSlots: {},
    leaveDates: {},
    updatedAt: new Date().toISOString(),
  };
}

export function normalizeState(parsed: TrackerState): TrackerState {
  const fallback = createInitialState();

  // Ensure categories array exists and stays synced with targets
  let categories: WorkCategoryConfig[] =
    Array.isArray(parsed.settings?.categories) &&
    parsed.settings.categories.length > 0
      ? parsed.settings.categories
      : DEFAULT_CATEGORIES.map((c) => {
          const oldT = parsed.settings?.targets?.[c.id];
          const daily = oldT?.daily ?? c.daily;
          return {
            ...c,
            daily,
            weekly: oldT?.weekly ?? daily * 6,
            monthly: oldT?.monthly ?? daily * 25,
            total: oldT?.total ?? daily * 60,
          };
        });

  const hasAds = categories.some((c) => c.id === "ads");
  if (!hasAds) {
    const defaultAds = DEFAULT_CATEGORIES.find((c) => c.id === "ads");
    if (defaultAds) {
      categories = [...categories, { ...defaultAds }];
    }
  }

  const targets: Record<
    string,
    { daily: number; weekly: number; monthly: number; total: number }
  > = {};
  categories = categories.map((c) => {
    const daily = c.daily ?? 5;
    const weekly = c.weekly ?? daily * 6;
    const monthly = c.monthly ?? daily * 25;
    const total = c.total ?? daily * 60;
    targets[c.id] = { daily, weekly, monthly, total };
    return { ...c, daily, weekly, monthly, total };
  });

  const name =
    !parsed.settings?.melaName ||
    parsed.settings.melaName === "ConnectKar Mela 2026"
      ? "ConnectKar Agency"
      : parsed.settings.melaName;
  const location =
    parsed.settings?.location === "Main Mela Ground"
      ? "Agency HQ"
      : parsed.settings?.location || "Agency HQ";

  const rawClients =
    Array.isArray(parsed.clients) && parsed.clients.length > 0
      ? parsed.clients
      : fallback.clients;

  const clients = rawClients.map((c) => {
    const monthly = c.monthlyTarget ?? 60;
    const daily = c.dailyTarget ?? Math.max(1, Math.round(monthly / 25));
    const weekly = c.weeklyTarget ?? daily * 6;
    return {
      ...c,
      dailyTarget: daily,
      weeklyTarget: weekly,
      monthlyTarget: monthly,
    };
  });

  const leaveDates =
    parsed.leaveDates && typeof parsed.leaveDates === "object"
      ? parsed.leaveDates
      : {};

  const assignedTargets = Array.isArray(parsed.assignedTargets)
    ? parsed.assignedTargets
    : fallback.assignedTargets;

  const todos = Array.isArray(parsed.todos) ? parsed.todos : [];
  const checkedSlots =
    parsed.checkedSlots && typeof parsed.checkedSlots === "object"
      ? parsed.checkedSlots
      : {};

  // Ensure every non-admin member has a valid dailyTarget & permissions object
  const normalizedTeam = parsed.team.map((m) => {
    const fallbackTarget =
      m.role === "admin"
        ? 0
        : m.role === "posting"
        ? categories.reduce((s, c) => s + c.daily, 0)
        : categories.find((c) => c.id === m.role)?.daily ?? 5;
    const dailyTarget =
      typeof m.dailyTarget === "number" && m.dailyTarget > 0
        ? m.dailyTarget
        : fallbackTarget;
    const permissions =
      m.role === "admin"
        ? {
            canSeeTeamBoard: true,
            canSeeClientsTab: true,
            canSeeReportsTab: true,
            canSeeAgencyStats: true,
            canSeeAllActivity: true,
          }
        : {
            canSeeTeamBoard: Boolean(m.permissions?.canSeeTeamBoard),
            canSeeClientsTab: Boolean(m.permissions?.canSeeClientsTab),
            canSeeReportsTab: Boolean(m.permissions?.canSeeReportsTab),
            canSeeAgencyStats: Boolean(m.permissions?.canSeeAgencyStats),
            canSeeAllActivity: Boolean(m.permissions?.canSeeAllActivity),
          };
    return {
      ...m,
      dailyTarget,
      permissions,
    };
  });

  return {
    ...parsed,
    team: normalizedTeam,
    settings: {
      ...parsed.settings,
      melaName: name,
      location,
      dailyDeadline: parsed.settings?.dailyDeadline || "20:00",
      cloudSyncUrl: parsed.settings?.cloudSyncUrl || "",
      categories,
      targets,
    },
    clients,
    assignedTargets,
    todos,
    checkedSlots,
    leaveDates,
    updatedAt: parsed.updatedAt || new Date().toISOString(),
  };
}

export function loadTrackerState(): TrackerState {
  if (typeof window === "undefined") {
    return createInitialState();
  }
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as TrackerState;
    if (
      !parsed?.settings ||
      !Array.isArray(parsed?.team) ||
      !Array.isArray(parsed?.entries)
    ) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const normalized = normalizeState(parsed);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  } catch {
    return createInitialState();
  }
}

export function saveTrackerState(state: TrackerState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function loadSessionUserId(): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem(SESSION_KEY) ||
    window.localStorage.getItem(LEGACY_SESSION_KEY)
  );
}

export function saveSessionUserId(userId: string | null): void {
  if (typeof window === "undefined") return;
  if (userId) {
    window.localStorage.setItem(SESSION_KEY, userId);
  } else {
    window.localStorage.removeItem(SESSION_KEY);
    window.localStorage.removeItem(LEGACY_SESSION_KEY);
  }
}

/** Normalize a Firebase Realtime Database URL to a clean JSON endpoint */
export function buildFirebaseEndpoint(baseUrl: string): string | null {
  const clean = baseUrl.trim().replace(/\/+$/, "");
  if (!clean.startsWith("https://")) return null;
  if (clean.endsWith(".json")) return clean;
  return `${clean}/agency_work_tracker.json`;
}

export async function pushStateToCloud(
  cloudSyncUrl: string,
  state: TrackerState
): Promise<boolean> {
  const endpoint = buildFirebaseEndpoint(cloudSyncUrl);
  if (!endpoint) return false;
  try {
    const res = await fetch(endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function pullStateFromCloud(
  cloudSyncUrl: string
): Promise<TrackerState | null> {
  const endpoint = buildFirebaseEndpoint(cloudSyncUrl);
  if (!endpoint) return null;
  try {
    const res = await fetch(endpoint, { method: "GET", cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !data.settings || !Array.isArray(data.team)) return null;
    return normalizeState(data as TrackerState);
  } catch {
    return null;
  }
}

export function exportEntriesToCSV(entries: WorkEntry[], agencyName: string): void {
  const headers = [
    "Date",
    "Type",
    "Category",
    "Client",
    "Count",
    "Approval",
    "Title",
    "Platform",
    "Team Member",
    "Role",
    "Notes",
    "Post Link",
  ];

  const escapeCell = (value: string | number | undefined) => {
    const str = String(value ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = entries.map((e) => [
    e.date,
    e.kind === "created" ? "Created" : "Posted",
    e.category.toUpperCase(),
    e.clientName ?? "General",
    e.count,
    e.kind === "created" ? (e.approvalStatus ?? "pending").toUpperCase() : "PUBLISHED",
    e.title,
    e.platform ?? "",
    e.memberName,
    e.memberRole.toUpperCase(),
    e.notes ?? "",
    e.postLink ?? "",
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCell).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${agencyName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-report-${getTodayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
