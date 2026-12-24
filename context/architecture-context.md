# Architecture Context

## Stack
| Concern | Choice |
|---|---|
| Framework | Next.js (App Router, TypeScript), full stack |
| Auth | Clerk (`@clerk/nextjs`) |
| Database | PostgreSQL on Supabase (used only as a Postgres host) |
| ORM | Prisma |
| Canvas | React Flow (`@xyflow/react`) |
| Styling | Tailwind CSS + shadcn/ui |
| Validation | Zod |
| Toasts | sonner |

Use the latest stable versions. These libraries change often: **check the official docs for the installed version before writing integration code** (especially Clerk's Next.js setup and Prisma's datasource config). Do not rely on memory.

## Boundaries
- **Supabase is only the database host.** Do NOT use the Supabase client, Supabase Auth, or Supabase Storage. All data access goes through Prisma.
- **Clerk owns authentication; our database keeps a `User` row for each signed-in user.** The `User.id` is the Clerk user id. The row is created automatically on first sign-in (lazy sync via `ensureUser()`), and is the parent of all of that user's charts.
- **All writes happen on the server** (Server Actions). The client never talks to the database.
- **Every query and mutation is scoped to the authenticated user** (see Invariants).

## Folder Structure
```
prisma/
  schema.prisma
src/
  app/
    layout.tsx                      # ClerkProvider, fonts, toaster
    page.tsx                        # Landing page (redirects to /dashboard if signed in)
    (auth)/
      sign-in/[[...sign-in]]/page.tsx
      sign-up/[[...sign-up]]/page.tsx
    (app)/
      layout.tsx                    # App shell (header with UserButton)
      dashboard/page.tsx            # Chart list
      chart/[chartId]/page.tsx      # Loads chart data, renders the canvas
  actions/
    chart-actions.ts
    person-actions.ts
    relationship-actions.ts
    life-event-actions.ts
    fact-actions.ts
  components/
    ui/                             # shadcn components (generated)
    dashboard/                      # ChartCard, CreateChartDialog, ...
    chart/                          # FamilyCanvas, PersonNode, RelationshipEdge,
                                    # AddRelativeMenu, PersonSidebar, ...
    shared/                         # ConfirmDialog, EmptyState, ...
  lib/
    prisma.ts                       # Prisma client singleton
    auth.ts                         # requireUserId() and ensureUser() helpers
    layout.ts                       # getNewNodePosition() placement logic
    validations.ts                  # Zod schemas
    utils.ts
  types/
    index.ts                        # Shared types (ActionResult, FlowNode, ...)
  middleware (or proxy) file        # Clerk route protection; follow Clerk's current quickstart for the exact filename
```

## Routes
| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Landing page |
| `/sign-in`, `/sign-up` | Public | Clerk auth pages |
| `/dashboard` | Signed in | List/create/rename/delete charts |
| `/chart/[chartId]` | Signed in, owner only | Family tree canvas + person sidebar |

Unauthenticated users are redirected to `/sign-in`. A chart that doesn't exist or belongs to another user returns `notFound()`.

## Data Model (Prisma)

```prisma
generator client {
  provider = "prisma-client"
  output   = "../generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model User {
  id        String   @id          // Clerk user id (e.g. "user_2abc..."), NOT auto-generated
  email     String?  @unique
  name      String?
  imageUrl  String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  charts    Chart[]
}

enum RelationType {
  PARENT_CHILD   // source = parent, target = child
  SPOUSE
  SIBLING
  CUSTOM
}

model Chart {
  id            String         @id @default(cuid())
  userId        String         // = User.id (Clerk user id)
  user          User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  name          String
  description   String?
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt
  people        Person[]
  relationships Relationship[]

  @@index([userId])
}

model Person {
  id        String   @id @default(cuid())
  chartId   String
  chart     Chart    @relation(fields: [chartId], references: [id], onDelete: Cascade)
  name      String
  photoData String?    @db.Text   // Small JPEG avatar data URL
  birthDate DateTime?
  isLiving  Boolean  @default(true)
  deathDate DateTime?
  biography String?  @db.Text
  isRoot    Boolean  @default(false)
  positionX Float    @default(0)
  positionY Float    @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  lifeEvents LifeEvent[]
  facts      Fact[]
  outgoing   Relationship[] @relation("RelationshipSource")
  incoming   Relationship[] @relation("RelationshipTarget")

  @@index([chartId])
}

model Relationship {
  id        String       @id @default(cuid())
  chartId   String
  chart     Chart        @relation(fields: [chartId], references: [id], onDelete: Cascade)
  sourceId  String
  source    Person       @relation("RelationshipSource", fields: [sourceId], references: [id], onDelete: Cascade)
  targetId  String
  target    Person       @relation("RelationshipTarget", fields: [targetId], references: [id], onDelete: Cascade)
  type      RelationType
  label     String       // "Mother", "Father", "Spouse", "Sibling", or the custom text
  createdAt DateTime     @default(now())

  @@unique([sourceId, targetId, type])
  @@index([chartId])
}

model LifeEvent {
  id          String    @id @default(cuid())
  personId    String
  person      Person    @relation(fields: [personId], references: [id], onDelete: Cascade)
  title       String
  date        DateTime?
  description String?
  createdAt   DateTime  @default(now())

  @@index([personId])
}

model Fact {
  id        String   @id @default(cuid())
  personId  String
  person    Person   @relation(fields: [personId], references: [id], onDelete: Cascade)
  text      String
  createdAt DateTime @default(now())

  @@index([personId])
}
```

