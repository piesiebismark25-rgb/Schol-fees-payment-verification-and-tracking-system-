# School Fees Payment Verification & Tracking System

Accounts-office system for a Ghanaian nursing training college. It handles billing, payment verification, receipts, bank reconciliation and student fee statements. Amounts are in GHS.

> **Status: rebuild in progress.** The system is being rebuilt from scratch in phases.
> Progress, decisions and open questions are tracked in **[TRACKER.md](TRACKER.md)**.
> The original Node/MongoDB version is archived under the git tag `legacy-node-v1`.

## Stack

| Part | Technology | Folder |
| :-- | :-- | :-- |
| API | PHP 8.2, plain PHP + PDO (no framework) | [`api/`](api/) |
| Database | MySQL / MariaDB | [`api/database/`](api/database/) |
| Web app | React 19 + Vite + TypeScript + Tailwind CSS | [`web/`](web/) |
| Hosting | InfinityFree (development/demo) | see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |

## Documentation

- [docs/SETUP.md](docs/SETUP.md): run it on your own computer
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): upload to InfinityFree
- [docs/requirements/](docs/requirements/): the original requirements document

## Data policy

Production uses **real college data only**. Fictional demo data lives only in `api/database/seeds/dev/`, is labelled `DEMO`, and is never loaded in production.
