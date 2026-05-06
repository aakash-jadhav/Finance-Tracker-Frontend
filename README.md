# Personal Finance Tracker — Frontend

React (Vite) + TypeScript SPA using Mantine UI, TanStack Query, and Mantine React Table. Talks to the backend API for auth, transactions, and dashboard data.

## Requirements

- Node.js 20+ (recommended)
- Backend API running (see `../backend/README.md`)

## Setup

1. Optional: copy `.env.example` to `.env` and edit if your API is not at `http://localhost:4000`:

   ```bash
   cp .env.example .env
   ```

   If you skip this step, the client still defaults to `http://localhost:4000`.

2. Install and run:

   ```bash
   npm install
   npm run dev
   ```

   Open the URL shown in the terminal (typically `http://localhost:5173`).

## Scripts

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Vite dev server          |
| `npm run build` | Typecheck + production build |
| `npm run preview` | Preview production build locally |
| `npm run test`  | Vitest                   |
| `npm run lint`  | ESLint                   |

## Features

- Login / register with JWT stored in `localStorage`
- Dashboard: income, expense, balance, monthly bar chart, expenses by category
- Transactions: add form, server-side filtered table, edit modal, delete
- Theme toggle (light/dark)

## Project layout

- `src/main.tsx` — App bootstrap, Mantine theme, notifications
- `src/App.tsx` — Shell, routing between auth and main content
- `src/lib/` — `apiClient` (fetch + JWT), shared `queryClient`
- `src/features/auth/` — Auth page, API helpers, token storage
- `src/features/dashboard/` — Dashboard panel
- `src/features/transactions/` — Table panel, types, API module
- `src/test/` — Vitest setup and test helpers
