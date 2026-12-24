# Progress Tracker

_Last updated: 2026-12-22_

## Current Phase
**Phase 8: Deployment Readiness** (in progress)

## Current Focus
Prepare production configuration, safe migration commands, deployment instructions, and a local production-build smoke test. The configured Clerk instance and database are development resources; live deployment requires the user's production accounts.

---

## Phase 0: Project Setup
- [x] Create Next.js app (App Router, TypeScript, Tailwind, ESLint, root-level `app/`, `@/` alias)
- [x] Set up Prettier and confirm `npm run lint` and `npx tsc --noEmit` pass
- [x] Initialize shadcn/ui and add base components (Button, Dialog, Sheet, Tabs, Input, Textarea, Popover, DropdownMenu, Calendar, Skeleton)
- [x] Install `zod`, `sonner`, `lucide-react`
- [x] Add design tokens (dark-default colors, fonts) from `ui-context.md` to `globals.css` and the Tailwind/shadcn theme; set `<html class="dark">`
- [x] Create `.env.example` and `.gitignore` entries for env files
- [x] Write a basic `README.md` (setup and run instructions)

## Phase 1: Authentication (Clerk)
- [x] Install `@clerk/nextjs` and follow the current official Next.js quickstart
- [x] Add Clerk provider, proxy, and local Clerk credentials
- [x] Add session-aware landing page header
- [x] Create sign-in and sign-up pages
- [x] Protect the dashboard with a server-side Clerk session check and keep `/` public
- [x] Protect `/chart/*` and verify the dedicated sign-in and sign-up pages are public
- [x] Create `lib/auth.ts` with `requireUserId()` and `ensureUser()` for first-sign-in provisioning when storage is configured
- [x] Dashboard header with Clerk `UserButton`

## Phase 2: Database (Prisma + Supabase)
- [x] Create the Supabase project and get pooled + direct/session connection strings
- [x] Install the Prisma CLI and configure the migration connection via `DIRECT_URL`
- [x] Add `Chart`, `Person`, `Relationship`, `LifeEvent`, and `Fact` to the Prisma schema
- [x] Add `User` and link `Chart.userId` to `User.id` with cascade delete
- [x] Generate the initial migration SQL for the six Prisma models
- [x] Apply the first migration to the Supabase development database
- [x] Verify first-sign-in user provisioning against the migrated development database
- [x] Create `lib/prisma.ts` singleton
- [x] Define shared `ActionResult` type and Zod schemas (`lib/validations.ts`)

