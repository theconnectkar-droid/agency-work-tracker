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
  phone?: string;
  canManageTeam?: boolean;
  active: boolean;
  createdAt: string;
}

export interface CategoryTarget {
  daily: number;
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
    hindiLabel: string;
    color: string;
    bg: string;
    border: string;
  }
> = {
  video: {
    label: "Video",
    hindiLabel: "Video Work",
    color: "#2563EB",
    bg: "#EFF6FF",
    border: "#BFDBFE",
  },
  graphic: {
    label: "Graphic",
    hindiLabel: "Graphic / Post",
    color: "#D97706",
    bg: "#FFFBEB",
    border: "#FDE68A",
  },
  reel: {
    label: "Reel",
    hindiLabel: "Reels / Shorts",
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
    description: "Targets set karega, team ID/password banayega, sab manage karega",
    color: "#C84B31",
    bg: "#FDF2F0",
  },
  video: {
    label: "Video Team",
    shortLabel: "Video",
    description: "Video kitne banaye uski entry dalega",
    color: "#2563EB",
    bg: "#EFF6FF",
  },
  graphic: {
    label: "Graphic Team",
    shortLabel: "Graphic",
    description: "Graphic / Post kitne banaye uski entry dalega",
    color: "#D97706",
    bg: "#FFFBEB",
  },
  reel: {
    label: "Reel Team",
    shortLabel: "Reel",
    description: "Reels kitni banayi uski entry dalega",
    color: "#E11D48",
    bg: "#FFF1F2",
  },
  posting: {
    label: "Posting Team",
    shortLabel: "Posting",
    description: "Aaj kitne Video, Graphic, Reel post hue uski entry dalega",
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
