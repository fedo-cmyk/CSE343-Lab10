# CSE343 Web Development — Lab 10

**Name:** Fahd_khat (fedo-cmyk)  
**GitHub:** https://github.com/fedo-cmyk/CSE343-Lab10

**Live URLs (Railway, project `CSE343-Lab10`):**

- Backend: https://backend-production-56051c85.up.railway.app (health check: `/api/health`)
- Frontend: https://frontend-production-16d68b28.up.railway.app
- MongoDB: Railway database service on the same project (volume `mongodb-volume`)

Dockerizing an Express + MongoDB backend, running it with Docker Compose, deploying it on Railway (PaaS), and wiring up GitHub Actions CI so a deployment only happens when the tests pass.

## App structure

```
.
├── app.js              # Express app (exported for tests, no listen here)
├── server.js           # Reads PORT / MONGO_URI, connects MongoDB, listens on 0.0.0.0
├── models/Todo.js      # Mongoose Todo model
├── app.test.js         # Supertest + Jest tests (/api/health, todos)
├── Dockerfile          # node:22-alpine backend image
├── compose.yaml        # backend + mongo + frontend
├── railway.json        # Railway build settings (Dockerfile)
├── .github/workflows/ci.yml
└── client/             # React (Vite) frontend — bonus task
    ├── Dockerfile      # builds with Node, serves dist/ with nginx
    └── src/api.js      # uses VITE_API_URL
```

## Environment variables

No secrets or ports are hard-coded. Everything is read from `process.env`:

| Variable     | Local / Docker Compose              | Railway                                   |
| ------------ | ----------------------------------- | ----------------------------------------- |
| `PORT`       | `5000` (or injected by Railway)     | injected by Railway                       |
| `MONGO_URI`  | `mongodb://mongo:27017/lab10`       | `${{MongoDB.MONGO_URL}}` reference        |
| `CLIENT_URL` | `http://localhost:5173`             | public URL of the frontend service        |
| `VITE_API_URL` | empty (Vite proxy) / `http://localhost:5000` | public URL of the backend service |

Copy `.env.example` to `.env` for local runs. `.env` is in both `.gitignore` and `.dockerignore` — never commit it.

## Task 1 — Dockerize the backend and run it

```bash
docker --version
docker build -t first-time .
docker run -d -p 5000:5000 --name api first-time
docker ps
docker logs -f api
```

Then open http://localhost:5000/api/health — it should return:

```json
{ "status": "ok" }
```

`EXPOSE 5000` in the Dockerfile only documents the port. The app is reachable from the browser because of `-p 5000:5000` (host port → container port). Without a database the API still runs and keeps todos in memory; with `MONGO_URI` set it persists them in MongoDB.

Clean up:

```bash
docker stop api
docker rm api
docker rmi first-time
```

## Task 2 — MongoDB with Docker Compose

```bash
docker compose up --build
```

This starts three services: `mongo` (mongo:7 with a named volume and a healthcheck), `backend` (built from the Dockerfile, waits for MongoDB to be healthy), and `frontend`. The backend connects using `mongodb://mongo:27017/lab10` — inside Compose, `mongo` is the container hostname. Todos created in the UI survive a restart because of the `mongo-data` volume.

Useful commands: `docker compose ps`, `docker compose logs -f backend`, `docker compose down` (add `-v` to also delete the database volume).

## Task 3 — Environment variables

`server.js` uses `process.env.PORT || 5000` and `process.env.MONGO_URI`, and binds to `0.0.0.0`. Inside a container `localhost` means the container itself, so the Compose file points the backend at the `mongo` service instead of `localhost:27017`.

## Task 4 — Deploy on Railway

1. Push this repo to GitHub.
2. On railway.com: **New Project → Deploy from GitHub repo**, select this repo. Railway finds the `Dockerfile` at the root and builds the image.
3. **+ New → Database → MongoDB** on the project canvas.
4. On the backend service → **Variables**: add `MONGO_URI` with the reference value `${{MongoDB.MONGO_URL}}` (the name before the dot must match the database service name).
5. Backend service → **Settings → Networking → Generate Domain** to get a public `*.up.railway.app` URL.
6. Check the deployment with `GET /api/health` on the public URL, and read the Deploy Logs if anything fails.

This project (`CSE343-Lab10`) was deployed the same way via the Railway CLI (`railway up`) and then connected to this GitHub repo's `main` branch, so pushes autodeploy. One hiccup: the first generated domain pointed at port 5000 while Railway injected `PORT=8080`, which gave the classic "Application failed to respond" 502 — setting the `PORT=5000` variable on the backend service fixed it, and the public `/api/health` now returns `{"status":"ok"}` with todos persisted in the Railway MongoDB.

## Task 5 — Tests + GitHub Actions CI, Wait for CI

```bash
npm install --save-dev jest supertest
npm test
```

The server is split into `app.js` (builds and exports the Express app) and `server.js` (calls `listen`), so tests can import the app without starting a server.

`.github/workflows/ci.yml` runs on every push and pull request to `main`: checkout → setup Node 22 (npm cache) → `npm ci` → `npm test` → `docker build -t first-time .` as a build check. Watch the runs in the repo's **Actions** tab — green means every step passed.

To deploy only when CI passes: backend service → **Settings → Source → Wait for CI**. Railway then holds each deployment until the GitHub Actions workflows on that commit finish. The workflow must run on push to the same branch (`on: push: branches: [main]`), otherwise the option does not appear. Note: the **Wait for CI** flag only appears after the updated Railway GitHub App permissions are accepted on the GitHub account (Settings → Applications → Installed GitHub Apps → Railway App) — GitHub asks for an email verification code the first time, then the flag shows up in the backend's Settings.

## Task 6 — Break the test on purpose

A commit that makes `/api/health` return the wrong body turns the Actions run red, and with Wait for CI on, Railway skips deploying that commit. The next commit fixes the test and the run goes green again — both runs are visible in the Actions tab of this repo.

## Bonus — React frontend as a second Railway service

1. **+ New → GitHub Repo** from the same repo, with **Root Directory** set to `/client`.
2. Set `VITE_API_URL` to the backend's public URL **before** it builds (Vite bakes `VITE_*` variables in at build time).
3. Generate a domain for the frontend service, then set `CLIENT_URL` on the backend so CORS allows the frontend origin.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Build fails on Railway | Error in the Dockerfile | Run `docker build` locally first |
| "Application failed to respond" | Fixed port or binding to localhost | Use `process.env.PORT` and `0.0.0.0` |
| Cannot connect to MongoDB | `MONGO_URI` missing/misspelled | Check Variables and the reference variable |
| Works locally, not on Railway | Hard-coded localhost URLs | Move config into env variables |
| CORS error in the frontend | Backend does not allow the frontend domain | Set `CLIENT_URL` on the backend |
