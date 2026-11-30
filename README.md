# Calorie Tracker

A React, TypeScript, and Material UI frontend backed by an Express API and
PostgreSQL. The app supports food logging, date filtering, USDA FoodData Central
lookup, calorie-limit warnings, and administrator dashboards and reports.

## Requirements

- Node.js supported by Vite 8 and npm
- Docker Compose with PostgreSQL 17, or an existing PostgreSQL database
- A USDA FoodData Central API key for food search (optional)

## Local setup

1. Copy the root environment template and set a random local-only database
   password:

   ```sh
   cp .env.example .env
   ```

2. Start the bundled development database:

   ```sh
   docker compose up -d db
   ```

3. Create `server/.env` from `server/.env.example`. Set `DATABASE_URL` to use
   the same local database password (URL-encode special characters) and replace
   both development tokens with distinct random values. The example user and
   administrator IDs match the seed data. Set `FDC_API_KEY` to enable USDA
   lookup.

4. Apply the schema and seed records from the repository root:

   ```sh
   docker compose exec -T db psql -U calorie_user -d calorie_tracker < server/src/db/schema.sql
   docker compose exec -T db psql -U calorie_user -d calorie_tracker < server/src/db/seed.sql
   ```

   If using a database other than the bundled Compose service, run those SQL
   files with your database's `psql` connection instead.

5. Create `client/.env.local` with the API URL and the matching development
   tokens from `server/.env`:

   ```dotenv
   VITE_API_URL=http://localhost:5000
   VITE_DEV_USER_TOKEN=<same value as AUTH_USER_TOKEN>
   VITE_DEV_ADMIN_TOKEN=<same value as AUTH_ADMIN_TOKEN>
   ```

6. In separate terminals, install and start the API and frontend:

   ```sh
   cd server
   npm install
   npm run dev
   ```

   ```sh
   cd client
   npm install
   npm run dev
   ```

   Open the Vite URL shown in the client terminal. The API health check is
   available at `http://localhost:5000/api/health`.

## Development checks

Run commands from the corresponding `client/` or `server/` directory:

| Check | Command |
|---|---|
| Client production build and TypeScript check | `npm run build` |
| Client tests | `npm test` |
| Client lint | `npm run lint` |
| Server TypeScript build | `npm run build` |
| Server USDA service tests (no database required) | `npm test` |

## API overview

- `GET /api/auth/me` — authenticated user profile
- `/api/food-entries` — authenticated, user-owned food-entry CRUD
- `/api/foods/search` and `/api/foods/:fdcId` — authenticated USDA search and
  nutrition details
- `/api/admin/users`, `/api/admin/food-entries`, and
  `/api/admin/reports` — administrator-only user, entry, and reporting data

Food-entry timestamps are ISO 8601 values. Home date filtering uses the
browser's local calendar dates. Admin reports accept an IANA `timezone` and
summarize the current and previous seven local calendar days.

## Authentication and deployment status

This repository currently uses predefined development Bearer tokens rather
than a real login/session system. `VITE_DEV_USER_TOKEN` and
`VITE_DEV_ADMIN_TOKEN` are read only in Vite development mode; never put real or
production credentials in frontend environment variables. The server refuses
to start with `NODE_ENV=production` until production authentication is
implemented. Do not deploy this demo authentication setup as a production
application.

Keep `server/.env` and `client/.env.local` private and untracked. The Compose
database password is read from the ignored root `.env` file, and its port is
bound to localhost. Compose database configuration is for local development
only.
