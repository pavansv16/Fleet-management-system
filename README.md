# Task 12 — Fleet Management serverless: changed files

These are the only code changes for Task 12, prepared against your
`pavansv16/Fleet-management-system` repo and the trainer doc.
Everything else in the doc is AWS console work — no other code changes.

## The 4 files and where they go

| File in this zip | Goes to (in repo) | New or replace |
|---|---|---|
| `amplify.yml` | `amplify.yml` (repo root) | NEW |
| `backend/lambda.js` | `backend/lambda.js` | NEW |
| `backend/config/db.config.js` | `backend/config/db.config.js` | REPLACE |
| `backend/utils/hashPassword.js` | `backend/utils/hashPassword.js` | REPLACE |

What each change does:

- **backend/lambda.js** — Lambda entry point. Wraps the existing Express
  app (`app.js`) with `serverless-http`. `server.js` is not imported, so
  Socket.IO and the background timers do not run in Lambda (doc section 10).
- **backend/config/db.config.js** — same Atlas connection from
  `MONGODB_URI`, but now: reuses the connection on warm Lambda invocations,
  throws errors instead of `process.exit(1)`, and fails fast (10s) if Atlas
  is unreachable. The old `dns.setServers(...)` block is removed — AWS's
  resolver handles Atlas SRV records, and forcing public DNS in Lambda is
  an unnecessary risk.
- **backend/utils/hashPassword.js** — one line: `bcrypt` → `bcryptjs`.
  bcrypt is a native module; a zip built on CentOS may not load on Lambda's
  Amazon Linux (doc section 17 warning). bcryptjs is pure JavaScript,
  already in your dependencies, and existing password hashes still verify.
- **amplify.yml** — Amplify monorepo build config (doc section 24):
  app root `frontend`, `npm ci`, `npm run build`, publish `dist`.

## Steps on the CentOS VM (doc sections 5–9, 14–17, 26)

```bash
mkdir -p /opt/task12
cd /opt/task12
git clone https://github.com/pavansv16/Fleet-management-system.git
cd Fleet-management-system
git checkout -b task12-serverless
```

Copy the 4 files from this zip into the repo at the paths in the table
above (replace the 2 existing files). Then install the one new package:

```bash
cd backend
npm install serverless-http
cd ..
```

This updates `backend/package.json` and `backend/package-lock.json` —
those changes get committed too.

Local test (doc sections 15–16): backend `npm run dev`, then
`curl -i http://localhost:5000/health`. Frontend `npm ci && npm run build`
inside `frontend/` and check `dist/` exists.

## Lambda zip (doc section 17)

```bash
mkdir -p /opt/task12/lambda-package
cd /opt/task12/Fleet-management-system/backend
cp lambda.js app.js package.json package-lock.json /opt/task12/lambda-package/
cp -r config controllers middleware models repositories routes services utils validations /opt/task12/lambda-package/
cd /opt/task12/lambda-package
npm ci --omit=dev
zip -r ../fleet-lambda.zip .
unzip -l /opt/task12/fleet-lambda.zip | head -40
```

Check `lambda.js` is at the zip root. Do NOT put in the zip: `.env`,
`service-account.json` (Firebase secret — push notifications are simply
simulated without it), `tests/`, `scripts/`, `node_modules` from your dev
install (the `npm ci --omit=dev` above creates the right one).

## AWS console order (doc sections 18–28)

1. **Atlas**: Network Access → add `0.0.0.0/0` (Lambda has no fixed IP).
2. **Lambda** (ap-south-1): create `fleet-api-lambda`, Node.js 22.x,
   x86_64, handler `lambda.handler`, upload `fleet-lambda.zip`,
   memory 1024 MB, timeout 30s.
3. **Lambda env vars**: `MONGODB_URI`, `JWT_SECRET`,
   `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`,
   `CLIENT_URL` (your Amplify URL — fill in after step 6, then update),
   `NODE_ENV=production`.
4. **Lambda test** with the doc's `/health` event (section 20). Fix any
   error from CloudWatch logs before continuing.
5. **API Gateway HTTP API** `fleet-management-http-api`: Lambda
   integration, routes `ANY /{proxy+}` and `ANY /`, `$default` stage.
   Copy the invoke URL. Test:
   `curl -i https://<api-id>.execute-api.ap-south-1.amazonaws.com/health`
6. **Push branch, then Amplify**: commit + push `task12-serverless`
   (check no `.env`, no `node_modules` in the commit), create Amplify app
   from GitHub, branch `task12-serverless`, monorepo app root `frontend`.
7. **Amplify env var**: `VITE_API_BASE_URL` =
   `https://<api-id>.execute-api.ap-south-1.amazonaws.com/api`
   — WITH `/api` at the end. The doc's example omits it, but the Fleet
   frontend code expects it (its fallback is `http://localhost:5000/api`).
   Without `/api`, every API call returns 404.
8. **CORS both places**: API Gateway CORS allowed origin = Amplify URL;
   Lambda `CLIENT_URL` = same Amplify URL. Redeploy Amplify after setting
   the env var (Vite bakes it in at build time).
9. **Final test** (doc section 28): open Amplify URL, login, check
   Network tab shows requests to API Gateway, create/update data and
   confirm the record in Atlas.

## Known limits of this deployment (say these if asked)

- Socket.IO realtime (live notifications, chat, calls) does not run in
  Lambda — doc section 10. The app works; realtime events just don't push.
- Background timers (15-minute trip reminders, subscription expiry) do
  not run — they would move to EventBridge Scheduler + a scheduled Lambda.
- Firebase push notifications are simulated unless a service account is
  provided securely; never commit `service-account.json` to GitHub.

## One-liners for the trainer

- "The app was already split into app.js and server.js, so Lambda wraps
  app.js with serverless-http; Socket.IO and timers stay in server.js and
  don't run in Lambda."
- "The database connection is cached and reused across warm Lambda
  invocations, and errors are thrown, never process.exit."
- "We switched bcrypt to bcryptjs so the Lambda zip has no native module
  that could mismatch Lambda's Amazon Linux."
- "Frontend on Amplify, API Gateway in front of Lambda, Atlas for data —
  no EC2 anywhere."
