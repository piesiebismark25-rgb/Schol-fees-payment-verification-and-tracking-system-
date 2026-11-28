# Local development setup (Windows)

The InfinityFree database **cannot be reached from your computer**: its hostname only resolves inside InfinityFree. Local development therefore uses the MariaDB that comes with XAMPP.

## Requirements

- XAMPP (PHP 8.2 + MariaDB), installed at `C:\xampp`
- Node.js 20+ (only used to build the web app; it is not used on the server)
- Git Bash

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

## 3. Run (two terminals)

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

Open http://localhost:5173. The system-check page should show **API: Reachable** and **Database: Connected**.

## Checks

```bash
curl http://127.0.0.1:8000/api/health     # {"success":true,"status":"healthy",...}
cd web && npm run build                   # type-check + production build
```
