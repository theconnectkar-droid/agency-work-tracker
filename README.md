# Mela Work Tracker — ConnectKar

A Next.js web tool built for **Mela / Event content production & social media posting teams** to track **Video**, **Graphic**, and **Reel** targets, team login IDs/passwords, daily created work, and daily published posts.

## Live URL (GitHub Pages)
https://theconnectkar-droid.github.io/mela-work-tracker/

## Key Features
- **Targets Setup (Admin)**: Set Daily and Overall Mela targets for **Video**, **Graphic**, and **Reel**, plus Mela name, location, and date range.
- **Team & Login ID/Password Management (Admin)**: Create and manage team members with Login ID, Password, and Role (`admin`, `video`, `graphic`, `reel`, `posting`), plus 1-click Copy Credentials for WhatsApp sharing.
- **Role-Based Work Entries**:
  - **Video Team (`video`)** — Logs how many Videos were created.
  - **Graphic Team (`graphic`)** — Logs how many Graphics/Posts were created.
  - **Reel Team (`reel`)** — Logs how many Reels were created.
  - **Posting Team (`posting`)** — Logs **"Aaj Kitne Post Hue"** across Video, Graphic, and Reel with Platform (Instagram, YouTube, Facebook, WhatsApp Status, X) and optional post link.
- **Live Board**: Side-by-side **Target vs Bana (Created) vs Post Hua (Published) vs Ready to Post (Pending)** for Daily and Overall Mela views, plus Team Performance breakdown.
- **Reports & Backup Sync**: Filterable reports, Excel-ready CSV export, and JSON Backup/Restore to sync across devices.

## Default Demo Logins
| Role | Login ID | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Video Team | `video1` | `1234` |
| Graphic Team | `graphic1` | `1234` |
| Reel Team | `reel1` | `1234` |
| Posting Team | `posting1` | `1234` |

## Local Development
```bash
npm install
npm run dev
```

## Static Build for GitHub Pages
```bash
GITHUB_PAGES=true npm run build
```
