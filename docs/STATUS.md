ADHD Companion — Status
What Exists (from facts; unverified = not confirmed by direct repo read)
Repo: madnessgate44-debug/ADHD- (unverified exact name)
Stack: React + TypeScript + Vite + Gemini
Screens: 6 (names unverified)
Features described: assessment flow, tasks with AI step breakdown, idea capture, focus mode, persistence, medication reminders
Usage log: device only (no backend)
Persistence: unverified mechanism (localStorage assumed)
Gaps (stated)
Tests: none confirmed
Copy clarity: flagged, unverified which screens
Data privacy review: not done
Medication reminder review: not done
Gemini key: assumed env var, unverified
Goal

Sellable ADHD productivity companion — usable without an account.

Single Tool

Gemini (for UI and copy review tickets) + unverified for code tickets

How to Run (unverified)

npm install
npm run dev
How to Test
No test suite confirmed. Requires audit.

## Audit Findings

Read on 2026-12-01 by OpenHands for ticket AD-1 (audit only; no source, config or test file was changed). Tag "Verified" = I read the code or ran the command myself. Tag "UNVERIFIED" = could not be checked in this environment.

- Verified: there are no separate screen component files. `src/` holds only `App.tsx` (3,788 lines), `main.tsx` and `index.css`. Every screen is JSX inside `src/App.tsx`, switched on one `activeTab` state.
- Verified: the app has 7 tab screens, not 6, plus 4 full-screen overlays. The screens are Home, Planner, Routines, Focus, Capture, Insights, Settings; the overlays are Onboarding quiz, Morning Reset, Evening Reset and Rescue Day.
- Verified: Home (`activeTab === 'home'`, around line 1588) is implemented: three profile variants (initiation_overwhelm, time_blindness, routine_instability), today's micro-plan capped at 5 tasks, one "Now" target, stale-task alert, big-goal card.
- Verified: Planner (`'planner'`, ~1844) is implemented: add task with optional due date, backlog list, manual micro-steps, "AI Break Down" button, stale-task triage with archive.
- Verified: Routines (`'routines'`, ~2031) is implemented: add/delete routine, mark complete for today, medication log with add/remove and "Mark Taken". There is no "skip" button in this tab; skip exists only in the Home routine_instability card.
- Verified: Focus (`'focus'`, ~2164) is implemented: countdown for 2/5/10/15/25/30 minutes, pause, resume, stop, and "Distraction Thought Parking" that saves text to the Capture inbox. Timer state lives only in React memory, so a page reload loses a running block.
- Verified: Capture (`'capture'`, ~2251) is implemented: free-text brain dump, inbox list, "AI to Task" / "to Routine" / Discard. The "Simulate Coach Voice Note" button is stubbed: it records nothing and types a fixed sentence ("Call Dr. Lansari about meds routine on monday") after a 2-second timer.
- Verified: Insights (`'insights'`, ~2362) is implemented with three sub-tabs: "Self-Insights & AI" (one Gemini call), "Daily Log" (local-only record plus template feedback) and "Day-by-Day Journey" (history browser).
- Verified: the "Weekly Task Completion Rate" bar chart in Insights is fake. It is six hard-coded `<div>` bars (Mon, Tue, Wed, Thu, Today) with fixed heights and is not computed from any data.
- Verified: Settings (`'settings'`, ~2985) is implemented: profile display, default focus duration, notification style, "Simulate 2 Months of Active Coaching" data generator, export JSON, import JSON, factory reset.
- Verified: the Onboarding overlay (~3162) is implemented as a 5-question quiz; Questions 2 and 4 are required, Questions 1, 3 and 5 are optional multi-select. It scores answers into one of the three profile types.
- Verified: the "Coaching Notification Style" setting (gentle / firm) is written to localStorage but never read anywhere else, so it currently changes nothing.
- Verified: `Routine.reminder` (enabled + time, defaulted to 08:00 / 08:30 / 21:30) is defined in the types and defaults but never read by any UI or scheduler. It is a dead field.
- Verified: persistence is `localStorage` only. No IndexedDB, no sessionStorage, no backend database (0 hits for `indexedDB` and `sessionStorage` in `src/App.tsx`).
- Verified: the localStorage keys are `profile`, `tasks`, `inbox`, `routines`, `medications`, `events`, `dayState`, `dailyReports`, `dopamineLevel` and `rescueUndo`.
- Verified: the medication reminder is not implemented at all. There is no Web Notification API call anywhere (`Notification.requestPermission` does not appear), no service worker (no `public/` folder and no service-worker file), and no timer that reads `reminderTime`. New medications are saved with `reminderTime: null`.
- Verified: the Routines tab states this plainly: "This is a simple log you fill in yourself. The app does not send phone reminders and is not medical advice." That matches the code.
- Verified: because no reminder exists, no notification permission is ever requested, so there is no page-load permission prompt and no denied-permission loop to fix. Ticket AD-3's premise does not match the current code.
- Verified: medication data (name, dosage, per-day taken/skipped log) stays in localStorage key `medications` and in the user-initiated export file. No `fetch` call sends the `medications` array.
- Verified: the Gemini key is read server-side only, at `api/index.ts` line 14, from `process.env.GEMINI_API_KEY`. It is not hardcoded and does not appear in client code (no `VITE_` or `import.meta.env` usage anywhere).
- Verified: `.env.example` contains only the placeholder string `MY_GEMINI_API_KEY`, not a real key, and `.gitignore` ignores `.env*` (keeping `.env.example`). I did not print or copy any key value; the only key location is the `GEMINI_API_KEY` environment variable read by `api/index.ts`.
- Verified: all three endpoints use `model: 'gemini-2.5-flash'` (`api/index.ts` lines 41, 91, 134), not `gemini-1.5-flash` as written in ticket AD-2.
- Verified: with no key set, the API does not fail; it returns canned data. `POST /api/breakdown` returned 4 generic steps plus `"warning": "GEMINI_API_KEY environment variable is required"`; `POST /api/process-capture` returned the raw text as a task title; `POST /api/generate-insights` returned a canned insight.
- Verified: the client ignores that `warning`, so a user with no key sees canned steps presented as AI output and gets no error message.
- Verified: there is no auth, no rate limit and no size limit on `/api/*`, so anyone who has the deployed URL can spend the owner's Gemini quota.
- Verified: only three `fetch` calls exist, all to this app's own server: `/api/breakdown` (task title), `/api/process-capture` (raw capture text), `/api/generate-insights` (events + profile).
- Verified: user data that leaves the device is limited to those three calls: the task title, the captured note, and the recent `events` array plus the `profile` object. The events JSON is cut to its first 3000 characters before sending.
- Verified: the `events` sent to `/api/generate-insights` include task and routine titles in `metadata`, plus medication names in `metadata.title` for the rows created by "Simulate 2 Months".
- Verified: the Settings privacy paragraph says "Medication names and logs are never sent." That is inaccurate in two cases: a medication name typed into a task title or capture note is sent by `/api/breakdown` or `/api/process-capture`, and after "Simulate 2 Months" medication names ride along inside the events array sent to `/api/generate-insights`.
- Verified: data that stays local: the daily report ("Save Today's Log"), the "Copy WhatsApp Report" clipboard action, and the export file. The code matches the on-screen claims that nothing is sent.
- Verified: the "SECURE UPLINK CHNL_705" progress bar on the Daily Log screen is decoration. It is a `setInterval` that only increments a percentage while the record is saved locally, which contradicts the honest label next to it.
- Verified: "Import Data JSON" accepts any JSON file with no schema, type or size validation, and can overwrite tasks, routines, medications and reports.
- Verified: the Home button labelled "Start 10-Min Micro Focus" actually starts `profile.preferences.focusDuration`, which can be 5, 10, 15 or 25 minutes, so the label can be wrong.
- Verified: the time_blindness Home card shows a fixed "20 min" and the text "Wrap Up Focus blocks". It is static text, not a live countdown.
- Verified: `getTodayStr()` uses `new Date().toISOString().split('T')[0]`, which is UTC. Day boundaries and "today" rollover therefore happen at UTC midnight, not at the user's local midnight.
- Verified: the daily plan cap is 5 tasks, enforced in `selectTaskForToday` with an `alert`, and the 5-task warning is shown in Planner.
- Verified: copy defects — "Coach Hisham lansari Insight Portal" (lowercase surname, ~2408), "brain paralyis" (Morning Reset, ~3502), a duplicated CSS class `text-white text-white` (~2460), and a corrupted character in the `vite.config.ts` comment ("Do not modifyâ").
- Verified: ambiguous copy — "Free-Forward Moves (Task Transitions)" and "Move Destination" are jargon with no explanation; "Medication Shield" is a manual log but reads like an active alert; "Initiation Shield Mode" and "Support Shield" are branded terms explained only in small subtext.
- Verified: empty states are present and clear for Planner, Capture inbox and Journey, each with a next action.
- Verified: missing docs — there is no README, no LICENSE, and no CI workflow (no `.github` directory).
- Verified: there are three different product names in the repo: "react-example" in `package.json`, "The Wired Leader" in `index.html` and `metadata.json`, and "ADHD Companion" in this STATUS file.
- Verified: `npm start` (`node server.ts`) works on Node 24 and serves the app (HTTP 200 on port 3112), so the TypeScript entry point runs without a build step.
- Verified: `npx tsc --noEmit` exits 0 and `npm run build` succeeds (dist JS 354.75 kB, CSS 41.15 kB).
- Verified: `vite` is listed twice in `package.json`, once in dependencies and once in devDependencies, and no lockfile is committed.
- Verified: `Undo` and `Share2` are imported from lucide-react in `src/App.tsx` but never used.
- Verified: the only accessibility label in the whole app is one `aria-label` on the medication delete button; core feedback relies on `alert()` and `confirm()`.
- UNVERIFIED: the behaviour with a real `GEMINI_API_KEY` set, i.e. that Gemini returns 3-5 usable steps for a real task. No key was available and I did not spend anyone's quota.
- UNVERIFIED: the E2E suite. `tests/e2e/run.py` exists and covers day rollover, rescue undo, medication form and timer pause, but it needs `/usr/bin/google-chrome`, the Python `websocket-client` package and a built `dist/`. Chrome is absent and `websocket-client` is not installed here, so I could not run it.
- UNVERIFIED: the exact repository name. The clone directory is `ADHD-` and the task names `madnessgate44-debug/ADHD-`, but I did not read the remote URL (it may embed a token).
- UNVERIFIED: whether a free Gemini tier covers `gemini-2.5-flash` for this account; that depends on the key owner's quota.
- Verified: this section corrects four earlier lines above. Screens are 7, not 6; persistence is localStorage, not unverified; the Gemini key is an env var read server-side, not unverified; and there is one Python E2E script, not "no test suite". Medication reminders are listed above as a feature but are not implemented.

