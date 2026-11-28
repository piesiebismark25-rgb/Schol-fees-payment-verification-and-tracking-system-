# Deploying to InfinityFree

## Layout on the server

```
htdocs/
  index.html, assets/, logo.*, .htaccess    ← React app (from web/dist)
  api/
    index.php, .htaccess                    ← PHP API front controller
    src/, config/, database/, storage/      ← blocked from direct web access by api/.htaccess
    .env                                    ← production settings (from api/.env.production)
```

## One-time setup

1. In the InfinityFree control panel, the database is **`if0_37486662_nursing_training`** on `sql206.infinityfree.com`.
2. Set up free SSL for the site and make sure the site opens on `https://`.
3. Open `api/.env.production` (on your computer only; it is git-ignored) and set `APP_URL` to the real site address, e.g. `https://yourname.infinityfreeapp.com`.

## Every deployment

```bash
bash scripts/build-deploy.sh
```

Then upload the **contents** of `deploy/htdocs/` into `htdocs/` using the InfinityFree File Manager or an FTP client (e.g. FileZilla). The FTP details are in the control panel under *FTP Details*.

- Do not upload anything else from the repository.
- Delete `deploy/` after uploading. It contains the production password.
- Once migrations exist (Phase 1), import them in order through phpMyAdmin.

## After uploading: Phase 0 checks

Run these and record the results in `TRACKER.md` (Section 3):

1. **Health, in a browser:** open `https://<site>/api/health`. Expected: `"database":{"connected":true}`.
2. **Webhook reachability, from a terminal (not a browser):**
   ```bash
   curl -i -X POST https://<site>/api/probe/inbound
   ```
   - JSON reply `"Inbound server-to-server request reached PHP."` → bank webhooks can reach us.
   - HTML page mentioning `aes.js` / "This site requires Javascript" → InfinityFree blocks server-to-server requests, so **bank notifications cannot be received on this host** (decision D1).
3. **Secrets protected:** open `https://<site>/api/.env` and `https://<site>/api/src/bootstrap.php`. Both must return **403 Forbidden**.

## Security notes

- The database password lives only in `api/.env.production` (local, git-ignored) and in `htdocs/api/.env` on the server.
- Never commit `.env*` files except `.env.example`.
- If the password is ever exposed, change it in the InfinityFree control panel and update both places.
