# Code Standards

## Language and Tooling
- **TypeScript in strict mode.** No `any` (use `unknown` and narrow). No `@ts-ignore` without a comment explaining why.
- ESLint (Next.js config) and Prettier. Code must pass `npm run lint` and `npx tsc --noEmit` before a task is considered done.
- Use the `@/` import alias for `src/`.
- Prefer named exports. Use default exports only where Next.js requires them (pages, layouts).

## Naming
| Thing | Convention | Example |
|---|---|---|
| Files and folders | kebab-case | `person-sidebar.tsx`, `chart-actions.ts` |
| React components | PascalCase | `PersonSidebar` |
| Functions and variables | camelCase | `getNewNodePosition` |
| Types and interfaces | PascalCase | `ActionResult<T>` |
| Constants | UPPER_SNAKE_CASE | `GENERATION_GAP` |
| Prisma models | PascalCase singular | `Person` |
| Booleans | `is/has/can` prefix | `isLiving`, `isRoot` |

## Next.js Rules
- Default to **Server Components**. Add `"use client"` only for components that need state, effects, event handlers, or browser APIs (e.g. the canvas, sidebar forms).
- Fetch data in Server Components, not in `useEffect`.
- Mutations go through **Server Actions** in `src/actions/` (files start with `"use server"`).
- Use `notFound()` for missing or unauthorized charts. Use `loading.tsx` and `error.tsx` where helpful.
- Don't use `localStorage` for app data. The database is the source of truth.

## Server Action Pattern
Every Server Action follows the same steps, in this order:

1. `const userId = await requireUserId()` (throws or redirects if not signed in). Actions that create a chart also call `await ensureUser()` first
2. Validate input with a Zod schema (`safeParse`)
3. Verify ownership of the chart/person (query includes `chart: { userId }`)
4. Enforce business rules (see `project-overview.md` and `architecture-context.md`)
5. Perform the Prisma write
6. `revalidatePath(...)` if server-rendered data changed
7. Return an `ActionResult`

```ts
export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };
```

Return friendly error strings. Log the real error on the server with `console.error`. Never expose stack traces or Prisma errors to the client.

## Database (Prisma)
- Import the client only from `@/lib/prisma` (singleton).
- No raw SQL unless unavoidable (and then use parameterized queries).
- Use `select`/`include` deliberately; don't fetch more than needed.
- Use `prisma.$transaction` when one operation writes multiple rows (e.g. create chart + root person, add person + relationship).
- Schema changes go through migrations (`prisma migrate dev`). Never edit the database manually. Never use destructive commands (`migrate reset`, `db push --force-reset`) without explicit approval.

## React Flow Rules
- Define `nodeTypes` and `edgeTypes` **outside** components (or wrap in `useMemo`).
- Wrap custom nodes/edges in `memo`.
- Save node positions in `onNodeDragStop`, never on every `onNodesChange` drag frame.
- Keep React Flow's `nodes`/`edges` state in the canvas component (`useNodesState` / `useEdgesState`). Do not add a global state library unless there is a clear need and it has been approved.
- Convert DB rows to flow nodes/edges with dedicated mapper functions in one place (`lib/` or `types/`), not scattered in components.

## Forms and Validation
- Zod schemas live in `lib/validations.ts` and are shared by client and server.
- Trim strings. Names: 1–100 chars. Labels: 1–50 chars. Facts: 1–300 chars. Event titles: 1–100 chars. Biography: up to 5000 chars.
- Birth date cannot be in the future. Death date cannot be before birth date. Only allow a death date when `isLiving` is false.

## Components
- One main component per file. Keep components small (aim for under ~150 lines); split when they grow.
- Props are typed with an explicit interface/type.
- No data fetching or database logic inside presentational components.
- Use `cn()` for conditional class names. Use Tailwind utilities; avoid custom CSS unless necessary.
- Handle loading, empty, and error states for every data-driven view.

## Error Handling and UX
- Wrap client-side action calls in try/catch (or check `ActionResult`) and show a toast on failure.
- Optimistic updates must roll back on failure.
- Confirm destructive actions.

## Security
- Never trust client-provided ids or user ids. Always derive the user from Clerk on the server.
- Protect routes with Clerk middleware/proxy and re-check auth inside every action.
- No secrets in client code. Only `NEXT_PUBLIC_` variables may reach the browser.
- Sanitize nothing manually for rendering text: render user text as plain text through React (never `dangerouslySetInnerHTML`).

## Comments and Documentation
- Write comments to explain **why**, not what. Add a short doc comment to non-obvious functions (placement logic, ownership checks).
- Keep `README.md` current with setup steps (env vars, database setup, running locally).

## Git
- Small, focused commits using conventional style: `feat: add relative menu`, `fix: prevent duplicate mother`, `chore: ...`.
- Never commit `.env*` files (except `.env.example`).

## Testing
- Unit-test pure logic where it exists, especially `lib/layout.ts` (node placement) and the Zod schemas. Vitest is the preferred runner.
- Manually verify UI flows in the browser for each feature (see the checks in `ai-workflow-rules.md`).
