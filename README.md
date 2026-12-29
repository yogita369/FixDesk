# FixDesk — Maintenance Complaint Tracker

FixDesk is a full-stack **MERN** maintenance complaint tracking application for residential communities and campuses. Residents can submit and monitor maintenance requests, while administrators assign technicians, manage status transitions, and maintain a complete audit history for every complaint.

- **Live App (Frontend):** https://fixdeskapp.vercel.app
- **Live API (Backend):** https://fixdesk-0n8i.onrender.com/api/health
- **GitHub Repository:** https://github.com/yogita369/FixDesk

> **Note:** The backend is hosted on Render's free tier, so the first request after inactivity may take ~30–50 seconds to wake up.

---

## Features & Functionality

### Authentication & Role-Based Access
- Secure user registration and login using **bcryptjs** password hashing and **1-day JWT** tokens.
- Server-enforced role separation between **Resident** and **Admin** accounts.
- Public registration always assigns the `resident` role (attempting to pass `role: "admin"` is ignored).
- Protected `/api/auth/me` session restoration on page reload.
- Admin account provisioning via an environment-configured seed script (`npm run seed:admin`).

### Complaint Management & Workflow
- **Create complaints** with title, category (`Electrical`, `Plumbing`, `Cleaning`, `Internet`, `Other`), location, priority (`Low`, `Medium`, `High`), and description.
- **Role-scoped visibility:** Residents see only their own complaints; Admins see all complaints.
- **Status workflow enforced on the backend:**
  - `Open` → `In Progress` *(Admin)*
  - `In Progress` → `Resolved` *(Admin)*
  - `Resolved` → `Closed` *(Admin or Resident owner)*
  - `Resolved` → `Reopened` *(Resident owner, requires a note explaining why)*
  - `Reopened` → `In Progress` *(Admin)*
  - `Closed` is terminal (no further transitions or assignments).
- **Staff assignment:** Admins can assign or reassign complaints to technicians/vendors; each assignment is recorded in history.
- **Activity history timeline:** Every creation, assignment, status change, and note is stored with timestamp and author.
- **Search, filtering & pagination:** Debounced search across title, location, description, and assignee; filters for status, category, and priority; server-side pagination.
- **Live status counts:** MongoDB aggregation endpoint powering clickable dashboard summary cards.
- **Safe deletion:** Residents can delete only their own `Open` complaints; Admins can delete complaints when needed.
- **Validation & error handling:** Request body validation, ObjectId checks, duplicate-key handling, Mongoose `ValidationError`/`CastError` mapping, and malformed JSON handling.

---

## Technologies Used

| Layer | Technology |
| --- | --- |
| Database | MongoDB Atlas, Mongoose 9 |
| Backend | Node.js, Express.js 5 (CommonJS), JSON Web Tokens, bcryptjs, dotenv, cors |
| Frontend | React 19, Vite 6, custom CSS design system |
| AI Tool | Code0 (CodeZero) VS Code extension |
| API Testing | VS Code REST Client (`server/test.http`), end-to-end verification |

---

## Application Architecture

```text
FixDesk/
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── api/client.js           # Centralized API client & JWT header handling
│   │   ├── context/AuthContext.jsx # Session restoration, login, register, logout
│   │   ├── components/
│   │   │   ├── StatusBadge.jsx     # Status badges & priority indicators
│   │   │   ├── ComplaintModal.jsx  # New complaint form modal
│   │   │   └── ComplaintDetailDrawer.jsx # Details, workflow actions, history timeline
│   │   ├── pages/
│   │   │   ├── AuthPage.jsx        # Split-layout Login & Register view
│   │   │   └── DashboardPage.jsx   # Stats cards, search/filters, table, pagination
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   └── vite.config.js              # Dev proxy: /api -> http://localhost:5000
└── server/                         # Express 5 + Mongoose backend (CommonJS)
    ├── src/
    │   ├── config/db.js            # MongoDB Atlas connection helper
    │   ├── models/
    │   │   ├── User.js             # User schema (resident / admin)
    │   │   └── Complaint.js        # Complaint schema, enums, allowed transitions
    │   ├── middleware/
    │   │   ├── auth.js             # JWT authentication & requireAdmin middleware
    │   │   └── errorHandler.js     # Centralized HTTP error mapping
    │   ├── validators/
    │   │   ├── auth.js             # Register & login validation
    │   │   └── complaints.js       # Complaint create, assign, status, query validation
    │   ├── routes/
    │   │   ├── auth.js             # /api/auth/*
    │   │   └── complaints.js       # /api/complaints/*
    │   ├── scripts/
    │   │   ├── seedAdmin.js        # Idempotent admin account seed from .env
    │   │   └── seedDemo.js         # Optional local demo resident + sample complaints
    │   ├── app.js                  # Express app setup
    │   └── server.js               # Entry point
    ├── .env.example
    └── test.http                   # REST Client test collection
```

### Status Flow Diagram

```mermaid
flowchart LR
    Open["Open"] -->|"Admin"| InProgress["In Progress"]
    InProgress -->|"Admin"| Resolved["Resolved"]
    Resolved -->|"Admin or Resident"| Closed["Closed"]
    Resolved -->|"Resident (note required)"| Reopened["Reopened"]
    Reopened -->|"Admin"| InProgress
```

---

