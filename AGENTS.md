# Working on PersonalSpace

- When resuming work or asked “where were we?”, read [the handoff](docs/PROJECT_STATUS.md) and check Git status and recent commits. For a focused request, start with the relevant code instead.
- Read other docs only as needed: [setup and checks](docs/DEVELOPMENT.md), [architecture](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md), [decisions](docs/DECISIONS.md), [roadmap](docs/ROADMAP.md). Suggestions are not assignments.
- Prefer targeted searches and local tools for repository questions. Use external integrations when they add relevant information or capabilities. Summarize long logs; never include secrets in documentation.
- Follow existing TypeScript and npm workspace conventions. Keep recipe access scoped to the signed-in user. Check the shared validation, API and web types together when changing a contract.
- Verify affected behavior. From the root use `npm test`, `npm run typecheck:api` and/or `npm run typecheck:web` as relevant. Report what passed and what was not checked.
- At a meaningful milestone, when pausing unfinished work, or on a handoff request, refresh [project status](docs/PROJECT_STATUS.md) with the date, current state, verification, blockers and next action. Replace stale notes; don't append a chat diary. Update other docs only when their facts change. No documentation churn for routine questions or tiny edits.
