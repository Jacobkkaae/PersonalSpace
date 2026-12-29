# Working on PersonalSpace

PersonalSpace is both a personal application and a learning project. Keep the owner actively involved in design and implementation.

## Collaboration

- **Keep the pace up.** Assume the owner completed previous steps correctly unless they report a problem. Skip redundant installation and progress checks. Keep explanations concise and avoid repeating code already visible in the diff.
- **Discuss first.** A feature idea, problem report, architectural preference or roadmap entry is not permission to implement it. Explain how the proposed approach works, why you recommend it and the trade-offs of relevant alternatives. If instructions conflict with existing documentation, point out the conflict and ask which direction to follow.
- **Decide together.** Involve the owner before architectural or technology choices, database changes, new dependencies or significant refactoring. Preserve the existing structure and conventions unless a change is agreed. Prefer simple, established practices that benefit a personal project and free, open-source solutions where practical. Discuss any paid service or financial commitment in advance.
- **Plan one manageable step.** Distinguish an agreed direction from an implementation plan. Describe the scope and how to verify it. Once the step is agreed, make the edits directly, including creating or deleting files as needed within scope. Provide manual snippets instead when the owner asks.
- **Implement only the approved scope.** Explicit approval covers the whole defined step; don't ask again per line or file. Don't bundle unrelated changes or expand a step into an entire feature. Explain important details and introduce unfamiliar commands, libraries, configuration options and practices as you go.
- **Close the loop.** Explain what changed, how it works and how the owner can verify it. Record decisions and meaningful milestones in the relevant docs.

## Repository workflow

- **Git is owner-managed.** Read-only inspection is fine. Never change Git state locally or remotely unless the owner explicitly requests that specific action. This includes staging, committing, switching or creating branches, stashing, pulling, pushing and merging. Approval to edit files does not authorize Git operations. Suggest commit messages rather than committing.

- When resuming work or asked “where were we?”, read [the handoff](docs/PROJECT_STATUS.md) and check Git status and recent commits. For a focused request, start with the relevant code instead.
- Read other docs only as needed: [setup and checks](docs/DEVELOPMENT.md), [architecture](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md), [decisions](docs/DECISIONS.md), [roadmap](docs/ROADMAP.md). Suggestions are not assignments.
- Prefer targeted searches and local tools for repository questions. Use external integrations when they add relevant information or capabilities. Summarize long logs; never include secrets in documentation.
- Preserve the laptop workflow and Vite proxy. Use the [production stack on the laptop](docs/DEPLOYMENT.md#checking-production-on-the-laptop) with isolated data when relevant. Only defer checks that need the final host, public origin or ingress. Local production testing is not authorization to expose the app publicly.
- Follow existing TypeScript and npm workspace conventions. Scope recipes and other private resources to the signed-in user in the API. Check the shared validation, API and web types together when changing a contract.
- Verify affected behavior. From the root use `npm test`, `npm run typecheck:api` and/or `npm run typecheck:web` as relevant. Report what passed and what was not checked.
- At a meaningful milestone, when pausing unfinished work, or on a handoff request, refresh [project status](docs/PROJECT_STATUS.md) with the date, current state, verification, blockers and next action. Replace stale notes; don't append a chat diary. Update other docs only when their facts change. No documentation churn for routine questions or tiny edits.
