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
