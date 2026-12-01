# TICKETS — ADHD Companion (madnessgate44-debug/ADHD-)

---

## TICKET AD-1 — Audit

Status: done — PR #1 merged to main (commit ad3011e), findings in docs/STATUS.md.

**Tool:** Gemini
**Goal:** Read every file and write accurate findings into docs/STATUS.md.
**Label:** chore

**Files to touch:** docs/STATUS.md

**Files not to touch:** All source, all config, all tests

**Behaviour:**

- Read all 7 tab screens: list each by filename and feature, confirm implemented vs stubbed
- Read persistence layer: confirm mechanism (localStorage? IndexedDB? other?)
- Read medication reminder implementation: confirm how it works, flag any privacy or permission issues
- Read Gemini integration: confirm key source (env var? hardcoded? — flag if hardcoded)
- List every piece of user data stored and where it goes
- Flag any screen where copy is ambiguous or missing
- Write findings as flat list under `## Audit Findings` in docs/STATUS.md

**Proving command:**

```
cat docs/STATUS.md
```


Paste full output in PR body.

**Out of scope:** Fixing anything.

**Acceptance criteria:**
- [ ] docs/STATUS.md exists and is non-empty
- [ ] All 7 tab screens are listed by name with feature summary
- [ ] Persistence mechanism is identified and confirmed
- [ ] Gemini key source is confirmed and flagged if hardcoded
- [ ] All localStorage keys are listed
- [ ] At least one copy ambiguity is flagged (or explicitly stated there are none)

**Done means:** PR open, STATUS.md pasted in PR body, ready for Claude audit.

---

## TICKET AD-2 — Task AI Step Breakdown (wire Gemini properly)

**Tool:** OpenHands
**Goal:** The "AI Break Down" button in Planner must surface the server's warning to the user when no Gemini key is set, render returned steps as persistent checkboxes on the task, and show a visible error on failure rather than silently swallowing it.
**Label:** bug

**What exists now:**
- Planner (src/App.tsx, around line 1844) has an "AI Break Down" button that POSTs a JSON body with the task title to `/api/breakdown`. The request body key is `taskTitle` (verified with a live curl against the running server).
- `api/index.ts` reads `process.env.GEMINI_API_KEY` server-side. `VITE_GEMINI_API_KEY` does not exist in this repo and must not be introduced.
- With no key, the server returns HTTP 200 with `{ steps: [...4 canned steps...], warning: "GEMINI_API_KEY environment variable is required" }`. The client currently ignores `warning` entirely.
- With an empty body, the server returns HTTP 400 `{ error: "Task title is required" }`. The client does not surface this to the user.
- Manual micro-steps already exist on Planner and must keep working unchanged.

**Files to touch:** src/App.tsx (Planner section, around line 1844), api/index.ts

**Files not to touch:** All other sections of src/App.tsx, main.tsx, index.css, server.ts


**Behaviour:**

1. On "AI Break Down" press with empty title: show the 400 error message inline, do not call the API.
2. On success with no key (`warning` present in response): display the canned steps but label them visibly as a fallback (e.g. "AI unavailable — showing default steps") and display the warning text to the user. See AD-5 for the canned-step labelling fix; this ticket handles only the warning surface path.
3. On success with a key (no `warning`): display steps as checkboxes, unchecked by default.
4. Checked state persists to localStorage keyed to the task (e.g. `task_steps_<taskId>`).
5. On network or server error: show a visible inline message ("Couldn't reach the server. Try again.") — no crash, no silent swallow.
6. Manual micro-steps must still work after this change.

**Proving command (no key required):**

```
# Unset key, start server, open Planner
# 1. Press "AI Break Down" with empty title field → paste error message shown in UI
# 2. Type a task, press "AI Break Down" → paste the warning label shown in UI
# 3. Check a step, reload page → confirm checkbox state is restored
```

Paste evidence for all three in PR body. Steps 1–3 are verifiable without a real Gemini key.

> Note: Verifying that Gemini returns 3–5 non-canned steps requires a real key in the environment. That path cannot be proved in a keyless CI run. Mark it as manually verified if a key is available; otherwise note it as untested.

