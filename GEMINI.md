Read AGENTS.md first, then docs/BUILD-METHOD.md, docs/STATUS.md and docs/TICKETS.md. Skills are in .agents/skills/.

App: ADHD Companion, React + TypeScript + Vite, Gemini backend (`server.ts`, `api/index.ts`). All screens are inside `src/App.tsx`: seven tabs (Home, Planner, Routines, Focus, Capture, Insights, Settings) plus overlays (onboarding quiz, Morning Reset, Evening Reset, Rescue Day), per the AD-1 audit in docs/STATUS.md.

Gemini's role here: UI and copy tickets only (STATUS.md names Gemini for UI and copy review). Keep copy short and clear. Do not touch `server.ts`, `api/` or config files. One ticket per session, branch ticket/<ID>, open a PR with real test output.

Known gaps (from docs/STATUS.md): copy clarity flagged on unnamed screens; data privacy and medication reminder reviews not done. Medication wording must not give medical advice.
