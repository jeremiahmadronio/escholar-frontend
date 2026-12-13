# eScholar Frontend

**eScholar** is a React and TypeScript web client that connects Filipino students, scholarship providers, and system administrators in one centralized scholarship portal.

> **Backend Repository:** [https://github.com/jeremiahmadronio/escholar-backend](https://github.com/jeremiahmadronio/escholar-backend)

## Problem Statement

Finding and applying for a scholarship that fits a student's eligibility is stressful for Filipino students because requirements are scattered across different agencies and organizations. Out of **100,000 to 120,000 applicants** for the DOST scholarship, only about **10% are accepted**, leaving **90% without a scholarship** even when other government, LGU, NGO, or private grants may match their profile.

> Reference: *An Evaluation of the Tertiary Education Subsidy Program: Context, Input, Process, and Product (2024)* - [PIDS Discussion Paper Series No. 2024-22](https://pidswebs.pids.gov.ph/CDN/document/pidsdps2422.pdf)

## Overview & Key UI Features

The web app provides dedicated views and navigation for three user roles:

- **Student Portal:** Complete onboarding once, browse scholarships ranked by eligibility and match score, bookmark programs, upload and verify a TOR or grade slip before submitting, track or cancel applications, and submit grant contact details or message providers after approval.
- **Scholarship Provider Portal:** View program KPIs and 7-day applicant trends, create and manage scholarship listings, review prioritized applicants with document previews, send coordination notices, and message approved scholars.
- **System Admin Portal:** Monitor account counts, system health, and 15-day registration trends, manage provider and student accounts (lock, archive, soft delete, restore, purge), inspect user activity, and export audit logs to CSV.

Core frontend capabilities:
- **Match-Ranked Discovery:** Displays eligibility badges, match percentages, and clear match or ineligibility reasons per scholarship card.
- **Guided Application & TOR Verification Preview:** Validates file signatures client-side (`file-type`) and shows extracted TOR verification feedback before final submission.
- **Role-Based Portals & Account Settings:** Separate layouts and sidebars per role with profile editing, avatar/logo uploads, Google Sign-In, email OTP MFA, and password updates.
- **Post-Approval Grant Coordination:** Built-in contact information tab and messenger-style chat thread on approved applications.

## System Architecture & Use Cases

The frontend talks to the Spring Boot REST API over HTTPS using stateless JWT Bearer tokens attached automatically by a centralized Fetch client (`src/config/api/client.ts`).

### System Overview
<p align="center"><a href="src/assets/arch.png" target="_blank"><img src="src/assets/arch.png" alt="eScholar System Architecture Diagram" width="100%" /></a></p>

### Use Case Diagram
<p align="center"><a href="src/assets/use_case.png" target="_blank"><img src="src/assets/use_case.png" alt="eScholar Use Case Diagram" width="100%" /></a></p>

## Tech Stack

| Layer | Technology |
| ----- | ---------- |
| Core & Language | React 19.3.1, TypeScript 7.0.2, Vite 8.4.0 |
| Styling & Animation | Tailwind CSS 4.3.5 (`@tailwindcss/vite`), Framer Motion 15.0.1 |
| Routing & HTTP | React Router DOM 7.18.7, Fetch API (`src/config/api/client.ts`) |
| Charts & Icons | Recharts 3.11.3, Lucide React 1.88.0 |
| Validation & Lint | `file-type` 22.3.0 (client-side file signature check), Oxlint 1.94.0 |

## Getting Started

**Requirements:** Node.js 20+ and a running instance of the [eScholar Backend](https://github.com/jeremiahmadronio/escholar-backend).

```bash
git clone https://github.com/jeremiahmadronio/escholar-frontend.git
cd escholar-frontend
npm install
npm run dev
```

Other available scripts:
- `npm run build` - Type-check and build the production bundle into `dist/`
- `npm run preview` - Preview the production build locally
- `npm run lint` - Run Oxlint checks across the codebase

<details>
<summary>Environment Variables</summary>

Create a `.env` file in the project root (never commit your real `.env`):

| Variable | Description |
| -------- | ----------- |
| `VITE_API_BASE_URL` | Backend REST API base URL (default: `http://localhost:8080/api`) |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth2 Client ID for Student Google Sign-In |

</details>

## Project Structure

```
src/
├── assets/        # Brand logos, illustrations, and README diagrams
├── components/    # Reusable UI components (DataTable, StatsCard, modals, charts)
├── config/        # App constants, role navigation config, and domain API modules
├── context/       # AuthContext for session storage and role state
├── data/          # Static Philippine location and address reference data
├── features/      # Role-based pages and modals (admin, auth, landing, provider, student)
├── hooks/         # Custom React hooks (useAuth)
├── layouts/       # Authenticated MainLayout shell and role-based Sidebar
├── routes/        # Application route definitions (AppRoutes)
├── styles/        # Global Tailwind CSS setup and theme tokens
├── types/         # Shared TypeScript interfaces (Role, ApiResponse, PageResponse)
└── utils/         # Shared helpers such as password strength validation
```

## Authors

**Jeremiah D. Madronio** - BS Information Technology (2026)

## License

Copyright (c) 2026 Jeremiah D. Madronio. All Rights Reserved. Shared for viewing and academic review; copying, modifying, or redistributing requires written permission.