## Phase 3: Dashboard (Chart CRUD)
- [x] Create the dashboard shell and first-tree empty state
- [x] `createChart` action (calls `ensureUser()`, then creates chart + root person in one transaction)
- [x] Dashboard page listing the user's charts (name, member count, updated time)
- [x] Create-chart dialog (chart name + root person's name)
- [x] Rename chart
- [x] Delete chart with confirmation
- [x] Loading skeletons for the chart listnpm install @xyflow/react
- [ ] Verify users cannot see or open other users' charts

## Phase 4: Canvas Foundation
- [ ] Implement the chart canvas and verify saved positions in the running app
- [x] Install `@xyflow/react` and create the chart page with ownership check and `notFound()`
- [x] DB-to-React-Flow mapper functions (nodes and edges)
- [x] `FamilyCanvas` client component with Controls, MiniMap, dotted Background, fitView
- [x] Custom `PersonNode` (initials avatar, name, date line, root/deceased styling, handles)
- [x] Custom `RelationshipEdge` with label pill and per-type styling
- [x] Save node position on drag stop (`updatePersonPosition` action)
- [x] Canvas toolbar (back, chart name, saving status, fit view)

## Phase 5: Add Relatives
- [x] `lib/layout.ts` placement logic (with unit tests)
- [x] `addRelative` action for Mother, Father, Sibling, Spouse, Child (person + relationship in one transaction)
- [x] Enforce rules: one Mother, one Father, no self or duplicate relationships
- [x] Add Relative controls on a selected node (disable Mother/Father if already present)
- [x] Custom relationship dialog (name, label, placement above/same/below)
- [x] Delete person with confirmation (root person protected; connected edges removed)
- [x] Optimistic relative addition with rollback and error toasts

## Phase 6: Person Sidebar
- [ ] Person photos: upload, replace, remove, persist, and display on the canvas (implemented and build verified; signed-in browser check pending).
- [x] Sidebar shell (Sheet, tabs, open on node click, close deselects)
- [x] Details tab: name, birth date, living/passed toggle, death date (autosave)
- [x] Events tab: add, edit, delete life events, sorted by date
- [x] Facts tab: add, edit, delete facts
- [x] Story tab: biography textarea with counter (autosave)
- [ ] Validate date logic and length limits on client and server; server validation is implemented, browser checks remain
- [x] "Saved" / "Saving..." indicator

## Phase 7: Polish and Hardening
- [x] Node display updates immediately when sidebar edits change name or dates (browser fixture verified)
- [x] Empty-chart hint near the root node (browser fixture verified)
- [x] Mobile layout (bottom-sheet sidebar, hidden minimap, touch gestures) (390px viewport, 85% sheet height, touch pan and pinch zoom verified)
- [x] Keyboard focus, aria-labels, contrast check (keyboard view switching and debounced node movement, named controls and color ratios verified)
- [x] Error boundaries (`error.tsx`) and not-found pages (browser verified)
- [x] Test with a large tree (50+ people) for performance (60 nodes and 59 edges rendered and view switches verified in headless Chrome)
- [x] Security review: every action checks ownership and validates input (action audit, signed-out redirects and rolled-back cross-user database checks passed)

## Phase 8: Deployment Readiness
- [x] `npm run build` passes with no errors
- [x] Set production env variables (Clerk production keys, Supabase URLs)
- [ ] Run production migrations safely (`prisma migrate deploy`)
- [ ] Deploy (e.g. Vercel) and smoke-test the full flow
- [ ] Final README update

---

## Completed
- Added a visible Delete person button to the profile panel for non-root people. It opens the same confirmation as the node menu.
- Added Delete person to the menu on each non-root node, using the existing confirmation and deletion action.
- Kept the relationship toolbar visible with a fixed height and disabled person actions until selection. The desktop editor opens below the toolbar.
- Added an explicit Vercel demo opt-in for Clerk test key pairs, with database checks still required and live keys still the default. Documented the setup in the README.
- Diagnosed the reported Supabase TLS certificate-chain failure after `sslmode=require` was enabled. Downloaded the public CA from Supabase's official documentation, verified a TLS read-only query, and configured the application and migration client to use hostname-verified TLS with that CA.
- Added release setup scripts, a production credential and database URL guard, Node.js 22 pin, deployment exclusions, and detailed Vercel/Clerk/Supabase instructions. Prisma schema validation, generation, and development migration status/diff passed. Found npm advisory findings and am applying compatible transitive dependency patches before the final build.
- Final isolated browser checks confirmed touch pan and pinch zoom and a single debounced position action for a keyboard move. The synthetic action request was intercepted, and the temporary test route was removed.
- Closed Phase 7 after TypeScript, lint, ten validation/placement/PDF tests, and the Next.js production build all passed. All Phase 7 checklist items are checked. The browser checks used synthetic data, and the ownership checks used a rolled-back database fixture.
- Phase 7 verification: isolated Chrome rendered a 60-person, 59-edge tree, switched layout and document tabs, and exercised the mobile bottom sheet, live name/date changes, future-date rejection, error boundary, and not-found UI. Confirmed signed-out dashboard and chart protection and cross-owner mutations/reads were denied in a rolled-back two-user database fixture. Reviewed contrast ratios and mobile/desktop screenshots. Added ordered saves for completed pointer drags and keyboard moves.
- Implemented Phase 7 UI and security hardening: canvas-level queued member saves and live node previews; scoped runtime mutation validation; responsive sidebar, keyboard navigation, a root hint, route error/loading states, and a refined DM Sans/Fraunces interface. Initial TypeScript, lint, and unit checks passed. Browser and database verification underway.
- Added a direct Export PDF download to the Doc view. It includes the complete graph, chart title, current node orientation, photos, names, dates, and relationship labels. TypeScript, lint, PDF byte-offset regression test, and isolated headless Chrome checks for both orientations and empty-tree handling passed. Signed-in chart verification is pending.
- Investigated the photo-save error: confirmed the runtime database has the photo column, and found the running server predated Prisma client generation. Fixed cache reuse across regenerated clients, added privacy-preserving error diagnostics, and restarted Next.js. Photo save, readback, removal and ownership checks passed in a rolled-back database transaction. TypeScript and lint passed.
- Added a Landscape/Portrait dropdown to the right of the relationship bar. It changes all node cards, keeps their saved positions, and leaves room for the sidebar. TypeScript and lint passed; browser verification is pending.
- Added optional photo thumbnails to the Person schema, regenerated Prisma Client, and applied the additive photo migration to Supabase. The Details panel supports upload/replacement/removal and nodes display the saved avatar. Prisma validation, TypeScript, lint, six validation tests, and the production build passed.
- Corrected default relative submission fields and added a regression test. Added a plus menu per node and a relationship picker for connecting existing people via handles. Both creation and connection use owner-scoped transactions. TypeScript, lint, all seven validation/placement tests, and the production build passed; signed-in browser verification is pending.
- Added an owner-scoped member detail sidebar with autosaved name, dates, and story, plus event and fact CRUD. Node selection still exposes existing add-relative controls. TypeScript and lint passed. Build is blocked by Google Fonts fetch in this environment.
- Gave the chart canvas an explicit viewport height so React Flow can measure and display each tree's saved root person. TypeScript and lint passed; browser verification is pending.
- Added a Dashboard button next to the chart user button. TypeScript and lint passed.
- Replaced the chart's shared navbar with a compact row containing only the logo, centered Canvas/Doc tabs, and Clerk user button. The dashboard retains its header. TypeScript and lint passed.
- Restored the shared navbar on chart pages and added Canvas/Doc tabs. Doc lists the current people and relationships. TypeScript and lint passed; production compilation passed, but the build stopped at TypeScript worker startup with `spawn EPERM`.
- Removed the chart page's title/navigation bar and the canvas's visible save/fit row so the chart opens directly to the full-height canvas. The dashboard keeps its site header, and saving status remains available to screen readers.
- Creating a tree now opens its own `/chart/[chartId]` canvas directly. An empty tree shows a prompt to select the root person and add relatives.
- Added Phase 5 placement, relative creation, custom relationships, deletion, and optimistic previews. Placement tests, TypeScript, lint, and production build passed before the final preview wiring.
- Built the owner-scoped React Flow canvas, person nodes, relationship edges, position saving, and toolbar. TypeScript, lint, and production build passed.
- Added chart create, list, rename, delete, loading state, and an owner-scoped chart route. Lint, TypeScript, and production build passed.
- Verified a Supabase `User` created after the initial migration matched its current Clerk profile. Lint, TypeScript, the production build, and signed-out dashboard protection passed.
- Verified both Supabase connections, the applied Prisma migration, all six tables and their row-level security, and no drift from the Prisma schema.
- Added shared `ActionResult` and Zod schemas for chart and family-tree input. All four validation tests passed.
- Generated `prisma/migrations/0_init/migration.sql` and enabled row-level security on the new application tables for server-side database access.
- Added Clerk catch-all auth pages, verified public access, and verified that signed-out dashboard and chart requests redirect to `/sign-in` with their original destinations.
- Added authenticated app-shell provisioning, the Prisma runtime client, and the documented user ownership relation. Prisma validated the schema and generated the client locally.
- Applied the dark palette to Tailwind and shadcn/ui, loaded Inter and Fraunces, and verified lint, TypeScript, the production build, and local landing/dashboard HTTP smoke checks.
- Installed Zod, Sonner, and Lucide. Added a dark Sonner toaster to the root layout.
- Initialized shadcn/ui with its CLI and generated the Phase 0 primitives using the Radix Nova preset.
- Documented local setup, checks, and database configuration in `README.md`. Added `.env.example` and verified that `.env.local` stays ignored.
- The project uses root-level `app/`. Prettier is available through `npm run format`, and lint and TypeScript passed.
- Signed-out visits to `/dashboard` redirect to Clerk and retain the dashboard return destination.
- Prisma validated the five existing models and generated a SQL preview from an empty schema.

## In Progress
- Validate release configuration, document deployment, and verify the production build and existing development migrations.
- Browser verify PDF export using a signed-in chart.
- Browser verify switching node orientations and connection handles in both modes.
- Browser verify person photo upload, replacement, removal, and persistence after reloading the chart.
- Browser verify adding relatives from both entry points, dragging between existing people, and duplicate/self-link prevention.
- Browser verify member details, events, facts, story, and add-relative controls.
- Verify signed-in dashboard CRUD, chart loading, drag persistence, relative creation and deletion, and cross-user access in a browser.

## Blockers / Open Questions
- Add a Clerk webhook (user.updated / user.deleted) after the MVP?
- Final app name (currently the working title "Family Tree Builder")
- Allow only full dates for now; are partial dates (year only) needed later?
- Hosting target confirmed as Vercel?
- Should "Add Relative" presets for common custom labels (Grandfather, Uncle, Cousin...) be added as quick picks later?

## Decisions Log
- **Initial:** Supabase is used only as a Postgres host via Prisma. No Supabase client/auth/storage.
- **Initial (superseded):** ~~No `User` table.~~ See the update below.
- **Initial:** Relationships are stored as labeled edges. Parent-child edges run parent to child. Custom placement only affects the initial node position.
- **Initial:** "Live events" from the original brief is interpreted as **life events** (dated events in a person's life).
- **Update:** Optional person photos requested on 2026-12-22. Store small JPEG avatars on the Person row. Sharing and import/export remain outside the MVP.
- **Update:** Theme changed to a darker, muted palette. Dark (espresso, forest green, amber) is the default; the light theme is a muted "dusk" variant. No pure black or pure white.
- **Update:** Added a `User` model. `User.id` is the Clerk user id. Rows are created lazily on first sign-in (`ensureUser()`), and `Chart.userId` is a foreign key to `User.id` with cascade delete. A Clerk webhook for sync is optional and post-MVP.
