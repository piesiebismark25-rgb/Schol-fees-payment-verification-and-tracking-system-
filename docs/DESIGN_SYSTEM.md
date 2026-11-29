# KNTC Accounts Office: Design System

Status: **proposal, awaiting approval** (no code changed yet).
Scope: the top bar and the content area of every signed-in page. **Not in scope:** the sidebar and the sign-in / password-recovery / setup pages, which stay exactly as they are.
References: `docs/design-reference/` (`ref-hcare-dashboard.png`, `ref-billing-settings.png`). We take their structure and polish, not their palette or content.

---

## 1. Diagnosis

**Why the references work.** Each page has one obvious entry point and a clear reading order (KPI row → wide card → detail). Every card does one job and is filled by its content. A small type scale lets big tabular numbers carry the meaning while labels stay quiet. Colour is rationed: one brand hue, soft tints for icons and statuses, and one filled accent card per page. Spacing follows a strict grid; cards sit on a tinted page with a soft border and shadow. Dense tables stay calm thanks to status pills, right-aligned numbers and a single slim inline alert.

**What is wrong with ours today** (`current-dashboard.png`, `docs/design-audit/before/`):
- No reading order: the ring, the staff card, the day book and the checklist compete at the same weight.
- Space goes to low-value content (a whole card for "who you are", a whole card for one number); attention items are not at the top.
- The day book repeats "Signed in" with no grouping, and the greeting says "Local" (the demo admin's name is "Demo Local Administrator").
- Every page builds its own header, table and pill; there is no top bar; the admin pages lack the dashboard's polish.

---

## 2. Tokens

All values already exist in `web/src/styles.css` unless marked **new**. No new hues: brand green and the existing status colours only.

### Colour
| Role | Token | Value | Notes |
|---|---|---|---|
| Page background | `--color-paper` | `#f5f7fa` | cool blue-grey behind cards (chosen 29 Nov) |
| Card / surface | `--color-surface` | `#ffffff` | |
| Subtle fill | `--color-surface-2` | `#f3f4f6` | table header, hover, icon chips (neutral) |
| Text | `--color-ink` / `-2` / `-3` | `#1c1c1c` / `#4f4f4f` / `#6e6e6e` | ink-3 = 5.1:1 on white, 4.7:1 on paper → meets 4.5:1 |
| Border | `--color-line` / `-strong` | `#e5e7eb` / `#cfd4dc` | |
| Brand | `--color-accent` / `-hover` / `-deep` / `-soft` | `#1d7a12` / `#166010` / `#0f5a14` / `#e8f5e4` | primary actions, links, chart series |
| Success | `--color-success` + `-soft` | `#1d7a12` / `#e8f5e4` | |
| Warning | `--color-warn` + `-soft` | `#8a5a10` / `#fbf1df` | |
| Danger | `--color-danger` + `-soft` | `#c0262d` / `#fce9e8` | |
| Info | `--color-info` + `-soft` **new aliases** | `#4f4f4f` / `#f3f4f6` | neutral, so no new hue is introduced |

### Type (Montserrat for headings and figures, Ubuntu for text)
Only these sizes: **12, 14, 16, 20, 28, 36 px.** The current 13 px and 24 px steps are retired.

| Use | Size / weight |
|---|---|
| Page title | 28 bold (Montserrat) |
| Card title | 16 semibold |
| Body, table cells, inputs | 14 regular |
| Secondary / meta text | 14 (ink-2) or 12 (ink-3, never for essential content) |
| Section / large heading | 20 semibold |
| Key figures (KPI) | 28 semibold, tabular numerals; 36 only for a single hero figure |

Rule: at most **3 font sizes inside one card**.

### Space, shape, depth
- 8 px grid. Page padding **32 px** (16 px on phones). Gap between cards **24 px**.
- Card: radius **16**, 1 px `--color-line` border, shadow `0 1px 2px rgb(16 24 40/.05), 0 4px 12px rgb(16 24 40/.05)`, padding **24** (20 on tablet).
- Controls: height 40 (inputs, buttons), 36 (compact filters); radius 10.
- Pills: height 24, radius full.
- Floating (menus, dialogs, panels): `--shadow-float`.
- No gradients, glow or glass. Icons: Lucide (as in the sidebar), 1.75 stroke, 16/20 px. No emoji.

---

## 3. Components (build first, then migrate pages)

| Component | Spec |
|---|---|
| **Topbar** | Sticky, 64 px, white, bottom border. Left: breadcrumb (Section › Page). Right: **semester chip** (`First Semester · 2025/2026`, opens Academic setup; amber "Ended"/"Not set" variant), **notification bell**, **help**, **user menu** (avatar + name → Change password, Sign out). No search (the sidebar has it). |
| **PageHeader** | Title 28 bold, one-line description 14 ink-2, primary action on the right (optional secondary). 32 px below. |
| **Card** | Props: `title`, `action`, `children`, `padding`. Header = title (16 semibold) left, action right. One job per card. |
| **StatCard** | Icon chip (40 px, tinted, radius 10), label (14 ink-2), figure (28 semibold tabular), sub-text (12–14 ink-3). Whole card is a link. Optional tone for warning/danger. |
| **DataTable** | Search + filters row above; sticky header (12 semibold, ink-2, surface-2 fill); rows 52–56 px; hover tint; numbers right-aligned; row actions on the right; pagination below ("1–20 of 143", previous/next). Built-in loading (skeleton rows), empty (EmptyState) and error states. |
| **StatusPill** | Tinted background + 6 px dot + label, 12 semibold. Tones: success, warning, danger, info. Replaces `Badge`. |
| **Banner** | Slim inline alert, one line (+ optional action link/button), icon + tinted background, 48 px min height. Max one per page. Page-level `Alert` usages move to it; form errors keep `Alert`. |
| **EmptyState** | Icon in a soft circle, title (16 semibold), one sentence, one clear action. |
| **Skeleton** | Pulse blocks shaped like the content (KPI, table rows, card). |

Existing `Button`, `Field`, `Select`, `SidePanel`, `ConfirmDialog`, `Toast`, `CopyField` are kept and aligned to the tokens (radius 10, 40 px heights, 14 px text).

---

## 4. Pages: inventory and plan

| Page | Today | After |
|---|---|---|
| **Dashboard** | Ring, staff card, day book, checklist at equal weight | Banner (only if the semester has ended or is not set) → KPI row (4) → wide **Recent activity** card (grouped rows) → secondary: **Activity, last 14 days** chart (real audit data; empty state if none) + **Setup checklist** (until complete) + semester progress (slim). Staff card removed. |
| **Academic setup** | Tabs + hand-styled calendar cards and tables | PageHeader (action depends on tab) → tabs → DataTable per tab; calendar as Cards with StatusPills ("Current", "Ended"). |
| **Staff accounts** | Table + filters, small text | PageHeader + "Add staff member" → Banner (if reset requests waiting) → DataTable (search, role, status filters; avatar initials, StatusPill, right-aligned actions). |
| **Roles** | Role summaries + permission matrix | PageHeader → role Cards (name, description, active count) → matrix in a Card with sticky first column. |
| **Settings** | Sectioned forms | PageHeader → one Card per section (Institution, Logo, Sign-in security), save action in each card footer. |
| **Audit trail** | Filters + expandable table, integrity button | PageHeader + "Check integrity" → Banner (integrity result) → DataTable with filters, expandable details, StatusPill (Recorded / Refused). |
| **Password** | Form | PageHeader → Card with the form. |
| **Not found / Access denied** | Plain text | EmptyState inside a Card with one action. |

Every list and card gets loading (Skeleton), empty (EmptyState) and error (Banner/inline) states.

### Dashboard detail
- **Greeting:** first name from the account, ignoring honorifics and a leading "DEMO". The local demo admin will be renamed to a realistic DEMO name (e.g. "DEMO Ama Owusu") so screenshots read naturally.
- **KPIs:** Active staff (sub: "n yet to sign in") · Programmes (sub: "n departments") · Reset requests waiting (warning tone if > 0) · Failed sign-ins, 7 days (danger tone if unusually high). All real.
- **Recent activity:** consecutive repeats grouped: "Signed in ×3 · Demo Local Administrator · 19:37–22:15". Columns: what, who, when, status pill.
- **Accent card:** at most one per page (the dashboard keeps none, or the semester summary if it reads better; decided during the screenshot review).

---

## 5. Process and checks
1. Build the shared components; replace one-off styles.
2. Migrate the Dashboard first; screenshot at 1366×768 and 1920×1080; compare with the references; fix; then the next page.
3. Self-check per page: Does the eye land on the most important thing within a second? Is any card empty or crowded? Is any text hard to read (contrast, size)?
4. Keyboard and focus: visible focus rings, menus close on Escape, logical tab order.
5. After: `docs/design-audit/after/` screenshots plus a before/after summary per page.

**No new UI library** is needed: Tailwind plus the existing components cover everything, and the one chart reuses our existing SVG chart.

---

## 6. Questions before building
1. **Notification bell:** in-app notifications arrive in Phase 10. Until then, should the bell list real "needs attention" items (reset requests waiting, semester ended or not set, setup incomplete), with a count?
2. **Help:** proposed menu: contact the Accounts Office (email and phone from Settings) and keyboard shortcuts. Anything else?
3. **User menu duplication:** the top-bar user menu (requested) and the sidebar account pill (to stay unchanged) will both offer Change password / Sign out. Is that acceptable?
4. **Parked experiment** (`git stash@{0}`): a chart-heavy dashboard, extra dashboard data and a dev-only demo-data seeder. Proposal: keep only the **demo seeder** (dev-only, refuses to run in production) so screenshots have realistic data, and drop the rest.
