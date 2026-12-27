export type WorkCategory = "video" | "graphic" | "reel";

export type UserRole = "admin" | "video" | "graphic" | "reel" | "posting";

export type Platform =
  | "Instagram"
  | "YouTube"
  | "Facebook"
  | "WhatsApp Status"
  | "X / Other";

export interface TeamMember {
  id: string;
  name: string;
  loginId: string;
  password: string;
  role: UserRole;
  dailyTarget?: number;
  phone?: string;
  canManageTeam?: boolean;
  active: boolean;
  createdAt: string;
}

export interface CategoryTarget {
  daily: number;
  weekly: number;
  monthly: number;
  total: number;
}

export interface WorkTargets {
  video: CategoryTarget;
  graphic: CategoryTarget;
  reel: CategoryTarget;
}

export interface MelaSettings {
  melaName: string;
  location: string;
  startDate: string;
  endDate: string;
  dailyDeadline?: string; // HH:MM (24h), e.g. "20:00"
  targets: WorkTargets;
}

export interface WorkEntry {
  id: string;
  kind: "created" | "posted";
  category: WorkCategory;
  count: number;
  title: string;
  notes?: string;
  platform?: Platform;
  postLink?: string;
  date: string; // YYYY-MM-DD
  memberId: string;
  memberName: string;
  memberRole: UserRole;
  createdAt: string;
}

export interface TrackerState {
  settings: MelaSettings;
  team: TeamMember[];
  entries: WorkEntry[];
}

export const CATEGORY_META: Record<
  WorkCategory,
  {
    label: string;
    subtitle: string;
    color: string;
    bg: string;
    border: string;
  }
> = {
  video: {
    label: "Video",
    subtitle: "Video Production",
    color: "#2563EB",
    bg: "#EFF6FF",
    border: "#BFDBFE",
  },
  graphic: {
    label: "Graphic",
    subtitle: "Graphics & Posters",
    color: "#D97706",
    bg: "#FFFBEB",
    border: "#FDE68A",
  },
  reel: {
    label: "Reel",
    subtitle: "Reels & Shorts",
    color: "#E11D48",
    bg: "#FFF1F2",
    border: "#FECDD3",
  },
};

export const ROLE_META: Record<
  UserRole,
  {
    label: string;
    shortLabel: string;
    description: string;
    color: string;
    bg: string;
  }
> = {
  admin: {
    label: "Admin",
    shortLabel: "Admin",
    description: "Sets targets, creates team IDs & passwords, and manages all entries",
    color: "#C84B31",
    bg: "#FDF2F0",
  },
  video: {
    label: "Video Team",
    shortLabel: "Video",
    description: "Logs completed video count and production updates",
    color: "#2563EB",
    bg: "#EFF6FF",
  },
  graphic: {
    label: "Graphic Team",
    shortLabel: "Graphic",
    description: "Logs completed graphics and creative posts",
    color: "#D97706",
    bg: "#FFFBEB",
  },
  reel: {
    label: "Reel Team",
    shortLabel: "Reel",
    description: "Logs completed reels and short-form videos",
    color: "#E11D48",
    bg: "#FFF1F2",
  },
  posting: {
    label: "Posting Team",
    shortLabel: "Posting",
    description: "Logs how many Videos, Graphics, and Reels were published today",
    color: "#059669",
    bg: "#ECFDF5",
  },
};

export const PLATFORMS: Platform[] = [
  "Instagram",
  "YouTube",
  "Facebook",
  "WhatsApp Status",
  "X / Other",
];