### How relationships are stored
Adding a relative to person **X** creates a new person **Y** and one `Relationship` row:

| User action (from X's perspective) | type | source → target | label |
|---|---|---|---|
| Add Mother | PARENT_CHILD | Y → X | "Mother" |
| Add Father | PARENT_CHILD | Y → X | "Father" |
| Add Child | PARENT_CHILD | X → Y | "Child" |
| Add Spouse | SPOUSE | X → Y | "Spouse" |
| Add Sibling | SIBLING | X → Y | "Sibling" |
| Add Custom (label + placement) | CUSTOM | X → Y | user's text |

Custom placement (above / same level / below) only decides the **initial position** of the new node. It is not stored; the saved `positionX/positionY` are the truth.

Person photos are optional compressed JPEG thumbnails stored on the owned Person row. The browser resizes uploads to 320×320 and the server validates the encoded format and size (128 KiB maximum data URL). They are loaded only with the authenticated chart and deleted with their person.

The Doc view generates a PDF locally in the browser from the loaded tree's nodes and relationships, including saved photos and current canvas arrangement. Export does not create public links or store copies on the server.

Connecting two existing people creates only a relationship row, using the same direction, label, ownership, and duplicate checks as relative creation. Both people must belong to the same owned chart.

## User Sync (Clerk to database)

Prisma 7 reads `DIRECT_URL` for migrations in `prisma7.config.ts`. The runtime client in `lib/prisma.ts` uses `DATABASE_URL` after the development database has been migrated.
- `requireUserId()` returns the Clerk user id from `auth()` (no database call). Use it in every Server Action.
- `ensureUser()` makes sure a `User` row exists for the signed-in user. If not, it reads the profile from Clerk (`currentUser()`) and creates the row (email, name, image). It is idempotent (find, else create / upsert).
- Call `ensureUser()` in the `(app)` layout when storage is configured and **always before creating a chart** (the foreign key requires the user row to exist).
- Optional later: add a Clerk webhook (`user.updated`, `user.deleted`) to keep the row in sync and to remove a user's data when they delete their account. Not required for the MVP; the cascade on `User` already deletes their charts if the row is removed.

## Data Flow
1. `chart/[chartId]/page.tsx` (Server Component) calls `requireUserId()`, loads the chart with people, relationships, life events, and facts via Prisma, and verifies ownership.
2. Data is mapped to React Flow `nodes` and `edges` and passed to `<FamilyCanvas />` (Client Component).
3. User actions call Server Actions (add relative, move node, edit person, etc.).
4. Each Server Action: authenticates, validates input with Zod, checks ownership, writes via Prisma, calls `revalidatePath` where needed, and returns an `ActionResult`.
5. The canvas updates optimistically for fast feedback and reconciles with the server result. On error: roll back and show a toast.

### React Flow mapping
- `Person` → node `{ id, type: "person", position: {x: positionX, y: positionY}, data: {...person fields} }`
- `Relationship` → edge `{ id, source: sourceId, target: targetId, type: "relationship", data: { type, label } }`
- Handles on every node: `top` (target), `bottom` (source), `left` and `right` (source and target) for same-level links.
- Node position is saved on completed pointer drags or keyboard moves (not on every drag frame), debounced and ordered per node.
- `nodeTypes` and `edgeTypes` objects are defined outside components (or memoized) to avoid re-renders.

## Environment Variables
```
DATABASE_URL=            # Supabase pooled connection string
DIRECT_URL=              # Supabase direct connection string
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```
Keep real values in `.env.local` (git-ignored). Maintain a committed `.env.example` with empty values.

For Vercel production, use a separate Supabase production database, a transaction pooler URL for runtime, and a direct or session pooler URL only for the migration job. Use Clerk production keys on the owned production domain. Temporary demos on `*.vercel.app` can opt into a matching test key pair with `ALLOW_CLERK_TEST_KEYS=true` in Vercel's Production environment. Database validation remains required in either mode. The production migration command requires explicit process environment variables targeting the same Supabase project. Migrations run before deployment, separately from builds.

## Invariants (never break these)
1. **Ownership:** every Server Action and data fetch must verify the chart belongs to the signed-in user (`chart.userId === userId`). Never trust ids sent from the client without checking ownership.
2. **No client DB access:** Prisma is only imported in server code (`actions/`, server components, `lib/`).
3. **One root per chart:** created together with the chart; cannot be deleted.
4. **One Mother, one Father per person.**
5. **No self-relationships and no duplicate relationships** (same source, target, type).
6. **Cascade deletes** are handled by the database (`onDelete: Cascade`); do not manually delete children.
7. **Validation:** all inputs are validated with Zod on the server, even if the client also validates.
8. **Secrets** never appear in client code or the repo.
9. **Prisma client** is a singleton (`lib/prisma.ts`) to avoid connection exhaustion in dev.
10. **User row first:** a `User` row must exist before any chart is created for that user (`ensureUser()`). `User.id` always equals the Clerk user id.
11. **Dates** are stored as UTC `DateTime` and displayed as date-only (no time-of-day shown).
