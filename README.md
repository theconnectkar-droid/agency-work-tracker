# Agency Work Tracker — ConnectKar

A modern Glassmorphism Next.js web app built for **content & social media agencies** to track Daily, Weekly, and Monthly **Video**, **Graphic**, **Reel**, **Ads**, and custom category targets, **Clients**, **Team Login IDs/Passwords**, **Interactive To-Do Checklists**, **Approvals**, **Attendance**, and **Live Firebase Cloud Sync**.

## Live URL (GitHub Pages)
https://theconnectkar-droid.github.io/agency-work-tracker/

## Key Features
- **Targets (Category + Team + Client)**: Assign targets for any **Client + Team Member + Category + Period** (`Daily`, `Weekly`, `Monthly`) and add custom categories.
- **Daily & Monthly Interactive To-Do Checklist**: Auto-generated clickable checkmark slots from each member's daily targets + custom daily to-dos.
- **Client-Wise Tracking & Admin Audit Portal**: Per-client Daily/Weekly/Monthly targets, Client × Team contribution breakdown, and Admin **Verify & Log** modal.
- **Team & Login Credentials**: Create, edit, and share Team Login IDs & Passwords via 1-click WhatsApp share, plus delegated Team Manager permissions.
- **Deadline & Unmet-Target Alerts**: Live countdown and overdue error alerts for both Admin and Team Members, with an **On Leave** attendance toggle.
- **Approval / Revision Workflow & WhatsApp Summary**: Approve or request revisions before publishing, and send a 1-click formatted Daily/Weekly/Monthly summary on WhatsApp.
- **Reports & Live Cloud Sync**: Filterable reports, Excel CSV export, JSON Backup/Restore, and optional live multi-device **Firebase Realtime DB** sync.

## Local Development
```bash
npm install
npm run dev
```

## Static Build for GitHub Pages
```bash
GITHUB_PAGES=true npm run build
```
