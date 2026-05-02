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

## Environment

Copy `.env.example` to `.env` if you want to customize the API port, data file, or client origin.
