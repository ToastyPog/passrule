# Passrule: going online

Layout:

```
web/      static front-end (the prototype page). Deploys to Vercel.
worker/   Cloudflare Worker API + D1 schema. Deploys to Cloudflare.
shared/   rules.js: the rule pool + daily generator, used by the Worker (and, in the next step, the page).
```

## What's built

- **Worker API** (`worker/src/index.js`), tested locally with `npm test` (in `worker/`):
  | Endpoint | What it does |
  |---|---|
  | `GET /api/health` | Server time and UTC day |
  | `POST /api/start` | Begins today's run. One per player per day (409 if repeated). Checks Turnstile if configured |
  | `POST /api/advance` | Submits the password for the current stage. Server re-checks every rule so far and the 60s deadline |
  | `GET /api/me` | Today's run state (none / active / won / lost) |
  | `POST /api/name` | Sets the display name after a win (once) |
  | `GET /api/board?day=&sort=&page=` | Leaderboard, 10 per page. Today's board is locked until you finish your own run; past days are open |
  | `POST /api/like` | One 🔥 per player per run, no self-likes |
- **Identity:** the page generates a random UUID, keeps it in `localStorage`, and sends it as the `X-Player` header.
- **Daily rules:** nothing is stored. The Worker regenerates them from the UTC date with `shared/rules.js`.

## Step 1: put the page online (Vercel)

1. Put this folder in a GitHub repo.
2. vercel.com: Add New Project, import the repo, set **Root Directory** to `web`. No build command needed.
3. Deploy. You get a `*.vercel.app` URL. (Hobby plan is non-commercial only; check Vercel's current terms before adding ads or payments.)

At this point the page works exactly like the prototype (mock leaderboard, local lockout).

## Step 2: back-end (Cloudflare)

Run from the `worker/` folder:

```bash
npm install --save-dev wrangler
npx wrangler login
npx wrangler d1 create passrule          # copy the printed database_id into wrangler.toml
npm run db:local                         # create tables in the local test DB
cp .dev.vars.example .dev.vars           # Turnstile test secret for local dev
npx wrangler dev                         # API at http://localhost:8787
```

Quick check: `curl http://localhost:8787/api/health`.

Then production:

```bash
npm run db:remote                        # create tables in the real D1 database
npx wrangler secret put TURNSTILE_SECRET # from Cloudflare dashboard > Turnstile
npx wrangler deploy
```

Edit `ALLOWED_ORIGINS` in `wrangler.toml` to include your Vercel URL (and later your real domain), then redeploy.

Note: `src/index.js` imports `../../shared/rules.js`. If wrangler refuses to bundle a file outside `worker/`, copy `shared/rules.js` into `worker/src/` and change the import path.

## Step 3 (next): wire the page to the API

The page still runs everything locally. Next we switch it to: Turnstile widget on Start, `/api/start` and `/api/advance` for the daily run, `/api/board` and `/api/like` for the leaderboard, and the image rule loading `/img/m64.jpg`.

## Known limits

- **One attempt per day is per browser identity.** Clearing storage makes a new player. Turnstile slows scripts but doesn't stop a determined person; real enforcement needs accounts (Google login).
- **Rules can be previewed.** The page will contain the generator, so someone could compute tomorrow's rules. If that matters, only ship the rules the server sends.
- **Profanity filter is an empty list** (`BLOCK` in `index.js`). Fill it in or use a library; matching names/passwords are hidden from boards.
- Put a Cloudflare rate-limiting rule on `/api/*` (dashboard > Security > WAF).
- The Mario screenshot is Nintendo's. Swap `web/img/m64.jpg` and its rule before a public launch.
