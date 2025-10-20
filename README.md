# RandomUser Manager

Full-stack assignment: Node.js + Express + MySQL backend and Vue 3 + Vuetify frontend.

## Prerequisites
- Node.js >= 18
- MySQL >= 8

## Backend (`backend/`)
1. Copy `backend/.env.example` to `backend/.env` and set values.
2. Install deps:
```
cd backend
npm install
```
3. Start in dev:
```
npm run dev
```
4. Health check: `GET http://localhost:3000/api/health`
5. Seed 1000 users:
```
POST http://localhost:3000/api/users/fetch
```
6. List users (pagination + filters):
```
GET http://localhost:3000/api/users?page=1&pageSize=25&name=jo&email=jo&city=yo
```
7. Update user:
```
PUT http://localhost:3000/api/users/:uuid
Body: { "name": "...", "email": "...", "city": "..." }
```

## Frontend (`frontend/`)
1. Copy `frontend/.env.example` to `frontend/.env` and adjust `VITE_API_BASE_URL` if needed.
2. Install deps:
```
cd frontend
npm install
```
3. Run dev server:
```
npm run dev
```
4. Open `http://localhost:5173`.

## Notes
- Backend CORS allows `http://localhost:5173` by default.
- Users table columns: `uuid (PK)`, `name`, `email`, `city`, timestamps.
- RandomUser source: `https://randomuser.me/api/?results=20&page=<n>` until 1000 rows are inserted (de-dup by `uuid`).

---

## What this project does

Fetch users from RandomUser, save them in MySQL, and show them in a Vue + Vuetify table. You can filter, paginate, and edit a user’s name, email, and city.

## Getting started (Windows PowerShell)

1) Create the schema (Workbench or CLI):
```sql
CREATE DATABASE IF NOT EXISTS randomuser_manager
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

2) Backend env: copy `backend/.env.example` → `backend/.env` and set your DB values:
```ini
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=randomuser_manager
CORS_ORIGIN=http://localhost:5173
```

3) Install and run:
```powershell
# backend
cd backend
npm install
npm run dev

# health check (PowerShell)
iwr http://localhost:3000/api/health | Select-Object -ExpandProperty Content

# frontend (new terminal or go back up)
cd ../frontend
npm install
npm run dev
```
Open http://localhost:5173

4) Seed users (optional):
```powershell
iwr -Method POST http://localhost:3000/api/users/fetch | Select-Object -ExpandProperty Content
```

## API cheatsheet

- `GET /api/health` → `{ "status": "ok" }`
- `POST /api/users/fetch` → pulls from RandomUser and upserts until ~1000 rows
- `GET /api/users` → list with `page`, `pageSize`, and optional `name|email|city` filters
- `PUT /api/users/:uuid` → update `{ name, email, city }`

Example list response:
```json
{
  "page": 1,
  "pageSize": 25,
  "total": 1000,
  "data": [ { "uuid": "...", "name": "...", "email": "...", "city": "..." } ]
}
```

## Frontend notes

- Loads 25 rows by default.
- Filter box matches on name, email, and city.
- Edit opens a dialog; Save sends `PUT /api/users/:uuid`.
- “Fetch & Seed 1000” fills the table if your DB is empty.

## Project layout

```
RandomUser Manager/
├─ backend/
│  ├─ src/
│  │  ├─ index.js          # Express app, routes, health
│  │  ├─ lib/db.js         # MySQL pool + ensureDatabase()
│  │  └─ routes/users.js   # /api/users endpoints
│  ├─ .env.example
│  └─ package.json
└─ frontend/
   ├─ src/
   │  ├─ main.js           # Vue + Vuetify setup
   │  ├─ App.vue
   │  └─ components/UsersTable.vue
   ├─ .env.example
   └─ package.json
```

## Tips & troubleshooting

- On Windows PowerShell, use `iwr` instead of `curl`.
  - Health: `iwr http://localhost:3000/api/health | Select-Object -ExpandProperty Content`
  - Seed: `iwr -Method POST http://localhost:3000/api/users/fetch | Select-Object -ExpandProperty Content`
- `ER_ACCESS_DENIED_ERROR` → wrong DB user/password or no privileges.
- `Unknown database` → create `randomuser_manager` first.
- Port conflicts → change `PORT` in `backend/.env` or stop the process using it.
