# Deploying to InfinityFree

Site: **https://ahafo-nurnising.page.gd** · Database: **`if0_37486662_nursing_training`** on `sql206.infinityfree.com`

## Layout on the server

```
htdocs/
  index.html, assets/, logo.*, .htaccess    ← React app (from web/dist)
  api/
    index.php, routes.php, .htaccess        ← PHP API; .htaccess allows only index.php to run
    src/, config/, cli/, database/, storage/← blocked from direct web access (403)
    .env                                    ← production settings (from api/.env.production)
```

## One-time setup

1. In the InfinityFree control panel, turn on **free SSL** for the site and make sure `https://ahafo-nurnising.page.gd` opens.
2. `api/.env.production` (on your computer only; git-ignored) already holds the database details, `APP_URL` and a `SETUP_TOKEN`.

## Every deployment (one command)

One-time: copy `.env.ftp.example` to `.env.ftp` and fill in the FTP details from the control panel (*FTP Details*). `.env.ftp` is git-ignored.

```bash
bash scripts/deploy.sh              # build + upload; /setup stays switched off
bash scripts/deploy.sh --setup      # same, but /setup is switched on (install / new migrations)
bash scripts/deploy.sh --env-only   # upload only api/.env (use after --setup to switch /setup off)
```

The script builds the bundle and uploads each file. It checks every upload arrived whole, retries failures, and removes old build files from `htdocs/assets/`. It then deletes the local `deploy/` folder, which contains the production password. It stops with an error listing any file that would not upload.

Notes on InfinityFree's FTP server, found while testing:
- **FTP over TLS is broken there**: transfers above ~20 KB end as empty files. The script uses plain FTP, which is also what FileZilla uses for InfinityFree. `FTP_TLS=1` in `.env.ftp` turns TLS on if they fix it.
- A failed upload leaves an empty file that refuses to be overwritten. The script deletes it and retries.
- InfinityFree re-compresses uploaded JPEG/PNG images, so their size on the server differs. This is expected.

Manual alternative: `bash scripts/build-deploy.sh`, upload the contents of `deploy/htdocs/` with the File Manager or FileZilla, then delete `deploy/`.

## First install / applying new migrations

InfinityFree has no command line, so the database is prepared from the browser:

1. `bash scripts/deploy.sh --setup`
2. Open **https://ahafo-nurnising.page.gd/setup**
3. Paste the `SETUP_TOKEN` value from `api/.env.production`
4. Click **Prepare database** (runs any new migrations)
5. First install only: fill in **Create the administrator** with the real administrator's name, email and a strong password
6. `bash scripts/deploy.sh --env-only` switches `/setup` off again. With an empty token, every setup action is refused.

## After uploading: checks

1. **Health (browser):** `https://ahafo-nurnising.page.gd/api/health` → `"database":{"connected":true}`
2. **Webhook reachability (terminal, not a browser):**
   ```bash
   curl -i -X POST https://ahafo-nurnising.page.gd/api/probe/inbound
   ```
   - JSON with `"Inbound server-to-server request reached PHP."` → bank notifications can reach this host.
   - An HTML page mentioning `aes.js` / "requires Javascript" → InfinityFree blocks server-to-server requests (decision D1).
   - In the JSON, `client_ip_seen` should be **your** public IP, not an InfinityFree address. Login rate limiting depends on it.
3. **Secrets protected:** `https://ahafo-nurnising.page.gd/api/.env` and `/api/src/bootstrap.php` must return **403 Forbidden**.

The same bundle has been checked under Apache locally: secrets and source return 403, the API routes, and app pages load.

## Security notes

- The database password lives only in `api/.env.production` (local, git-ignored) and in `htdocs/api/.env` on the server.
- Never commit `.env*` files except `.env.example`.
- If the password is ever exposed, change it in the InfinityFree control panel and update both places.
