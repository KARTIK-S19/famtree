# Project Overview

## Product
**Family Tree Builder** (working title). A web app where a signed-in user builds visual family trees as an interactive flow diagram. The user starts with themself and grows the tree outward by adding ancestors, descendants, and other relatives. Each user can create and save multiple trees (charts) and reopen them anytime from a dashboard.

## Goals
- Make building a family tree feel like drawing on a canvas: start from "You", add relatives with a click.
- Let users record meaningful details about each person, not just names.
- Let users keep multiple separate trees (e.g. "Paternal side", "My family 2026").
- Keep everything saved automatically and private to the user.

## Target Users
Anyone documenting their family history: individuals, families, hobby genealogists. No genealogy knowledge required.

## Core Features (MVP)

### 1. Authentication
- Sign up / sign in / sign out via Clerk.
- Every chart belongs to exactly one user. Users can only see and edit their own charts.

### 2. Dashboard
- Lists all of the user's charts (name, member count, last updated).
- Create a new chart, rename, delete (with confirmation), open.
- Empty state for first-time users prompting them to create a chart.

### 3. Family Tree Canvas (React Flow)
- A new chart starts with one root person: the user ("You"), who is named on creation.
- The user selects any person on the canvas and adds a relative to them.
- **Default relationships (always available):** Mother, Father, Sibling, Spouse, Child.
- **Custom relationship:** the user types any label (e.g. Grandfather, Uncle, Cousin, Step-mother, Guardian) and chooses where the new person is placed: above (ancestor level), same level, or below (descendant level).
- Every person is a named node. Relationships are labeled edges between nodes.
- Nodes are draggable. Positions are saved.
- Pan, zoom, minimap, and fit-to-view controls.
- Export the current family tree as a shareable PDF from the Doc view.

### 4. Person Sidebar
Clicking a person opens a side panel (right side) to view and edit:
- **Name**
- **Profile photo** (optional, including the root person; can be changed or removed)
- **Birth date**
- **Living or passed away** (if passed away: death date)
- **Life events** — a list of dated events (title, date, description), e.g. "Moved to Mumbai", "Got married"
- **Facts** — short free-text facts, e.g. "Loved cricket"
- **Brief life history** — a longer free-text biography

### 5. Persistence
- All changes are saved to the database automatically (no manual save button).
- Reopening a chart restores people, relationships, details, and layout exactly.

## Business Rules
- Every chart has exactly one root person ("You"). The root person cannot be deleted (delete the chart instead).
- A person can have at most one Mother and one Father in a chart.
- A person can have multiple spouses and multiple children and siblings.
- Deleting a person also deletes all relationships connected to them. Show a confirmation first.
- Two people cannot be linked by the same relationship type twice.
- A person cannot be related to themself.
- Deleting a chart deletes all its people, relationships, events, and facts.

## Out of Scope for MVP (do not build unless asked)
- Sharing, public links, or collaboration between users
- General file uploads and photo galleries
- GEDCOM import/export and PNG export
- Automatic relationship inference (e.g. computing "cousin" automatically)
- Partial or approximate dates (e.g. "circa 1920")
- Real-time sync, comments, or version history
- Payments or subscription plans

## Tech Stack (summary — details in `architecture-context.md`)
- **Next.js** (App Router) as the full-stack framework
- **Clerk** for authentication
- **Prisma** ORM with **PostgreSQL hosted on Supabase**
- **React Flow** for the family tree workspace
- **TypeScript**, **Tailwind CSS**, **shadcn/ui**

## Terminology
- **Chart** — one family tree workspace owned by a user.
- **Person** — a member of the tree (a node).
- **Relationship** — a labeled link between two people (an edge).
- **Root person** — the user themself, the starting node of a chart.
- **Life events** — dated events in a person's life (the "live events" option in the original brief).
