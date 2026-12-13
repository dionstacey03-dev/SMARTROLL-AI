# SMARTROLL AI

**AI-powered school attendance management system**

SMARTROLL AI is a web application for managing school attendance, reviewing attendance analytics and generating AI-assisted attendance insights. The interface uses a responsive dashboard with role-oriented navigation, light/dark themes and Sri Lankan-oriented sample data.

> **Project status:** Active development. Review authentication, data persistence, authorization and deployment settings before using real student records. Demo data and demo credentials must not be treated as production accounts.

## Features

- Attendance dashboard with summary metrics and visual reports.
- Class-wise attendance views and attendance insights.
- Role-oriented application navigation.
- Responsive interface with light and dark themes.
- AI attendance-insight endpoint using the configured Gemini integration.
- Sri Lankan sample-data documentation in [docs/SRI_LANKAN_DEMO_DATA.md](docs/SRI_LANKAN_DEMO_DATA.md).

## Technology

- React 19, TypeScript and Vite.
- Tailwind CSS and Recharts.
- Express server with TypeScript runtime through `tsx`.
- Google GenAI SDK for the configured insights integration.

## Repository layout

- `src/` — frontend application.
- `api/` — API/serverless integration.
- `server.ts` — application server entry point.
- `docs/` — project documentation.
- `.env.example` — environment-variable template.

## Requirements

- Node.js compatible with the versions declared in `package.json`.
- npm or Bun (the repository includes a Bun lockfile).
- Gemini API credentials only if using the live AI-insights integration.

## Local development

```bash
npm install
```

Create a local `.env` from `.env.example` and configure only the variables required by the features you intend to run. Never commit real credentials.

Start the development server:

```bash
npm run dev
```

Run static type checking:

```bash
npm run typecheck
```

Create a production build:

```bash
npm run build
```

Preview the production frontend build:

```bash
npm run preview
```

The repository currently defines type-check and build scripts; it does not currently declare a dedicated automated test script. A successful type-check/build is not a substitute for functional, authorization or browser testing.

## Environment and security

- Keep API keys and database credentials in server-side environment variables.
- Never expose private keys through `VITE_*` variables or commit populated `.env` files.
- Restrict CORS to the exact deployed frontend origin.
- Verify authentication and role authorization on every protected server endpoint.
- Use synthetic student data for development and screenshots.
- Review privacy, retention, access logging and applicable education-data requirements before production use.

## Documentation

See [Sri Lankan demo data](docs/SRI_LANKAN_DEMO_DATA.md) for the documented sample-data conventions.

## License

No license is currently declared. All rights are reserved by the repository owner unless a license is added.
