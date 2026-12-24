# UI Context

## Design Direction
Deep, warm, and heritage-inspired. Think dark walnut, aged leather, and candlelight: rich and calm, never harsh, never neon. **The default theme is dark** (espresso-brown backgrounds with forest green and amber accents). Avoid pure black (`#000`) and pure white (`#FFF`) anywhere; use the tinted shades below so everything feels matched.

Soft shadows, rounded corners, generous spacing. A secondary "dusk" light theme is supported through the same CSS variables, but it is also muted (tan and parchment tones, never bright white). Build and test the dark theme first.

Use **Tailwind CSS** and **shadcn/ui** components. Do not introduce another UI library.

## Colors (define as CSS variables / Tailwind theme tokens)

### Default dark theme
| Token | Value | Use |
|---|---|---|
| `background` | `#0F1110` | App background (warm charcoal) |
| `canvas` | `#121715` | React Flow canvas background |
| `surface` | `#1A201D` | Cards, sidebar, dialogs, person nodes |
| `surface-elevated` | `#242D28` | Hovered cards, popovers, menus |
| `border` | `#39443E` | Borders and dividers |
| `foreground` | `#F0F0E9` | Primary text (soft ivory) |
| `muted-foreground` | `#B3BBB3` | Secondary text, dates, labels |
| `primary` | `#73BA96` | Main actions, root-person ring (forest/sage green) |
| `primary-foreground` | `#10201A` | Text on primary |
| `accent` | `#E0AE66` | Highlights, spouse edges (muted amber) |
| `destructive` | `#F08A83` | Delete actions |
| `ring` | `#73BA96` | Focus rings |
| `input` | `#66746D` | Visible form control borders |

### Edge colors (on dark canvas)
| Edge | Color |
|---|---|
| Parent-child | `#87928B` (muted sage) |
| Spouse | `#E0AE66` (amber, same as `accent`) |
| Sibling | `#78847E` (dim sage) |
| Custom | `#8E86B5` (muted lavender) |

### Secondary "dusk" light theme (optional, muted)
| Token | Value |
|---|---|
| `background` | `#E4DACB` |
| `canvas` | `#DBD0BF` |
| `surface` | `#EFE8DC` |
| `border` | `#C9BCA8` |
| `foreground` | `#2B2118` |
| `muted-foreground` | `#6B5F53` |
| `primary` | `#2F6B4F` |
| `accent` | `#B07428` |

Rules:
- Never hardcode hex values in components; always use tokens.
- Keep text contrast at WCAG AA or better against its background.
- Set `<html class="dark">` by default and persist the user's choice if a theme toggle is added.

## Typography
- **UI text:** DM Sans (via `next/font`), with 15px base size and generous line spacing.
- **Headings and person names on the canvas:** a warm serif such as Fraunces or Lora (via `next/font`) for a heritage feel
- Base size 14–16px. Person node name 15px semibold. Dates and labels 12px muted.

## Layout

### App shell
- Top header: app name/logo on the left, Clerk `UserButton` on the right. Height 56px.
- Content area below. Dashboard is centered with `max-w-6xl`.

### Dashboard
- Page title "Your Family Trees" and a primary "New Tree" button.
- Responsive grid of chart cards (1 col mobile, 2 tablet, 3 desktop).
- **Chart card:** chart name (serif), member count, "Updated 2 days ago", a small menu (Rename, Delete). The whole card opens the chart.
- **Empty state:** friendly illustration or icon, text like "Start your first family tree", and a "Create tree" button.
- **Create/Rename:** shadcn `Dialog` with a name field. On create, also ask for the root person's name ("What's your name?").

### Chart page
- The Doc view includes an Export PDF button. The PDF includes the chart name and all connected person cards with photos, dates, and relationship labels on a light background for sharing and printing.
- The chart route has one compact top row: logo on the left, Canvas and Doc toggles centered, and a Dashboard button beside the Clerk user button on the right. Canvas displays the flowchart and Doc lists its people and relationships. React Flow's controls include fit view. Saving status remains available to assistive technology.
- Person sidebar slides in from the right over the canvas.

## Canvas Design (React Flow)
- Background: `canvas` color with a subtle dot grid in `border` tone (`<Background variant="dots" />`). Keep the dots faint so nodes stand out.
- Include `<Controls />` (zoom, fit) and `<MiniMap />` (hidden on small screens).
- `fitView` on first load. Zoom range 0.05 to 2 so larger trees can fit on smaller screens.

