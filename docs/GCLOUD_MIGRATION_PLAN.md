# isAGIhere — GCloud Migration + v2 Deploy Plan
Last updated: 2026-04-29

This doc is the single source of truth for migrating from Replit to Google Cloud and
getting all three v2 features (YouTube Interview Monitor, AI YouTube Channels, MY AI Journey)
live in production.

---

## What is running where (current state as of 2026-04-29)

| Thing | Status | Notes |
|---|---|---|
| API server + frontend | ✅ Live on Cloud Run (us-west1) | https://isagihere-994053733429.us-west1.run.app |
| Database | ✅ Cloud SQL PostgreSQL (us-west1) | Public IP: 34.105.114.40, instance: isagihere:us-west1:isagihere-db |
| AI summaries | ✅ Gemini 2.0 Flash via Vertex AI | Application Default Credentials — no API key needed |
| v2 schema | ✅ Pushed to Cloud SQL | journey_*, interviews, people/source columns all live |
| Feed + interview auto-refresh | ✅ Runs on startup + every 15 min | Built into server process (index.ts) |
| Codegen (typed API client) | ✅ Done | Ran 2026-04-25 |
| Replit | ❌ Dead — credits expired | DNS still points there — fix in Phase 5 |
| isagihere.wiki DNS | ⏳ Still pointing to Replit | Do Phase 5 now |
| VITE_CLERK_PROXY_URL | ⏳ Not yet set to custom domain | Do after DNS is live |

---

## External services (staying external, no action needed)

| Service | Why | Cost |
|---|---|---|
| Clerk (auth) | Replacing = weeks of refactor | Free up to 10K MAU |
| Resend (email) | No GCP-native equivalent | Free up to 3K emails/month |

---

## Lessons learned during migration (important for future deploys)

### Docker build on Apple Silicon (M-series Mac)
**Problem**: `@rollup/rollup-linux-x64-musl` missing when building Alpine image on macOS ARM64.
pnpm lockfile only includes macOS native binaries.

**Solution adopted**: Build the frontend (`ai-hub`) on the Mac before running `docker build`,
so Docker only compiles the api-server (pure TypeScript, no native binaries).
The `deploy.sh` wrapper script does this automatically:
```bash
bash deploy.sh   # builds frontend locally, then runs deploy-gcp.sh
```

**Do NOT**: Try to fix with `--frozen-lockfile` removal, `supportedArchitectures` in package.json,
or `--platform linux/amd64`. These approaches failed or caused other issues.

### `--set-env-vars` format in gcloud
Must be a single quoted string, not multi-line with backslash continuation:
```bash
# CORRECT:
--set-env-vars "KEY1=val1,KEY2=val2,KEY3=val3"

# WRONG (each line becomes a separate unrecognized argument):
--set-env-vars \
  KEY1=val1,\
  KEY2=val2
```

### Express 5 + path-to-regexp v8 wildcard routes
Express 5 no longer accepts `/*` as a wildcard. Use `/{*path}` instead:
```typescript
// WRONG:  app.get("/*", handler)
// CORRECT: app.get("/{*path}", handler)
```
File: `artifacts/api-server/src/app.ts`

### Cloud Run domain-mappings command
`gcloud run domain-mappings` does NOT accept `--region` flag — it uses the configured region:
```bash
# CORRECT:
gcloud run domain-mappings create --service=isagihere --domain=isagihere.wiki

# WRONG:
gcloud run domain-mappings create --service=isagihere --domain=isagihere.wiki --region=us-west1
```

### Cloud Run env vars needed (both Clerk keys required)
Cloud Run needs BOTH `CLERK_SECRET_KEY` AND `CLERK_PUBLISHABLE_KEY`.
The api-server's Clerk middleware crashes at startup if `CLERK_PUBLISHABLE_KEY` is missing.

