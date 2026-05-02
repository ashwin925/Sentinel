# Sentinel

Real-Time Multi-Tenant Inventory & Supply Chain Orchestrator.

## Stack

- React + Vite frontend
- Tailwind CSS, Framer Motion, Lucide, Recharts
- Express backend with validation, security middleware, compression, and JSON-file persistence
- Multi-tenant seeded data for inventory, suppliers, shipments, orders, facilities, and events

## Run locally

```bash
npm install
npm run dev
```

Frontend: `http://localhost:5173`

Dev API: `http://localhost:8081/api`

## Production build

```bash
npm run build
npm run start:win
```

The Express server serves the built frontend from `dist` in production mode.

Production app/API: `http://localhost:8080`

## Deploy on Vercel

Use the default Vercel settings for a Vite project:

- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

The repository includes `api/[...path].js`, which exposes the Express API as Vercel serverless functions, and `vercel.json`, which keeps `/api/*` routed to JSON endpoints while all other routes serve the React app.

Note: Vercel serverless functions do not provide a normal persistent writable filesystem. Sentinel uses seeded in-memory operational data on Vercel so all workflows run in the deployed app. For permanent shared production data across users and cold starts, connect the store to Vercel Postgres, Neon, Supabase, or another database.

## Environment

Copy `.env.example` to `.env` if you want to customize the API port, data file, or client origin.