## API Overview

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/register` | Public | Register a new resident |
| `POST` | `/api/auth/login` | Public | Login and receive a 1-day JWT |
| `GET` | `/api/auth/me` | Authenticated | Return the currently authenticated user |
| `GET` | `/api/complaints/meta` | Authenticated | Return enums and allowed status transitions |
| `GET` | `/api/complaints/stats` | Authenticated | Return status and category counts (role-scoped) |
| `GET` | `/api/complaints` | Authenticated | List complaints (`status`, `category`, `priority`, `q`, `page`, `limit`) |
| `POST` | `/api/complaints` | Authenticated | Create a new complaint (`Open`) |
| `GET` | `/api/complaints/:id` | Owner / Admin | View complaint details & full history |
| `PATCH` | `/api/complaints/:id/assign` | Admin | Assign or reassign staff (logs history) |
| `PATCH` | `/api/complaints/:id/status` | Role-checked | Update status using workflow rules |
| `DELETE` | `/api/complaints/:id` | Admin / Owner (`Open`) | Delete a complaint |

---

## Setup & Installation

### Prerequisites
- **Node.js** 18+ (tested on v24)
- **MongoDB Atlas** cluster (with your current IP address whitelisted under **Network Access**)

### 1. Clone the Repository
```bash
git clone https://github.com/yogita369/FixDesk.git
cd FixDesk
```

### 2. Configure Backend Environment
Create `server/.env` from `server/.env.example`:
```bash
cp server/.env.example server/.env
```
Fill in your values in `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb+srv://<USER>:<PASSWORD>@<CLUSTER>.mongodb.net/fixdesk
JWT_SECRET=<your_long_random_secret>
ADMIN_NAME=FixDesk Admin
ADMIN_EMAIL=admin@fixdesk.local
ADMIN_PASSWORD=<strong_password_min_8_chars>
```

### 3. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 4. Seed Admin Account (and Optional Demo Complaints)
```bash
cd server
npm run seed:admin
npm run seed:demo   # optional: creates a demo resident and 6 sample complaints
```

---

## Running the Application

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`)**
```bash
cd server
npm run dev
```

**Terminal 2 — React Frontend (`http://localhost:5173`)**
```bash
cd client
npm run dev
```

Vite proxies `/api` requests directly to `http://localhost:5000` during development.

To build the frontend for production:
```bash
cd client
npm run build
```

---

## Screenshots

### Login & Registration
![FixDesk Login Page](docs/screenshots/01-login.png)

### Admin Console (Status Counts, Search, Filters & Table)
![FixDesk Admin Dashboard](docs/screenshots/02-admin-dashboard.png)

### Admin Detail Drawer (Assignment, Workflow Actions & History)
![FixDesk Admin Detail Drawer](docs/screenshots/03-admin-detail-drawer.png)

### Resident Detail Drawer (Confirm & Close / Reopen)
![FixDesk Resident Detail Drawer](docs/screenshots/04-resident-detail-drawer.png)

---

## AI Development Experience (Code0 / CodeZero)

I used the **Code0 (CodeZero)** VS Code extension during backend development to plan and implement core features while independently reviewing, testing, and verifying every change:

1. **Authentication API & Middleware Implementation (Plan `6b32a56518b0984e77170e1e`, commit `ea3c637` → cherry-picked to `main` as `4496fa5`)**
   - *How Code0 helped:* Generated CommonJS `/register`, `/login`, and `/me` routes using `bcryptjs` and 1-day JWTs, plus `auth`/`requireAdmin` middleware, input validators, and centralized error handling without altering existing Mongoose schemas.
   - *Independent verification:* Reviewed each generated file, tested endpoints with REST Client (including passing `"role": "admin"` during registration to confirm privilege escalation is blocked), and checked syntax with `node -c`.
   - *Outcome:* Working, clean authentication layer with server-enforced roles.

2. **Branch Isolation Discovery & Git Recovery**
   - *How Code0 helped:* Code0 created its auth changes on an isolated branch (`code0/c-users-1092au-code0-plans-fixdesk-auth-api`) and also committed its local task note (`.code0/tasks/...`) in a second commit (`2581ef1`).
   - *Independent verification:* Inspected `git status`, `git branch -a`, and `git log --oneline --graph --decorate --all`. Verified that `ea3c637` held all auth files while `2581ef1` only held `.code0/` metadata.
   - *Outcome:* Cherry-picked only `ea3c637` onto `main` (`4496fa5`) and verified `git diff ea3c637 HEAD -- server/` was empty — keeping `main` clean without committing `.code0/`.

3. **Complaint API Planning Review (Plan `6b32aba21e966c2ba1d89f7c`)**
   - *How Code0 helped:* Drafted the task breakdown for Complaint APIs, workflow validation, and an environment-configured admin seed script.
   - *Independent verification:* Caught that Code0's plan included re-adding authentication middleware because it had read `main` before `ea3c637` was integrated; rejected the redundant expanded scope rather than duplicating auth code.
   - *Outcome:* Avoided duplicate files and kept the backend architecture cohesive.

---

## Known Limitations

- Single-instance JWT auth without refresh tokens or password-reset email flow.
- Technicians (`assignedTo`) are stored as free-text names rather than a separate staff collection/user role.
- No file/image attachment uploads for complaints (text details and location only).
- Real-time push updates (WebSockets) are not included; data refreshes on user actions and page reload.
- Automated unit/integration test suite (Jest/Supertest) is not yet configured; endpoints are tested via `server/test.http` and live verification scripts.
- Requires the running machine's IP address to be whitelisted in MongoDB Atlas Network Access.

---

## Repository & Submission

- **GitHub Repository:** https://github.com/yogita369/FixDesk