### Cloud SQL IAM — two roles required
The Cloud Run service account (`994053733429-compute@developer.gserviceaccount.com`) needs:
- `roles/cloudsql.client` — to connect via Auth Proxy
- `roles/aiplatform.user` — to call Vertex AI / Gemini

### Feed refresh is not automatic via Cloud Scheduler
The server now calls `refreshFeeds()` on startup and every 15 minutes via `setInterval`.
Cloud Run scales to zero when idle — when it wakes up, the first request triggers a new
instance which immediately refreshes feeds. This is good enough for current traffic levels.
If higher freshness is needed later, set up Cloud Scheduler to ping `/api/feed/refresh`.

### `dist/` is gitignored
`artifacts/ai-hub/dist/` is in `.gitignore`. The `deploy.sh` script builds it locally
before `docker build` runs, so Docker picks it up via `COPY . .` (dist is not in `.dockerignore`).
**Never commit dist to git** — always build fresh before deploying.

---

## GCP infrastructure details

| Resource | Value |
|---|---|
| Project ID | `isagihere` |
| Project Number | `994053733429` |
| Region | `us-west1` |
| Cloud Run service | `isagihere` |
| Cloud Run URL | `https://isagihere-994053733429.us-west1.run.app` |
| Artifact Registry | `us-west1-docker.pkg.dev/isagihere/isagihere-repo/isagihere` |
| Cloud SQL instance | `isagihere:us-west1:isagihere-db` |
| Cloud SQL public IP | `34.105.114.40` |
| Cloud SQL user | `isagihere_app` |
| Service account | `994053733429-compute@developer.gserviceaccount.com` |

---

## How to deploy (ongoing)

```bash
# From repo root — builds frontend on Mac, then builds+pushes Docker image, then deploys
bash deploy.sh
```

That's it. `deploy.sh` is the single entry point for all future deploys.

`.env.local` must exist and be filled — it's the source of all secrets. Never commit it.

---

## Phase 5 — DNS cutover (NEXT STEP)

`isagihere.wiki` still points to Replit. Do this now:

### Step 1 — Create Cloud Run domain mapping
```bash
gcloud run domain-mappings create --service=isagihere --domain=isagihere.wiki
```
This outputs DNS records (A or CNAME). Note them down.

### Step 2 — Update DNS at your registrar
Add the records from Step 1 at wherever `isagihere.wiki` is registered.
SSL provisions automatically after DNS propagates (10–30 min).

### Step 3 — Update Clerk proxy URL and redeploy
In `.env.local`, set:
```
VITE_CLERK_PROXY_URL=https://isagihere.wiki/__clerk
```
Then redeploy:
```bash
bash deploy.sh
```

### Step 4 — Verify
```bash
curl https://isagihere.wiki/api/healthz
# Expected: {"status":"ok"}
```

---

## Phase 6 — Post-cutover validation

Open these pages in browser and confirm they load:
- `/` — home page, PEOPLE section populated (feeds auto-refresh on startup)
- `/interviews` — interview cards with AI summaries
- `/sources` — YOUTUBE tab shows channel cards
- `/my-journey` — profile editor + frontier model review section
- `/people` — people grid with HOT_WEEK badges

---

## Phase 7 — Decommission Replit

After validating everything works on the custom domain:
1. Cancel Replit subscription
2. Update any GitHub Actions / webhooks that referenced Replit URLs
3. Keep `.env.local` backed up (it has all production secrets)

---

## Open issues

| # | Issue | Status |
|---|---|---|
| 1 | Lex Fridman seed source may have wrong channel ID (`UCnM5iMKiSJVDEFOBYRqf50g` vs confirmed `UCSHZKyawb77ixDdsGog4iWA`) | Low priority — fetcher returns 0 results, not a crash |
| 2 | No `VITE_CLERK_PROXY_URL` set yet | Fix in Phase 5 Step 3 |
| 3 | No Cloud Scheduler set up | Low priority — server self-refreshes every 15 min |
