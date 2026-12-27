import { TrackerState, WorkEntry } from "@/types/tracker";

export const STORAGE_KEY = "connectkar_mela_work_tracker_v1";
export const SESSION_KEY = "connectkar_mela_work_session_v1";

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
      hrs > 0 ? `${hrs}h ${mins}m left until ${formattedDeadline}` : `${mins}m left until ${formattedDeadline}`,
    formattedDeadline,
  };
}

export function createInitialState(): TrackerState {
  const today = getTodayISO();
  const yesterday = getOffsetDateISO(-1);
  const endDate = getOffsetDateISO(10);

  return {
    settings: {
      melaName: "ConnectKar Mela 2026",
      location: "Main Mela Ground",
      startDate: yesterday,
      endDate,
      dailyDeadline: "20:00",
      targets: {
        video: { daily: 5, total: 50 },
        graphic: { daily: 12, total: 120 },
        reel: { daily: 8, total: 80 },
      },
    },
    team: [
      {
        id: "mem_admin",
        name: "Mela Admin",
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
        count: 3,
        title: "Mela Opening Highlight & Stall Interviews",
        notes: "HD export ready in Drive folder",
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
        count: 8,
        title: "Daily Event Schedule & Offer Creatives",
        notes: "Instagram + WhatsApp sizes ready",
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
        count: 5,
        title: "Crowd Reaction & Food Zone Reels",
        notes: "Trending audio added",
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
        count: 2,
        title: "Opening Highlight & Main Stage Video Live",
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
        count: 6,
        title: "Morning Schedule & Sponsor Posts Live",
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
        count: 4,
        title: "Food Zone & Crowd Reels Published",
        platform: "Instagram",
        notes: "Cross-posted on Facebook",
        date: today,
        memberId: "mem_posting_1",
        memberName: "Neha (Posting)",
        memberRole: "posting",
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

export function loadTrackerState(): TrackerState {
  if (typeof window === "undefined") {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as TrackerState;
    if (!parsed?.settings || !Array.isArray(parsed?.team) || !Array.isArray(parsed?.entries)) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return parsed;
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
  return window.localStorage.getItem(SESSION_KEY);
}

export function saveSessionUserId(userId: string | null): void {
  if (typeof window === "undefined") return;
  if (userId) {
    window.localStorage.setItem(SESSION_KEY, userId);
  } else {
    window.localStorage.removeItem(SESSION_KEY);
  }
}

export function exportEntriesToCSV(entries: WorkEntry[], melaName: string): void {
  const headers = [
    "Date",
    "Type",
    "Category",
    "Count",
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
    e.count,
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
  a.download = `${melaName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-report-${getTodayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