**Out of scope:** Editing steps, deleting tasks, focus mode integration, medication, redesigning the micro-steps UI.

**Acceptance criteria:**
- [ ] Empty title press shows the 400 error message inline; no API call is made
- [ ] With no key, the warning string from the server is shown to the user in the UI
- [ ] With no key, canned steps are labelled as a fallback (not presented as AI output)
- [ ] With a key (if available), no warning label appears and steps render normally
- [ ] Checked step state persists in localStorage and survives a page reload
- [ ] Network/server error shows a visible inline message; no JS exception thrown

- [ ] Manual micro-steps continue to work

**Done means:** PR open, evidence for all three keyless proving steps pasted in PR body, ready for Claude audit.

---

## TICKET AD-3 — Medication Log: Privacy Accuracy and Copy Correction

**Tool:** OpenHands
**Goal:** Correct the inaccurate Settings privacy sentence, fix or disclose the two real data-leak paths, and leave the Routines disclaimer intact.
**Label:** bug

**What exists now:**
- The medication log (src/App.tsx, Routines tab, around line 2031) is a manual log. Data is stored in localStorage key `medications`. `reminderTime` is always saved as `null`; no reminder fires. No `Notification.requestPermission` call exists anywhere.
- The Routines tab shows a disclaimer: *"This is a simple log you fill in yourself. The app does not send phone reminders and is not medical advice."* This is accurate and must stay.
- **Leak path 1:** A medication name typed into a task title or capture note is sent to `/api/breakdown` or `/api/process-capture` as part of the task/capture text. This is indirect but real.
- **Leak path 2:** After "Simulate 2 Months of Active Coaching" runs (Settings, around line 2985), medication names are embedded in the generated events array and sent to `/api/generate-insights`.
- The Settings privacy paragraph currently says: *"Medication names and logs are never sent."* This is inaccurate in both cases above.

**Files to touch:** src/App.tsx only — specifically: the Settings privacy paragraph (around line 2985), the Insights "Simulate 2 Months" data generator, and the Settings section. Do not touch the Routines disclaimer.

**Files not to touch:** api/index.ts, server.ts, main.tsx, index.css. Do not touch the Routines disclaimer text.

**Behaviour:**

For the Settings privacy sentence — choose one of:
- **Option A (preferred):** Rewrite the sentence to accurately describe what can happen: medication names embedded in task titles or capture notes are sent when those features are used; the simulate path sends medication names inside generated events.
- **Option B:** Strip medication names from the events array generated by "Simulate 2 Months" before the array is sent to `/api/generate-insights`, then update the sentence to reflect that the simulate path is now clean — while still noting leak path 1 (indirect, via user-typed titles).

Pick one option and implement it. Do not do both. State in the PR which option was chosen and why.

The Routines disclaimer must remain exactly as written.


Zero new network calls may be introduced.

**Proving command:**

```
# 1. Settings → read the privacy paragraph → paste full text in PR body
# 2. If Option B: run Simulate 2 Months → open DevTools Network tab → trigger generate-insights
#    → confirm medication names do not appear in the request payload → paste evidence
# 3. Confirm Routines disclaimer text is unchanged → paste it in PR body
```

**Out of scope:** Building a real reminder, adding new privacy UI, changing any screen other than Settings privacy paragraph and (if Option B) the simulate generator.

**Acceptance criteria:**
- [ ] Settings privacy paragraph no longer says "Medication names and logs are never sent" if that remains inaccurate
- [ ] Settings privacy paragraph accurately describes what does and does not leave the device
- [ ] If Option B: medication names are absent from the events payload sent to `/api/generate-insights` after Simulate 2 Months (verifiable via DevTools Network tab)
- [ ] Routines disclaimer text is byte-for-byte unchanged
- [ ] Zero new fetch calls or network requests introduced
- [ ] No other UI copy is changed

**Done means:** PR open, privacy paragraph text and option choice pasted in PR body, Routines disclaimer confirmed unchanged, ready for Claude audit.

