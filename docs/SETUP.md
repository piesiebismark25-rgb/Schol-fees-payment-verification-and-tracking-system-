# Local development setup (Windows)

The InfinityFree database **cannot be reached from your computer**: its hostname only resolves inside InfinityFree. Local development therefore uses the MariaDB that comes with XAMPP.

## Requirements

- XAMPP (PHP 8.2 + MariaDB), installed at `C:\xampp`
- Node.js 20+ (only used to build the web app; it is not used on the server)
- Git Bash

All commands below are for Git Bash, run from the repository root unless stated otherwise.

## 1. Database

1. Open the XAMPP Control Panel and start **MySQL**.
2. Create the database (once):
   ```bash
   /c/xampp/mysql/bin/mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS nursing_training CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   ```

## 2. API configuration

```bash
cp api/.env.example api/.env
/c/xampp/php/php.exe -r "echo bin2hex(random_bytes(32));"   # paste the output into APP_KEY
```

The default values in `.env.example` already match a standard XAMPP install (user `root`, no password).

## 3. Create the tables and the first administrator

```bash
cd api
/c/xampp/php/php.exe cli/migrate.php                              # apply database/migrations/*.sql
/c/xampp/php/php.exe cli/create-admin.php "Your Name" you@example.com
# type the password, then press Enter
```

You can also use the browser installer at http://localhost:5173/setup (it needs `SETUP_TOKEN` in `api/.env`).

## 4. Run (two terminals)

```bash
# Terminal 1: API on http://127.0.0.1:8000
cd api
/c/xampp/php/php.exe -S 127.0.0.1:8000 index.php
```

```bash
# Terminal 2: web app on http://localhost:5173 (forwards /api to the PHP server)
cd web
npm install
npm run dev
```

Open http://localhost:5173 and sign in.

## Tests

```bash
cd api
/c/xampp/php/php.exe tests/run.php            # all tests
/c/xampp/php/php.exe tests/run.php lockout    # only tests whose name contains "lockout"
```

The runner creates its own database, `nursing_training_test`, and drops it again on the next run. It never touches `nursing_training`.

```bash
cd web && npm run build      # type-check + production build of the web app
```

## Useful commands

| Command (from `api/`) | What it does |
| :-- | :-- |
| `php cli/migrate.php --status` | List migrations not yet applied |
| `php cli/verify-audit.php` | Check that no audit-trail entry has been altered or deleted |
