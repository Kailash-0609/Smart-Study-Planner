# Smart Study Planner - Project Documentation

## 1. Architecture
Client-server architecture. The React single-page app (Vite, port 5173) talks to the Express REST API (port 5000) with Axios. The API stores data in MongoDB through Mongoose. Authentication uses a JWT sent in the `Authorization` header.

```
React (pages, components, context)  --Axios/JSON-->  Express routes -> controllers -> services
                                                                        |
                                                          Mongoose models -> MongoDB
```
- **Routes** map URLs to **controllers**; controllers validate input and return JSON.
- **Services** hold logic shared by several controllers (scheduler, notifications, topic status).
- **Middleware**: `auth.js` verifies the JWT; `error.js` converts any error into `{ message }` with the right HTTP status.
- **Security**: bcrypt password hashing, JWT, ownership filter (`user: req.user._id`) on every query, field whitelisting (`pick`), secrets only in `.env`.

## 2. Data model (ObjectId references)
| Model | Key fields |
|-------|-----------|
| User | name, email (unique), password (hashed, hidden), university, course, semester, dailyStudyHours, studyStartHour, revisionDays, maxTopicsPerDay, browserNotifications |
| Subject | user, name, description, examDate, color |
| Topic | user, subject, name, description, difficulty, estimatedMinutes, status, priority, missedCount, actualMinutes |
| StudySchedule | user, subject, topic (null for revision), date, startTime, durationMinutes, type (study/revision), status (planned/completed/missed), manual |
| StudySession | user, subject, topic, schedule, status (running/paused/completed), accumulatedSeconds, durationSeconds, estimatedMinutes |
| Notification | user, type, message, key (de-duplication), read |

## 3. Modules
- **Authentication and profile** - register, login, protected routes, profile and password update, study preferences.
- **Subjects and topics** - full CRUD; deleting a subject also deletes its topics, timetable slots and sessions.
- **Scheduler** - see section 4.
- **Study timer** - the server stores `accumulatedSeconds` and `lastResumedAt`, so the timer survives page refreshes. Stopping saves the duration, adds the minutes to the topic, marks the linked timetable slot complete and can mark the topic completed.
- **Progress** - one endpoint (`/api/progress`) computes totals, subject-wise completion, daily/weekly hours, estimated vs actual time and history for the Dashboard and Progress pages.
- **Notifications** - reminders are generated when the notification list is loaded (exam in 7/3/1 days, today's tasks, revision today, overdue topics, unfinished sessions) and when the schedule changes. A unique `key` prevents duplicates. Optional browser notifications are shown by the layout while the app is open.
- **Calendar and timetable** - daily and weekly timetable with add/edit/remove/complete, and a month calendar with exam markers and colour-coded sessions.

## 4. Scheduling algorithm (`server/services/scheduler.js`)
1. **Priority score** per unfinished topic: `difficultyWeight x (10 / daysLeftToExam) + 1.5 x missedCount` (Easy 1, Medium 1.5, Hard 2). Score >= 4 is High, >= 1.5 Medium, otherwise Low.
2. **Study time**: `estimatedMinutes x multiplier` (Easy 1.0, Medium 1.2, Hard 1.5) minus time already studied, split into sessions of at most 60 minutes.
3. **Revision**: a 30 minute revision slot is reserved on each of the last N days before every exam.
4. **Placement**: topics are sorted by score (highest first) and placed on the earliest day that has room, respecting:
   - the daily study-hour limit,
   - the maximum number of different topics per day,
   - no overlap (each session starts after the previous one plus a 10 minute break),
   - finishing study before the revision window when there is enough time.
5. **Preservation**: regeneration only replaces future automatic `planned` slots. Completed, missed and manually edited/added slots stay.
6. If something cannot fit before an exam, the user is told to increase daily study hours.

### Automatic adjustment
`POST /api/schedule/auto-adjust` (called when the Dashboard and Timetable open): planned slots dated before today become `missed`, each missed study slot increases the topic's `missedCount` (raising its priority), the schedule is regenerated from today and a "Schedule adjusted" notification is created.

## 5. Team work distribution
| Member | Responsibility | Main files |
|--------|---------------|-----------|
| 1 - Frontend | Landing, auth UI, dashboard, subject/topic UI, timetable and calendar, responsive layout | `client/src/pages`, `components`, `layouts`, `assets/styles.css` |
| 2 - Backend | Express setup, auth, REST APIs, schemas, validation, notifications | `server/models`, `controllers`, `routes`, `middleware`, `notificationService.js` |
| 3 - Scheduling and integration | Scheduler, auto-rescheduling, timer, progress analytics, integration testing | `services/scheduler.js`, `sessionController.js`, `progressController.js`, `tests/`, `Timer.jsx`, `Progress.jsx` |

Use Git branches per module (`feature/frontend`, `feature/backend`, `feature/scheduler`) and merge through pull requests.

## 6. Testing
Automated: `npm test` in `server/` runs registration, duplicate email, wrong password, protected-route, subject/topic CRUD and validation, schedule generation, overlap and priority checks, timer start/pause/resume/stop, progress calculation, notifications, profile validation and deletion.

Manual checklist:
- [ ] Register, log out, log in; data is still there
- [ ] Open `/dashboard` while logged out: redirected to login
- [ ] Add/edit/delete subjects and topics (confirmation dialogs appear)
- [ ] Generate timetable: hard topics/near exams come first, revision days appear
- [ ] Start, pause, resume, stop the timer; refresh the page mid-session (timer continues)
- [ ] Complete a topic: dashboard and progress percentages change
- [ ] Skip a day (or change a slot's date to the past in MongoDB): reopen Dashboard, see the adjustment notice
- [ ] Resize the browser to phone width: sidebar becomes a menu
- [ ] Submit empty forms and invalid values: clear error messages
- [ ] Stop the backend: pages show "Cannot reach the server"