---

## TICKET AD-4 — Medication Reminder: Build It For Real

**Tool:** OpenHands
**Goal:** Implement an in-app medication reminder that actually fires while the app is open, with correct permission handling, accurate copy, and no medication data leaving the device.
**Label:** feature


**What exists now:**
- `reminderTime` is saved as `null` on every new medication (src/App.tsx, Routines tab, around line 2031). No field exists on the form to set it.
- `Notification.requestPermission` does not appear anywhere in the codebase.
- No timer reads `reminderTime`. No service worker exists (no `public/` folder, no service-worker file).
- The Routines disclaimer currently says: *"This is a simple log you fill in yourself. The app does not send phone reminders and is not medical advice."* This must be updated once reminders exist — but only in the section of Routines that covers the medication log.

**Files to touch:** src/App.tsx (Routines medication form and log section, around line 2031; Settings section, around line 2985)

**Files not to touch:** api/index.ts, server.ts, main.tsx, index.css. Do not introduce a service worker. Do not touch the Planner, Focus, Insights, or Home sections.

**Behaviour:**

1. **Reminder time field:** Add a time input to the medication add form. Save `reminderTime` as a time string (e.g. `"08:00"`) to localStorage key `medications` on the existing medication object. Null remains valid for medications added without a time.

2. **Permission request:** Add an explicit button in the Settings section labelled clearly (e.g. "Enable Medication Reminders"). Clicking it calls `Notification.requestPermission()`. Never call it on page load, on medication save, or anywhere other than this button press.

3. **In-app scheduler:** On app load, start a `setInterval` (once per minute is sufficient) that checks the current time against `reminderTime` for each medication. If the current time matches and permission is `"granted"`, fire a `new Notification(...)` with the medication name. No medication name or dosage may be sent to any network endpoint as part of this — the notification is local only.

4. **Denied permission:** If `Notification.permission === "denied"` after the button press, show a plain inline message once (e.g. "Notification permission was denied. Reminders won't work. You can change this in your browser settings."). Do not re-ask. Do not show this message on page load.

5. **Copy update:** Replace the Routines medication log disclaimer with accurate text reflecting that in-app reminders now exist but only fire while the app is open in the browser, and that background delivery is not supported (no service worker).

6. **Settings toggle:** Add a toggle in Settings to enable or disable the reminder scheduler without revoking permission. Store state in localStorage.

> Note: Background delivery (reminders when the browser tab is closed) is out of scope. No service worker should be introduced. The scheduler only runs while the app is open. The PR must state this limitation explicitly.

**Proving command (no key required):**

```
# 1. Add a medication with reminderTime set → reload → confirm reminderTime persists in localStorage
#    (DevTools → Application → localStorage → medications key)
# 2. Click "Enable Medication Reminders" button → confirm permission prompt appears (or denied message if already denied)

# 3. Set reminderTime to 1 minute from now → wait → confirm notification fires in-browser
#    (can only be verified manually; paste description of result in PR body)
# 4. If permission denied: confirm the message appears once and does not reappear on reload
# 5. Paste updated Routines disclaimer text in PR body
```

> Step 3 requires a live browser with notification permission granted. If unavailable in the OpenHands environment, describe the scheduler logic implemented and note it as manually untested.

**Out of scope:** Service worker, background delivery, push notifications, any external notification service, medication dosage reminders beyond name + time, editing existing reminder times after save (can be a follow-up).

**Acceptance criteria:**
- [ ] `reminderTime` persists to localStorage key `medications` when a time is entered
- [ ] `Notification.requestPermission()` is called only on explicit button press — never on page load or medication save
- [ ] With permission granted and time matching, a browser Notification fires while the app is open
- [ ] With permission denied, the inline message appears once; no re-ask loop on reload
- [ ] No medication name, dosage, or reminder time is sent to any network endpoint
- [ ] Settings toggle enables/disables the scheduler; state persists to localStorage
- [ ] Routines disclaimer is updated to accurately describe in-app-only reminder scope
- [ ] No service worker is introduced