Commands behind the Verified tags (run in this repo on 2026-12-01, Node 24.22.2, npm 12.2.2; no secret was printed):

- `npx tsc --noEmit` → exit code 0, no output.
- `npm run build` → `vite v6.4.6 building for production... ✓ 1673 modules transformed. dist/index.html 0.78 kB, dist/assets/index-BGow_mtJ.css 41.15 kB, dist/assets/index-BeRoSSy9.js 354.75 kB, ✓ built in 1.90s`.
- `NODE_ENV=production PORT=3111 GEMINI_API_KEY= npx tsx server.ts` → `Server is running on port 3111`; `curl -s -o /dev/null -w "%{http_code}" http://localhost:3111/` → `200`.
- `curl -s -X POST http://localhost:3111/api/breakdown -H 'Content-Type: application/json' -d '{"taskTitle":"do laundry"}'` → `{"steps":["Find and gather what you need","Start the first small part for just 2 minutes","Do the next part","Finish and celebrate!"],"warning":"GEMINI_API_KEY environment variable is required"}`.
- `curl -s -X POST http://localhost:3111/api/process-capture -H 'Content-Type: application/json' -d '{"text":"call dr smith about meds monday"}'` → `{"type":"task","title":"call dr smith about meds monday","description":"","subtasks":[]}`.
- `curl -s -X POST http://localhost:3111/api/generate-insights -H 'Content-Type: application/json' -d '{"events":[],"profile":null}'` → `{"insight":"You are doing great! Keep using the planner and focus timers to build personalized insights about your productivity patterns."}`.
- `curl -s -X POST http://localhost:3111/api/breakdown -d '{}'` → `{"error":"Task title is required"}` (HTTP 400).
- `grep -c` in `src/App.tsx`: `Notification` → 2 (both are labels, one comment and one "Coaching Notification Style" string, not the Web Notification API), `indexedDB` → 0, `sessionStorage` → 0, `fetch(` → 3, `aria-label` → 1.
- `git ls-files | grep -c lock` → 0 tracked lockfiles; `ls` shows no README, no LICENSE and no `.github` directory.
- `NODE_ENV=production PORT=3112 node server.ts` → `Server is running on port 3112`, HTTP `200`, so `npm start` works.
- `python3 -c "import websocket"` → `ModuleNotFoundError: No module named 'websocket'`; `ls /usr/bin/google-chrome` → `No such file or directory`. These two are why the E2E suite is marked UNVERIFIED.