### Person node (custom node `PersonNode`)
- A Landscape/Portrait selector sits at the right end of the relationship bar. Landscape uses the horizontal card; Portrait stacks the avatar above the name and dates. The selector changes all nodes in the current canvas without changing their saved positions.
- Card about **220px wide, 80–90px tall**, `surface` background, 1px `border`, radius 12px, soft shadow.
- Left: circular avatar (40px) showing the person's uploaded photo or initials on a tinted background.
- Right: **name** (serif, semibold, truncate with ellipsis), and below it a **date line** in muted text:
  - Living: `b. 1990`
  - Passed: `1948 – 2019`
  - No dates: leave the line empty
- **Root person:** 2px `primary` ring and a small "You" badge.
- **Deceased:** slightly darker card (`background`-toned) with softer text and a small subtle marker (e.g. a thin dot or ribbon). Keep it respectful; no skull or heavy icons.
- **Selected:** 2px `ring` outline and a soft glow; hovered nodes use `surface-elevated`.
- **Add relative:** a plus button on each node opens the Add Relative menu. Dragging between node handles opens a relationship selection dialog to connect existing people.

### Add Relative menu
The canvas relationship toolbar stays visible in a fixed-height row. Person actions are disabled until a node is selected, and the orientation selector stays available.
A popover or dropdown anchored to the selected node:
- Mother, Father, Sibling, Spouse, Child (default options with simple icons)
- Divider, then **"Custom relationship..."** which opens a small dialog:
  - Name of the new person
  - Relationship label (free text, e.g. "Grandfather")
  - Placement: Above (ancestor) / Same level / Below (descendant)
- For default options, ask only for the new person's name (inline input or small dialog). Disable Mother/Father if that parent already exists, with a tooltip explaining why.

### Edges (custom edge `RelationshipEdge`)
| Type | Style |
|---|---|
| PARENT_CHILD | Solid muted sage (`#87928B`) line, smoothstep, bottom handle to top handle |
| SPOUSE | Dashed amber (`accent`) line, straight, right handle to left handle |
| SIBLING | Thin dotted muted sage (`#78847E`) line, same-level |
| CUSTOM | Solid thin muted-lavender (`#8E86B5`) line |

Every edge shows its **label as a small pill** at its midpoint (e.g. "Mother", "Uncle"). Labels are 11–12px, with a surface background and border so they stay readable over lines.

### Placement rules for new nodes (see `lib/layout.ts`)
- Vertical gap between generations: **160px**. Horizontal gap between siblings/spouses: **260px**.
- Mother: above, offset left of the person; Father: above, offset right.
- Child: below; multiple children spread horizontally, centered under the parent.
- Spouse: same row, to the right. Sibling: same row, to the left.
- Custom: above = one generation up, same level = same row, below = one generation down.
- If the computed spot overlaps an existing node, shift horizontally until free.
- Users can drag nodes freely afterwards.

## Person Sidebar
- Right-side panel (shadcn `Sheet`), **about 380px wide** on desktop; a bottom sheet (about 85% height) on mobile.
- Header: initials avatar, person name, close button, delete (destructive, with confirmation; hidden for the root person).
- Use **tabs**:
  1. **Details:** Profile photo (add, replace, remove), Name, Birth date (date picker), Status toggle "Living / Passed away", Death date (shown only if Passed away).
  2. **Events:** list of life events sorted by date; "Add event" opens inline form (title, date, description); edit and delete per item.
  3. **Facts:** list of short facts; add inline; edit and delete per item.
  4. **Story:** a textarea for the brief life history with a character counter.
- Changes **autosave** (debounced, around 600–800ms) with a small "Saved" indicator. No big Save button.
- Opening a different person switches the panel contents; closing it deselects the node.

## Feedback and States
- **Loading:** skeleton cards on the dashboard; a spinner or skeleton on chart load.
- **Errors:** friendly toast (sonner) with a short message; never show raw errors.
- **Destructive actions:** always a confirmation dialog that names what will be deleted and what else goes with it.
- **Empty chart** (only the root person): show a gentle hint near the root node: "Select a person and click + to add relatives."

## Responsiveness and Accessibility
- Dashboard and sidebar are fully responsive. The canvas works on touch (pan/pinch-zoom). Hide the minimap on small screens.
- All interactive elements are keyboard accessible with visible focus rings.
- Maintain WCAG AA color contrast. Don't rely on color alone to show living vs passed or edge type (use text, dash patterns, labels).
- Buttons that only show an icon need an `aria-label`.

## Component Conventions
- Use shadcn/ui primitives (`Button`, `Dialog`, `Sheet`, `Tabs`, `Input`, `Textarea`, `Popover`, `DropdownMenu`, `Calendar`, `Skeleton`) via the shadcn CLI. Do not hand-copy them.
- Icons: `lucide-react` only.
- Compose class names with the `cn()` utility.
- Keep presentational components free of data fetching; pass data via props.
