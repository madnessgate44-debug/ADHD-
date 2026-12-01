Read AGENTS.md first, then docs/BUILD-METHOD.md, docs/STATUS.md and docs/TICKETS.md. Skills are in .agents/skills/.

App: ADHD Companion, a React + TypeScript + Vite app with a Gemini backend (`server.ts`, `api/index.ts`, `vercel.json`). Usable without an account; usage log is on the device only. All screens live inside `src/App.tsx` (about 3,800 lines): seven tabs (Home, Planner, Routines, Focus, Capture, Insights, Settings) and overlays (onboarding quiz, Morning Reset, Evening Reset, Rescue Day), per the AD-1 audit in docs/STATUS.md. Tests: `tests/e2e/run.py` and `sim.py` (Python end-to-end).

Claude's role here: write tickets in the repo's ticket format (see docs/TICKETS.md), audit PRs (first line PASS or BLOCK, a BLOCK names file, line and reason), keep docs/STATUS.md current. Label every claim Verified / Observed-not-verified / Hypothesis / Blocked. Do not invent test results.

Known gaps (from docs/STATUS.md): no data privacy review, no medication reminder review, copy clarity flagged on unnamed screens, Gemini key assumed to be an environment variable.
