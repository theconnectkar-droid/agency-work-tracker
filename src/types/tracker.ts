export type WorkCategory = string; // e.g. "video", "graphic", "reel", "ads", or custom category IDs

export type UserRole =
  | "admin"
  | "video"
  | "graphic"
  | "reel"
  | "ads"
  | "posting"
  | "creator";

export type ApprovalStatus = "pending" | "approved" | "revision";

export type Platform =
  | "Instagram"
  | "YouTube"
  | "Facebook"
  | "WhatsApp Status"
  | "X / Other";

export interface WorkCategoryConfig {
  id: string;
  label: string;
  subtitle: string;
  color: string;
  bg: string;
  border: string;
  daily: number;
  weekly: number;
  monthly: number;
  total: number;
}

export interface ClientItem {
  id: string;
  name: string;
  dailyTarget?: number;
  weeklyTarget?: number;
  monthlyTarget: number;
  categoryTargets?: Record<string, { daily: number; weekly: number; monthly: number }>;
  color: string;
  active: boolean;
}

export interface MemberPermissions {
  canSeeTeamBoard: boolean;
  canSeeClientsTab: boolean;
  canSeeReportsTab: boolean;
  canSeeAgencyStats: boolean;
  canSeeAllActivity: boolean;
}

export const DEFAULT_MEMBER_PERMISSIONS: MemberPermissions = {
  canSeeTeamBoard: false,
  canSeeClientsTab: false,
  canSeeReportsTab: false,
  canSeeAgencyStats: false,
  canSeeAllActivity: false,
};

export const ADMIN_PERMISSIONS: MemberPermissions = {
  canSeeTeamBoard: true,
  canSeeClientsTab: true,
  canSeeReportsTab: true,
  canSeeAgencyStats: true,
  canSeeAllActivity: true,
};

export interface TeamMember {
  id: string;
  name: string;
  loginId: string;
  password: string;
  role: UserRole;
  dailyTarget?: number;
  phone?: string;
  canManageTeam?: boolean;
  permissions?: MemberPermissions;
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
  [categoryId: string]: CategoryTarget;
}

export interface MelaSettings {
  melaName: string;
  location: string;
  startDate: string;
  endDate: string;
  dailyDeadline?: string; // HH:MM (24h), e.g. "20:00"
  cloudSyncUrl?: string; // Optional Firebase Realtime Database URL for live multi-device sync
  categories: WorkCategoryConfig[];
  targets: WorkTargets;
}

export interface WorkEntry {
  id: string;
  kind: "created" | "posted";
  category: WorkCategory;
  clientId?: string;
  clientName?: string;
  count: number;
  title: string;
  notes?: string;
  platform?: Platform;
  postLink?: string;
  approvalStatus?: ApprovalStatus;
  reviewNote?: string;
  date: string; // YYYY-MM-DD
  memberId: string;
  memberName: string;
  memberRole: UserRole;
  createdAt: string;
}

export type TargetPeriod = "daily" | "weekly" | "monthly";

export interface AssignedTarget {
  id: string;
  clientId: string;
  clientName: string;
  memberId: string;
  memberName: string;
  memberRole: UserRole;
  category: WorkCategory;
  kind: "created" | "posted";
  period: TargetPeriod;
  targetCount: number;
  notes?: string;
  createdAt: string;
}

export interface CustomTodo {
  id: string;
  title: string;
  memberId: string;
  date: string;
  done: boolean;
  createdAt: string;
}

export interface TrackerState {
  settings: MelaSettings;
  clients: ClientItem[];
  team: TeamMember[];
  entries: WorkEntry[];
  assignedTargets: AssignedTarget[];
  todos: CustomTodo[];
  /** Map of `${date}__${targetKey}` -> exact checked slot indices (0-based) */
  checkedSlots: Record<string, number[]>;
  /** Map of YYYY-MM-DD -> list of memberIds marked On Leave that day */
  leaveDates: Record<string, string[]>;
  updatedAt?: string;
}

