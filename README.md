# Smart Study Planner (MERN)

A full-stack web app that builds a personal study timetable from your subjects, topics, exam dates and available study hours, tracks real study time, and automatically re-plans missed sessions.

**Stack:** MongoDB + Mongoose, Express, React (Vite), Node.js, Bootstrap 5, Recharts, React Router, Axios, JWT, bcryptjs.

## What you need installed
| Tool | Version | Check with |
|------|---------|-----------|
| Node.js | 18 or newer | `node -v` |
| MongoDB | Community Server 6+ running locally, **or** a free MongoDB Atlas cluster | `mongosh` |

## Install and run (two terminals)

### 1. Backend
```bash
cd server
npm install
cp .env.example .env        # Windows (cmd): copy .env.example .env
```
Open `server/.env` and set:
- `MONGO_URI` - leave the default for local MongoDB (`mongodb://127.0.0.1:27017/smart_study_planner`) or paste your Atlas connection string.
- `JWT_SECRET` - any long random string (for example 40+ random characters).

Optional: load demo data, then start the API:
```bash
npm run seed                # creates demo@student.com / demo123 with subjects, topics and a timetable
npm run dev                 # API on http://localhost:5000  (use "npm start" without auto-reload)
```

### 2. Frontend
```bash
cd client
npm install
npm run dev                 # app on http://localhost:5173
```
Open http://localhost:5173, register a new account (or log in with the demo account).

If your API is not at `http://localhost:5000`, copy `client/.env.example` to `client/.env` and change `VITE_API_URL`.

### 3. Run the API tests (optional)
Scheduler logic test (no database needed): `cd server && npm run test:scheduler`. With the backend running, the full API test: `cd server && npm test` (uses Node 18 built-in `fetch`; creates a temporary user and prints PASS/FAIL for each check).

## First-use walkthrough
1. **Settings** - set study hours per day, start time and revision days.
2. **Subjects** - add subjects with exam dates.
3. **Topics** - add topics with difficulty and estimated time.
4. **Timetable** - press *Generate / regenerate*.
5. **Study timer** - start a session, pause/resume, stop. Actual time is saved and progress updates.
6. Skip a day, then open the Dashboard: missed sessions are re-planned and you get a notification.

## Project structure
```
smart-study-planner/
  server/
    server.js            app entry point
    config/db.js         MongoDB connection
    models/              User, Subject, Topic, StudySchedule, StudySession, Notification
    controllers/         request handling for each module
    routes/              URL -> controller mapping
    middleware/          auth.js (JWT), error.js (error handling)
    services/            scheduler.js (core algorithm), notificationService.js, topicService.js
    utils/               date helpers, asyncHandler, httpError, pick
    seed.js              demo data      tests/smoke.test.js   API test
  client/src/
    pages/               13 pages (Landing, Login, Register, Dashboard, Subjects, Topics,
                         Timetable, CalendarPage, Timer, Progress, Notifications, Profile, Settings)
    components/          Modal, ConfirmModal, StatCard, SlotCard, Loader, EmptyState, Alert
    layouts/             DashboardLayout (sidebar)    context/  AuthContext
    services/api.js      Axios + token handling       hooks/    useFetch
    utils/format.js      date/time helpers            assets/   styles.css
  docs/PROJECT_DOCUMENTATION.md
```

## REST API summary
All routes except register/login need the header `Authorization: Bearer <token>`. Every query is filtered by the logged-in user, so students can only reach their own data.

| Area | Endpoints |
|------|-----------|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Profile | `PUT /api/profile`, `PUT /api/profile/password` |
| Subjects | `GET/POST /api/subjects`, `PUT/DELETE /api/subjects/:id` |
| Topics | `GET/POST /api/topics`, `PUT/DELETE /api/topics/:id`, `PATCH /api/topics/:id/status` |
| Schedule | `GET/POST /api/schedule`, `PUT/DELETE /api/schedule/:id`, `POST /api/schedule/generate`, `POST /api/schedule/auto-adjust` |
| Sessions | `GET /api/sessions`, `GET /api/sessions/active`, `POST /api/sessions/start`, `PUT /api/sessions/:id/pause\|resume\|stop`, `DELETE /api/sessions/:id` |
| Progress | `GET /api/progress` |
| Notifications | `GET /api/notifications`, `PUT /api/notifications/read-all`, `PUT /api/notifications/:id/read`, `DELETE /api/notifications/:id` |

## Troubleshooting
- **"MongoDB connection failed"** - MongoDB is not running or `MONGO_URI` is wrong.
- **"Missing MONGO_URI or JWT_SECRET"** - you forgot `cp .env.example .env`.
- **"Cannot reach the server"** in the browser - start the backend, and make sure `CLIENT_URL` in `server/.env` matches the address the frontend runs on.
- **Port in use** - change `PORT` in `server/.env` (and `VITE_API_URL` in the client).