**Done means:** PR open, localStorage evidence and disclaimer text pasted in PR body, limitation of in-app-only delivery stated explicitly in PR description, ready for Claude audit.

---

## TICKET AD-5 — Bug: Canned Steps Presented as AI Output

**Tool:** OpenHands
**Goal:** When no Gemini key is set, canned fallback responses must be clearly labelled as fallbacks — not presented as AI-generated output — and the server's warning must be surfaced to the user.
**Label:** bug

**Reproduction steps (no key required):**


1. Unset `GEMINI_API_KEY` in the server environment.
2. Start the server (`npm start`).
3. Open Planner in the browser.
4. Type a task title, press "AI Break Down".
5. **Observed:** Four canned steps appear with no indication that AI is unavailable and no warning shown. The user has no way to know Gemini was not called.
6. **Also affected:** POST `/api/process-capture` returns the raw text as a task title with no warning. POST `/api/generate-insights` returns a canned insight with no warning.

**What exists now:**
- `api/index.ts` reads `process.env.GEMINI_API_KEY`. Verified: with no key, `POST /api/breakdown` returns HTTP 200 with 4 canned steps plus `"warning": "GEMINI_API_KEY environment variable is required"`. `POST /api/process-capture` and `POST /api/generate-insights` also return canned data with no key; whether they include the same `warning` field was not confirmed by the audit, so check `api/index.ts` before implementing steps 2 and 3 below.
- `src/App.tsx`: all three fetch calls (`/api/breakdown`, around line 1844; `/api/process-capture`; `/api/generate-insights`, around line 2362) ignore the `warning` field entirely.
- The client has no code path that displays the warning to the user.

**Files to touch:** src/App.tsx (all three fetch call sites), api/index.ts (if the response shape needs adjustment — only if necessary)

**Files not to touch:** server.ts, main.tsx, index.css. Do not change canned data content. Do not remove the fallback — it must remain for keyless environments.

**Behaviour:**

1. **`/api/breakdown` (Planner "AI Break Down"):** If the response contains `warning`, display the canned steps with a visible label (e.g. "AI unavailable — showing default steps") and show the warning text inline. Do not hide the steps; do not crash.

2. **`/api/process-capture` (Capture screen):** If the response contains `warning`, show a visible inline notice (e.g. "AI processing unavailable — text saved as-is") alongside the result.

3. **`/api/generate-insights` (Insights → Self-Insights & AI):** If the response contains `warning`, show a visible inline notice (e.g. "AI insights unavailable — showing sample content") alongside the canned insight.

4. **With a real key (no `warning`):** No label, no notice. The UI behaves exactly as today.

5. **No `alert()` calls** may be introduced for these messages. All messages must be inline UI.

6. **No crash** on any path.

**Proving command (no key required):**


```
# Unset GEMINI_API_KEY, npm start
# 1. Planner → type task → "AI Break Down" → paste screenshot description showing warning label on steps
# 2. Capture → submit text → paste screenshot description showing inline notice
# 3. Insights → Self-Insights & AI → trigger insight → paste screenshot description showing inline notice
```

All three steps are verifiable without a real key.

> Note: Verifying the clean (keyed) path requires a real `GEMINI_API_KEY`. If unavailable, state in the PR that the keyed path was not tested.

**Out of scope:** Changing the canned data content, removing the fallback, adding retry logic, changing the server's response shape beyond what is strictly required, any UI redesign.

**Acceptance criteria:**
- [ ] With no key: "AI Break Down" result shows a visible fallback label on the canned steps
- [ ] With no key: the warning string from the server is displayed inline in the Planner
- [ ] With no key: Capture screen shows a visible inline notice when processing falls back
- [ ] With no key: Insights screen shows a visible inline notice when insights fall back
- [ ] With a key: no warning label or notice appears on any of the three screens
- [ ] No `alert()` introduced for warning messages
- [ ] No JS exception thrown on any path
- [ ] Canned fallback data is not removed — keyless environments remain functional

**Done means:** PR open, screenshot descriptions for all three keyless flows pasted in PR body, ready for Claude audit.
