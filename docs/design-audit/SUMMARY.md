# UI redesign: before and after

The brief: every in-app page was to look like a polished, modern product, following `docs/DESIGN_SYSTEM.md`. The sidebar and the sign-in page were to stay as they were. This was a UI-only change: routes, API calls, permissions and business logic were not touched, and all 43 API tests still pass.

Screenshots: `before/` (the old pages) and `after/` (the new pages). Each page was captured at 1366 and 1920 px wide; most also have a 390 px phone capture.

## Shared pieces (built first, used everywhere)

| Piece | What it does |
| :-- | :-- |
| Top bar | Breadcrumb, current-semester chip, notifications bell (live "needs attention" items), help menu (Accounts Office contacts and shortcuts), user menu |
| Page background | #F5F7FA, so white cards stand out |
| Card, stat card, banner, empty state | One look for panels, key numbers, page messages and empty lists |
| Data table | Toolbar (search and filters), sticky header on large screens, skeleton rows while loading, empty and error states, expandable rows, numbered pagination |
| Side panel | Full height and flush with the window edge, icon header, grouped fields, footer always visible, no visible scrollbar |
| Row menu, segmented filter, switch, tag, status pill, avatar | Small controls reused across pages |
| Colour | Brand green plus supporting blue, orange and amber (by kind of item), so pages are not all green |
| Pointer cursor | Every clickable control shows the hand; disabled ones show "not allowed" |
| Loading screen | Crest with a turning green ring and a progress line |

## Page by page

| Page | Before | After |
| :-- | :-- | :-- |
| Dashboard | Mostly green; flat lists | Greeting and one primary action. One slim "needs attention" banner. Four coloured key numbers. 14-day chart (sign-ins green, changes orange) with the semester and setup cards beside it. Recent activity table below the chart: day groups, icon per kind, person and role, type tag |
| Staff accounts | Plain table, text buttons, inline filters | Data table with search, role filter and status tabs. Avatars, coloured role tags, status pills, last sign-in in plain words. Edit and "⋯" joined in one control. Reset-request banner. Pagination always shown |
| Staff details *(new)* | Did not exist | Profile header with edit and actions; facts strip (email, phone, last sign-in, opened). "Their activity" and "Changes to account" tabs with Show more. Access and password cards |
| Add / edit staff | Long form, scrolled | Compact form: email and phone side by side, roles as a two-column choice with the selected role explained once. Fits without scrolling |
| Academic setup | Underline tabs; bordered lists | Summary cards that act as tabs. Year cards with status and progress; semester tiles marked Current, Running, Upcoming or Finished, with days left. Programmes, departments and levels in searchable tables. Edit panel with an Active switch |
| Roles | Text list and a dense grid of ticks | Role cards with icon, active count and share of permissions. Choosing a role highlights its column and fades what it cannot do. Permission search; on phones, one role at a time as a list |
| Settings | Single long form | Three sections (institution, logo, sign-in security), each with an icon, explanation and its own save button |
| Audit trail | Plain table, alert after the check | Seal card that explains the chain and shows the check result (intact or altered, with the entry number). Filters for person, activity and dates, plus Clear. Rows show time, activity icon, person, type tag and entry number. Details show changes as old → new |
| Password | Three fields | Strength meter, live checklist matching the server rules, account card and short "good habits" tips. Forced first-time change shows a banner |
| 403 / 404 | Text on the page | Centred card with icon, code, plain explanation, "Go back" and "Open the dashboard". The standalone 404 shows the crest |

## Removed

The old `Table`, `Badge`, `ActivityCalendar` and `InstitutionMark` components were no longer used anywhere and have been deleted.

## Not done, or worth knowing

- **Sign-in, forgot password, reset password and setup:** left as they were, as asked. They still use the older form styles.
- **Password strength meter:** only a guide. The server stays the judge, and it also refuses common passwords and passwords that contain the person's name.
- **Bell and staff details:** the bell's items and the staff details activity come from data the API already gives. No backend change was made.
- **Demo data:** the screenshots use DEMO data from `api/cli/seed-demo.php`, which refuses to run in production. In the demo data, some staff show sign-ins while their account says "Not signed in yet". That comes from the seeded data, not the UI.
