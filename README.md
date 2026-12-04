<div align="center">

# SMARTROLL AI

### Intelligent Attendance. Clearer Insights. Better School Operations.

**A modern, AI-assisted school attendance experience built for clarity, consistency, and smarter everyday decisions.**

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-Visit_App-7C3AED?style=for-the-badge&logo=vercel&logoColor=white)](https://smartroll-ai.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-Source_Code-181717?style=for-the-badge&logo=github)](https://github.com/dionstacey03-dev/SMARTROLL-AI)
[![Deployment](https://img.shields.io/badge/Deployment-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com)

<br/>

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111827)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-AI-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)
![License](https://img.shields.io/badge/License-Private-lightgrey?style=flat-square)

</div>

---

## ✦ Overview

**SMARTROLL AI** is a responsive school attendance dashboard concept that brings attendance monitoring, class-level visibility, student records, school events, and AI-generated insights into one cohesive interface.

The experience is designed around a simple idea: attendance data should be easy to understand and useful to act on. Administrators and teachers can review daily attendance patterns, follow class activity, and explore concise insights without navigating a cluttered interface.

The current release is a **public interactive demo** featuring a fictional Sri Lankan school and synthetic student data. It is not yet a production system for managing real student records.

## ✦ Live experience

<div align="center">

### Explore SMARTROLL AI

[**Open the live application →**](https://smartroll-ai.vercel.app)

Deployed on Vercel · Production region: Singapore

</div>

## ✦ Product highlights

| Area | What it offers |
|---|---|
| **Attendance overview** | At-a-glance totals for present, absent, late, and overall attendance |
| **Attendance analytics** | Weekly trends, class comparisons, and attendance-rate visualizations |
| **Class monitoring** | Class-level roll-call progress and teacher visibility |
| **Student directory** | Searchable student records, attendance status, and profile details |
| **AI insights** | Gemini-powered summaries and practical recommendations based on submitted attendance data |
| **Events & calendar** | Upcoming school activities and school-holiday information |
| **Attendance alerts** | Low-attendance indicators and reminder-oriented workflows |
| **Role perspectives** | Administrator, teacher, parent, and student interface perspectives |
| **Personalization** | Light and dark themes, collapsible navigation, responsive layouts, and animated interactions |

### Designed with care

- **Clay-inspired visual language** with lavender/violet accents in light mode and charcoal/violet styling in dark mode.
- **Responsive layouts** for desktop and smaller screens.
- **Accessible interaction patterns**, including keyboard-friendly navigation and clear focus states.
- **Loading skeletons and motion details** to make transitions feel deliberate.
- **Sri Lankan demo context**, with synthetic Sinhala, Tamil, and English names and the Asia/Colombo timezone.

## ✦ Screens & experience

The application is organized around these core areas:

1. **Dashboard** — daily attendance KPIs, weekly chart, class breakdown, recent activity, upcoming events, and AI insights.
2. **Roll Call** — class attendance workflow and status updates.
3. **Students** — student directory and individual attendance details.
4. **Analytics** — attendance patterns and performance trends.
5. **AI Insights** — concise, data-grounded observations.
6. **Events** — school calendar and upcoming activities.

> Screenshots can be added to this section as the interface evolves. No placeholder screenshots are used in this README.

## ✦ Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS 4, custom design tokens |
| Motion & interaction | Motion |
| Charts & visualization | Recharts, D3 |
| Icons | Lucide React |
| API server | Node.js, Express |
| AI integration | Google Gemini via `@google/genai` |
| Deployment | Vercel |
| CI | GitHub Actions |

## ✦ Architecture

```mermaid
flowchart TD
    U[School user] --> UI[React + TypeScript interface]
    UI --> LS[Browser local storage]
    UI --> API[API layer]
    API --> AI[Google Gemini API]
    UI --> V[Vercel hosting]
    V --> H[Health endpoint]
    V --> I[AI insights endpoint]
```

### Current data flow

- The dashboard is populated by a bundled fictional Sri Lankan demo dataset.
- Interactive demo changes are persisted in the browser using a versioned local-storage namespace.
- AI insight requests are sent to a server-side endpoint; the Gemini API key is never intended to be exposed in browser code.
- A health endpoint reports whether the server has its expected environment configuration.

**Important:** A Neon PostgreSQL project and initial schema have been prepared separately, but the current attendance UI is not yet connected to that database. Authentication, tenant isolation, and database-backed student/attendance CRUD are not implemented in this release.

## ✦ Getting started

### Prerequisites

- [Bun](https://bun.sh/) 1.4 or later
- Node.js 24 or later
- A Google Gemini API key (optional for the dashboard; required for live AI insight generation)

### 1. Clone the repository

```bash
git clone https://github.com/dionstacey03-dev/SMARTROLL-AI.git
cd SMARTROLL-AI
```

### 2. Install dependencies

```bash
bun install
```

### 3. Configure environment variables

Create a local `.env` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
PORT=3000
```

Keep secrets in server-side environment variables. **Never commit your real API key** or place it in a `VITE_*` variable.

### 4. Start the development server

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Create a production build

```bash
bun run typecheck
bun run build
```

To preview the built frontend with Vite:

```bash
bun run preview
```

## ✦ Available scripts

| Command | Description |
|---|---|
| `bun run dev` | Starts the Express development server with Vite middleware |
| `bun run build` | Runs TypeScript checks and creates the production frontend build |
| `bun run typecheck` | Runs the TypeScript compiler without emitting files |
| `bun run lint` | Runs the configured TypeScript validation |
| `bun run preview` | Previews the built frontend with Vite |
| `bun run start` | Starts the Node/Express server |
| `bun run start:prod` | Starts the production server |
| `bun run clean` | Removes generated build output |

## ✦ API reference

The Vercel deployment exposes these serverless endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Returns service health and configuration flags |
| `POST` | `/api/insights` | Generates attendance insights using Gemini |

### Health check

```bash
curl https://smartroll-ai.vercel.app/api/health
```

The response includes `ok`, `service`, `databaseConfigured`, and `geminiConfigured` fields. Configuration flags indicate whether environment variables are present; they do not verify database connectivity or prove that the app uses the database.

### AI insights

The `POST /api/insights` endpoint accepts an attendance summary, an optional role perspective, class summaries, and upcoming events. The endpoint validates and bounds incoming data before sending a prompt to Gemini.

Configure these server-side Vercel environment variables to enable live AI insights:

| Variable | Required | Description |
|---|---:|---|
| `GEMINI_API_KEY` | Yes, for AI | Google Gemini API key |
| `GEMINI_MODEL` | No | Gemini model override; defaults to `gemini-2.5-flash` |

Do not add secrets to source control.

## ✦ Sri Lankan demo dataset

The demo currently uses **Lakview International College**, a fictional school created for product demonstrations.

- Synthetic student, guardian, teacher, and administrator identities.
- Sinhala, Tamil, and English-script sample names.
- Fictional email addresses under reserved `.example` domains.
- Sri Lankan school terminology and the `Asia/Colombo` timezone.
- Sample attendance records, activities, and school events.

Read the [Sri Lankan Demo Data guide](docs/SRI_LANKAN_DEMO_DATA.md) for the dataset scope and safeguards.

**Privacy note:** All demo identities are fictional. Do not use real student, guardian, or staff information in the public demo.

## ✦ Deployment

SMARTROLL AI is configured for Vercel deployment.

1. Import `dionstacey03-dev/SMARTROLL-AI` into Vercel.
2. Keep the project framework set to **Vite**.
3. Use `bun run build` as the build command.
4. Set the output directory to `dist`.
5. Add `GEMINI_API_KEY` as an encrypted server-side environment variable if live AI insights are required.
6. Deploy and verify `/api/health`.

The repository includes `vercel.json` for the Vite build and API function configuration. GitHub Actions runs TypeScript validation and a production build on repository changes.

## ✦ Security & responsible use

- Server-side API key handling for Gemini.
- Request payload validation and bounded input sizes.
- API rate limiting and defensive response headers in the Express server.
- No real student or guardian data in the sample dataset.
- Browser-local demo persistence is not a secure multi-user data store.

Before using this project with a real school, implement and independently review:

- Authentication, secure password handling, and account recovery.
- Role-based authorization enforced by the backend (not only UI role switching).
- School-level tenant isolation and database access controls.
- Database-backed attendance and student record operations.
- Audit logging, backups, retention policies, and privacy controls.
- Secure deployment secrets, monitoring, and incident response.
- Appropriate legal, institutional, and parental approvals for student data processing.

## ✦ Roadmap

- [x] Responsive attendance dashboard and core navigation
- [x] Attendance trends, class summaries, and student directory
- [x] Role-based interface perspectives
- [x] Fictional Sri Lankan multilingual demo dataset
- [x] Gemini insights API endpoint
- [x] Vercel production deployment
- [x] GitHub Actions typecheck and build workflow
- [ ] Connect the attendance application to Neon PostgreSQL
- [ ] Implement authentication and backend-enforced role permissions
- [ ] Add secure school and tenant onboarding
- [ ] Replace simulated reminder flows with real notification providers
- [ ] Add end-to-end tests for critical attendance workflows
- [ ] Optimize route-level code splitting and bundle size

## ✦ Contributing

This repository is evolving. For a contribution:

1. Fork the repository.
2. Create a focused feature branch.
3. Keep changes small and explain the motivation.
4. Run `bun run typecheck` and `bun run build`.
5. Open a pull request with a clear summary and test notes.

Please do not include real student information, API keys, credentials, or private school records in commits or issues.

## ✦ License

No open-source license is currently specified in this repository. Unless a license is added by the project owner, the source remains subject to the default applicable copyright terms.

---

<div align="center">

**SMARTROLL AI** · See attendance more clearly.

Built with care for smarter school operations.

[Live Demo](https://smartroll-ai.vercel.app) · [Repository](https://github.com/dionstacey03-dev/SMARTROLL-AI) · [Report an issue](https://github.com/dionstacey03-dev/SMARTROLL-AI/issues)

</div>
