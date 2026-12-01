TICKET AD-1 — Audit

Tool: Gemini
Goal: Read every file and write accurate findings into docs/STATUS.md.

Files to touch: docs/STATUS.md

Files not to touch: All source, all config, all tests

Behaviour:

Read all 6 screen components: list each by filename and feature, confirm implemented vs stubbed
Read persistence layer: confirm mechanism (localStorage? IndexedDB? other?)
Read medication reminder implementation: confirm how it works, flag any privacy or permission issues
Read Gemini integration: confirm key source (env var? hardcoded? — flag if hardcoded)
List every piece of user data stored and where it goes
Flag any screen where copy is ambiguous or missing
Write findings as flat list under ## Audit Findings in docs/STATUS.md

Proving command:


cat docs/STATUS.md

Paste full output in PR body.

Out of scope: Fixing anything.

Done means: PR open, STATUS.md pasted in PR body, ready for Claude audit.

TICKET AD-2 — Task AI Step Breakdown (wire Gemini properly)

Tool: Gemini
Goal: User types a task → Gemini returns 3–5 concrete micro-steps → displayed as a checklist.

Files to touch: The task screen component only

Files not to touch: All other screens, assessment flow, idea capture, focus mode, medication reminder

Behaviour:

Input: single text field, submit button
On submit: call Gemini (gemini-1.5-flash, free tier), prompt: “Break this task into 3 to 5 concrete steps for someone with ADHD. Be specific. No fluff.”
Display steps as checkboxes, unchecked by default
Save checked state to localStorage key task_steps_<timestamp>
If Gemini fails: show “Couldn’t generate steps. Try again.” — no crash
API key from env VITE_GEMINI_API_KEY — never hardcoded

Proving command:
Type “do laundry” → submit → paste the returned step list in PR body. Must show 3–5 steps.

Out of scope: Editing steps, deleting tasks, focus mode integration, medication.

Done means: PR open, step list output pasted in PR body, ready for Claude audit.

TICKET AD-3 — Medication Reminder Privacy Pass

Tool: Gemini
Goal: Confirm medication reminder data never leaves the device and notification permission is requested correctly.

Files to touch: Medication reminder component only — fix only what the audit flags

Files not to touch: All other screens, Gemini integration, task screen

Behaviour:

All reminder data must stay in localStorage only — no network calls
Notification permission: must use Notification.requestPermission() on user gesture only (button click), never on page load
If permission denied: show a plain message explaining why reminders won’t work — no loop, no re-ask
No medication names, dosages, or times sent to any external service including Gemini

Proving command:
Open browser DevTools → Network tab → set a reminder → confirm zero network requests fired.
Paste screenshot description confirming empty network tab in PR body.

Out of scope: New reminder features, UI redesign, copy changes beyond the permission message.

Done means: PR open, network tab evidence pasted in PR body, ready for Claude audit.
