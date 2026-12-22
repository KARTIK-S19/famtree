# AI Workflow Rules

These rules apply to **any model** working on this project, including smaller or free models. Follow them literally. When in doubt, do less and ask.

## Before You Start Any Task
1. Read all files in `context/` in the order listed in `Agent.md`.
2. Open `progress-tracker.md` and find the **Current Phase** and the next unchecked task.
3. Work on **one task at a time**, the next unchecked task in the current phase. Do not jump ahead.
4. Before coding, post a short plan: the task, the files you will create or change, and any new packages needed.

## Scoping Rules
- Build only what is in `project-overview.md` (MVP). Anything under "Out of Scope" is off limits unless I ask.
- Do not add features, pages, or abstractions that weren't requested.
- Do not refactor unrelated code while working on a task.
- Do not install new dependencies without asking. The approved stack is listed in `architecture-context.md` (plus `zod`, `sonner`, `lucide-react`, `clsx`/`tailwind-merge`, and shadcn/ui components added via its CLI).
- Do not change the tech stack, folder structure, database schema design, or invariants without my approval. If you think a change is needed, explain why and wait.

## Don't Guess, Look It Up
- Next.js, Clerk, Prisma, and React Flow change quickly. Check the official documentation for the **installed version** before writing integration code. Do not write APIs from memory.
- Never invent function names, props, or config options. If you can't confirm something exists, say so and check the docs or the installed package's types.
- If a requirement is ambiguous, ask one clear question instead of assuming.

## Delivery Approach
Build in this order (details and checkboxes are in `progress-tracker.md`):
1. Project setup and tooling
2. Authentication (Clerk)
3. Database and Prisma schema (Supabase)
4. Dashboard (chart CRUD)
5. Canvas with the root person
6. Add relatives (defaults, then custom)
7. Person sidebar (details, events, facts, story)
8. Persistence and autosave polish
9. UX polish, edge cases, accessibility
10. Deployment readiness

Each phase must work end to end before the next begins.

## Working Style
- Make **small, reviewable changes**. Prefer several small steps over one huge change.
- Match the existing code patterns and `code-standards.md`.
- Reuse existing components and helpers before creating new ones.
- Keep files focused. Split large components.
- Never leave placeholder code, `TODO`s that hide missing functionality, or commented-out blocks. If something is deferred, record it in `progress-tracker.md`.

## Verification (required before marking a task done)
Run, and fix any failures:
- `npx tsc --noEmit`
- `npm run lint`
- `npm run build` (at the end of each phase, at minimum)

Then manually verify in the running app (`npm run dev`) that the feature works, including at least one error or edge case (e.g. unauthorized access, empty input, duplicate relationship). Say what you verified. If you could not run something, say so plainly. Do not claim it works.

## Updating the Progress Tracker (continuous)
Update `context/progress-tracker.md` **while you work**:
- Before starting a task: mark it in progress and set **Current Focus**.
- After finishing: check it off and add a one-line note (what was done and key files).
- Log blockers, open questions, and decisions the moment they appear.
- Add newly discovered tasks to the right phase.
- Update "Last updated" each time.

If your work changes the architecture, scope, or standards, update the relevant context file **first**, then continue.

## Safety Rules
- Never run destructive database commands (`prisma migrate reset`, `prisma db push --force-reset`, dropping tables, deleting data) without my explicit approval.
- Never print, log, or commit secrets. Keep them in `.env.local`.
- Never use `--force` flags, bypass type checks, or disable lint rules just to get past an error. Fix the cause.
- Do not delete or overwrite files outside the task's scope.

## When You Get Stuck
- If the same error persists after **two** fix attempts, stop. Summarize what you tried, the exact error, and your best hypothesis, then ask me.
- If a task is larger than expected, split it into sub-tasks in the tracker and do them one by one.

## How to Report After Each Task
Keep it short:
- **Done:** what was built
- **Files:** created/changed
- **Verified:** what you ran/checked and the results
- **Next:** the next task from the tracker
- **Questions/Risks:** anything I should decide