export const DEFAULT_CATEGORIES: WorkCategoryConfig[] = [
  {
    id: "video",
    label: "Video",
    subtitle: "Video Production",
    color: "#6C2BD9",
    bg: "rgba(108, 43, 217, 0.12)",
    border: "rgba(108, 43, 217, 0.28)",
    daily: 5,
    weekly: 30,
    monthly: 120,
    total: 360,
  },
  {
    id: "graphic",
    label: "Graphic",
    subtitle: "Graphics & Posters",
    color: "#D97706",
    bg: "rgba(245, 158, 11, 0.15)",
    border: "rgba(245, 158, 11, 0.34)",
    daily: 12,
    weekly: 72,
    monthly: 280,
    total: 840,
  },
  {
    id: "reel",
    label: "Reel",
    subtitle: "Reels & Shorts",
    color: "#FF4D82",
    bg: "rgba(255, 77, 130, 0.14)",
    border: "rgba(255, 77, 130, 0.34)",
    daily: 8,
    weekly: 48,
    monthly: 190,
    total: 570,
  },
  {
    id: "ads",
    label: "Ads",
    subtitle: "Meta & Google Ad Creatives",
    color: "#2563EB",
    bg: "rgba(37, 99, 235, 0.12)",
    border: "rgba(37, 99, 235, 0.28)",
    daily: 4,
    weekly: 24,
    monthly: 100,
    total: 300,
  },
];

export const CATEGORY_COLOR_PRESETS = [
  {
    name: "Violet",
    color: "#6C2BD9",
    bg: "rgba(108, 43, 217, 0.12)",
    border: "rgba(108, 43, 217, 0.28)",
  },
  {
    name: "Rose",
    color: "#FF4D82",
    bg: "rgba(255, 77, 130, 0.14)",
    border: "rgba(255, 77, 130, 0.34)",
  },
  {
    name: "Amber",
    color: "#D97706",
    bg: "rgba(245, 158, 11, 0.15)",
    border: "rgba(245, 158, 11, 0.34)",
  },
  {
    name: "Blue",
    color: "#2563EB",
    bg: "rgba(37, 99, 235, 0.12)",
    border: "rgba(37, 99, 235, 0.28)",
  },
  {
    name: "Emerald",
    color: "#059669",
    bg: "rgba(16, 185, 129, 0.15)",
    border: "rgba(16, 185, 129, 0.34)",
  },
  {
    name: "Teal",
    color: "#0D9488",
    bg: "rgba(13, 148, 136, 0.14)",
    border: "rgba(13, 148, 136, 0.3)",
  },
];

export function getCategoryMeta(
  categories: WorkCategoryConfig[],
  categoryId: string
): WorkCategoryConfig {
  const found = categories.find((c) => c.id === categoryId);
  if (found) return found;
  return {
    id: categoryId,
    label: categoryId.charAt(0).toUpperCase() + categoryId.slice(1),
    subtitle: "Custom Category",
    color: "#6C2BD9",
    bg: "rgba(108, 43, 217, 0.12)",
    border: "rgba(108, 43, 217, 0.28)",
    daily: 5,
    weekly: 30,
    monthly: 120,
    total: 360,
  };
}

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
    description:
      "Full control: targets, clients, custom categories, team IDs, approvals & leave",
    color: "#6C2BD9",
    bg: "rgba(108, 43, 217, 0.12)",
  },
  video: {
    label: "Video Team",
    shortLabel: "Video",
    description: "Logs completed video count and production updates",
    color: "#2563EB",
    bg: "rgba(37, 99, 235, 0.12)",
  },
  graphic: {
    label: "Graphic Team",
    shortLabel: "Graphic",
    description: "Logs completed graphics and creative posts",
    color: "#D97706",
    bg: "rgba(245, 158, 11, 0.15)",
  },
  reel: {
    label: "Reel Team",
    shortLabel: "Reel",
    description: "Logs completed reels and short-form videos",
    color: "#FF4D82",
    bg: "rgba(255, 77, 130, 0.14)",
  },
  ads: {
    label: "Ads Team",
    shortLabel: "Ads",
    description: "Logs Meta, Google, and performance ad creatives",
    color: "#2563EB",
    bg: "rgba(37, 99, 235, 0.12)",
  },
  creator: {
    label: "Content Creator",
    shortLabel: "Creator",
    description: "Can log created work across any agency category",
    color: "#0D9488",
    bg: "rgba(13, 148, 136, 0.14)",
  },
  posting: {
    label: "Posting Team",
    shortLabel: "Posting",
    description: "Logs published posts across all categories and platforms",
    color: "#059669",
    bg: "rgba(16, 185, 129, 0.15)",
  },
};

export const PLATFORMS: Platform[] = [
  "Instagram",
  "YouTube",
  "Facebook",
  "WhatsApp Status",
  "X / Other",
];
