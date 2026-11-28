# API reference

Base path: `/api`. Requests and responses are JSON. Every response has `success: true|false`; errors also carry `message`, and may carry `code` and `errors` (per-field messages).

## Conventions

| Topic | Rule |
| :-- | :-- |
| Authentication | Session cookie (HttpOnly, SameSite=Lax, Secure on HTTPS). Same-origin only; there is no token-based access. |
| CSRF | Every `POST`/`PUT`/`DELETE` must send `X-CSRF-Token`. Get the token from `GET /auth/csrf`. Login and password change return a new one. A cross-site `Origin` header is refused. |
| Money | Integer **pesewas** (`125050` = GH₵ 1,250.50). |
| Times | UTC, `YYYY-MM-DD HH:MM:SS`. The web app displays Africa/Accra. |
| Sessions | End after 30 minutes idle or 8 hours total (configurable in settings). |

### Status codes

| Code | Meaning | `code` field |
| :-- | :-- | :-- |
| 401 | Not signed in / session expired | `unauthenticated`, `invalid_credentials` |
| 403 | Signed in but not allowed; account deactivated; password change pending | `forbidden`, `account_inactive`, `password_change_required` |
| 419 | CSRF token missing or stale; fetch a new one and retry | `csrf_mismatch` |
| 422 | Validation failed; see `errors` | — |
| 429 | Too many attempts; see `Retry-After` header | `too_many_attempts` |

## System

| Method | Path | Access | Description |
| :-- | :-- | :-- | :-- |
| GET | `/health` | public | Database connectivity |
| GET | `/institution` | public | Name and logo for the sign-in page |
| POST | `/probe/inbound` | public | Temporary hosting check (removed in Phase 8) |

## Setup (browser installer)

All `POST`s need header `X-Setup-Token` matching `SETUP_TOKEN` in `.env`. Disabled when that value is empty.

| Method | Path | Description |
| :-- | :-- | :-- |
| GET | `/setup/status` | `{ setup_enabled, pending_migrations, has_users }` |
| POST | `/setup/migrate` | Apply pending migrations → `{ applied: [...] }` |
| POST | `/setup/admin` | `{ full_name, email, password }`. Creates the first super administrator; only while no users exist |

## Authentication

| Method | Path | Access | Body | Notes |
| :-- | :-- | :-- | :-- | :-- |
| GET | `/auth/csrf` | public | — | `{ csrf_token }` |
| POST | `/auth/login` | public | `{ identifier, password }` | Returns `{ user, csrf_token }`. 5 failures in 15 min locks the identifier (also for unknown identifiers) |
| POST | `/auth/logout` | signed in | — | |
| GET | `/auth/me` | signed in | — | `{ user, csrf_token }` |
| POST | `/auth/change-password` | signed in | `{ current_password, new_password }` | Clears `must_change_password` |
| POST | `/auth/forgot-password` | public | `{ identifier }` | Same reply whether or not the account exists; queues a request for the administrator |
| POST | `/auth/reset-password` | public | `{ token, new_password }` | One-time token, 24 h validity, issued by an administrator (Phase 2) |

## Staff accounts (Phase 2)

List endpoints return `{ <items>, meta: { page, per_page, total, pages } }`; pass `?page=&per_page=` (max 100).

| Method | Path | Permission | Notes |
| :-- | :-- | :-- | :-- |
| GET | `/users?search=&role=&status=` | users.view | Staff only (students are managed from student records) |
| POST | `/users` | users.manage | `{ full_name, email, phone?, role }` → `201 { user, setup_link }`. The account gets a random unusable password; `setup_link` is a one-time 24 h link for the person to choose their own |
| GET | `/users/{id}` | users.view | |
| PUT | `/users/{id}` | users.manage | Cannot change your own role; cannot demote the last active Super Administrator |
| POST | `/users/{id}/status` | users.manage | `{ status: active\|inactive }`. Cannot deactivate yourself or the last Super Administrator. Deactivation ends their session immediately |
| POST | `/users/{id}/reset-link` | users.manage | New one-time link; earlier links stop working; resolves pending requests |
| GET | `/password-reset-requests` | users.manage | Pending "forgot password" requests |
| POST | `/password-reset-requests/{id}/dismiss` | users.manage | |
| GET | `/roles` | roles.view | Roles, active user counts and the permission matrix (read-only) |

## Academic structure (Phase 2)

Records are never deleted; set `is_active: false` (or close a year). Unique codes give `422` with a field error.

| Method | Path | Permission | Body |
| :-- | :-- | :-- | :-- |
| GET | `/academic` | academic.view | Returns departments, programmes, levels, academic years with semesters |
| POST / PUT | `/academic/departments[/{id}]` | academic.manage | `{ code, name, description?, is_active? }` |
| POST / PUT | `/academic/programmes[/{id}]` | academic.manage | `{ department_id, code, name, award, duration_years, is_active? }` |
| POST / PUT | `/academic/levels[/{id}]` | academic.manage | `{ code: 100…900 in hundreds, name?, is_active? }` |
| POST / PUT | `/academic/years[/{id}]` | academic.manage | `{ name: "2025/2026", starts_on, ends_on, status? }`. The current year cannot be closed |
| POST / PUT | `/academic/semesters[/{id}]` | academic.manage | `{ academic_year_id, sequence: 1-3, name, starts_on, ends_on }` (dates within the year) |
| POST | `/academic/semesters/{id}/make-current` | academic.manage | Makes this semester and its year the only current period (enforced by unique keys) |

## Settings (Phase 2)

| Method | Path | Permission | Notes |
| :-- | :-- | :-- | :-- |
| GET | `/settings` | settings.view | Institution details, logo URL, security settings |
| PUT | `/settings/institution` | settings.manage | `{ name, short_name?, motto?, address?, phone?, email? }` |
| PUT | `/settings/security` | settings.manage | `{ session_idle_minutes 5-240, session_absolute_hours 1-24, lockout_threshold 3-20, lockout_minutes 5-1440 }` |
| POST | `/settings/logo` | settings.manage | multipart `logo`: PNG/JPEG/WebP, ≤ 1 MB, 64–4000 px. Checked by file content, not name |
| GET | `/institution/logo` | public | Serves the uploaded logo |

## Audit trail (Phase 2)

| Method | Path | Permission | Notes |
| :-- | :-- | :-- | :-- |
| GET | `/audit-logs?action=&actor=&from=&to=&entity_type=&entity_id=` | audit.view | `action=user` matches every `user.*` action; `action=user.created` matches exactly. Newest first |
| POST | `/audit-logs/verify` | audit.view | Re-checks the whole hash chain → `{ intact, first_broken_id, entries_checked }`. The check itself is audited |

### User object

```json
{
  "id": 1,
  "full_name": "Ama Owusu",
  "email": "ama.owusu@college.edu.gh",
  "phone": null,
  "status": "active",
  "role": { "slug": "accounts_officer", "name": "Accounts Officer", "is_staff": true },
  "permissions": ["dashboard.view", "payments.record", "payments.verify", "..."],
  "must_change_password": false,
  "last_login_at": "2026-11-28 16:56:02"
}
```

Roles and their default permissions are defined in [`api/database/migrations/002_roles_permissions.sql`](../api/database/migrations/002_roles_permissions.sql).
