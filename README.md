# GainOS

A weight-gain and fitness platform. It tracks weight, calories, protein, meals, workouts and food spending against targets calculated from each user's profile.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components, Partial Prerendering), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui (Radix base), Lucide |
| Data | PostgreSQL, Prisma 7 (`@prisma/adapter-pg`) |
| Auth | Auth.js v5 (`next-auth@5` beta), Credentials provider, JWT sessions, bcrypt |
| Forms | React Hook Form + Zod 4 (the same schemas run on client and server) |
| Charts | Recharts |
| AI | OpenAI API (server-side only) |
| Tests | Vitest (unit + integration), Playwright (e2e) |

## Getting started

Requires Node 22+.

```bash
npm install
cp .env.example .env        # then fill in values, see below
npm run db:dev              # optional: local Postgres via `prisma dev` (no Docker needed)
npm run db:migrate          # apply migrations
npm run db:seed             # catalogue foods/exercises + demo account
npm run dev
```

With `npm run db:dev`, run `npx prisma dev ls` to get the connection string. Put it in `DATABASE_URL`. The shadow database is the same URL on the next port; put that in `SHADOW_DATABASE_URL`.

### Demo account

`npm run db:seed` creates `demo@gainos.app` with password `GainOS-demo-2026` (override with `DEMO_PASSWORD`). Its profile defaults are age 25, 175 cm, 52 kg, target 60 kg, India, INR. All of them are editable in Settings. The seed doesn't create a demo account in production unless `SEED_DEMO=true`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AUTH_SECRET` | Yes | Signs session tokens. Generate with `npx auth secret` |
| `AUTH_TRUST_HOST` | Off Vercel | Set to `true` when self-hosting |
| `OPENAI_API_KEY` | For AI Coach | Server-side only |
| `OPENAI_MODEL` | No | Defaults to `gpt-4.1-mini` |
| `AI_RATE_LIMIT_PER_HOUR` | No | AI Coach messages per user per hour (default 30) |
| `SHADOW_DATABASE_URL` | Local `prisma dev` only | Separate shadow DB for `migrate dev` |
| `DATABASE_POOL_MAX` | Local `prisma dev`: set to `1` | Caps the Postgres pool. `prisma dev` accepts one connection at a time; leave unset for managed Postgres. The test runners set it to 1 automatically. |
| `DEMO_PASSWORD` | No | Password for the seeded demo account |

No variable has a `NEXT_PUBLIC_` prefix, so none of them reach the browser bundle.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | `prisma generate` + production build |
| `npm run typecheck` | Route type generation + `tsc` |
| `npm run lint` | ESLint |
| `npm test` | Unit + integration tests (integration needs the database) |
| `npm run test:e2e` | Playwright against a production build (`npm run build` first) |
| `npm run test:cleanup` | Delete accounts created by tests (`@test.gainos.local`) |
| `npm run db:migrate` / `db:deploy` | Migrations in development / production |
| `npm run db:seed` | Seed catalogue data and the demo account |
| `npm run icons` | Re-render the PWA and Apple touch icons from the brand mark |

## Architecture

```text
prisma/                 schema, migrations (incl. CHECK constraints), seed + seed data
src/
  proxy.ts              optimistic route gating (cookie only, no DB)
  auth.ts               Auth.js config
  app/
    (auth)/             login, register
    onboarding/         first-run profile setup
    (app)/              authenticated shell: sidebar + top bar, one folder per module
    api/                route handlers
  actions/              Server Actions: validate -> authorize -> call a service
  components/           ui/ (shadcn), layout/, shared/, dashboard/, charts/, <module>/
  lib/
    auth/dal.ts         Data Access Layer: the only path from a request to a user id
    services/           business logic and DB access, always scoped by userId
    validations/        Zod schemas shared by forms and actions
    config/             formula constants and option lists
    db/prisma.ts        Prisma client
    dates.ts            timezone-aware calendar-day helpers
  hooks/  types/
tests/unit/             pure logic
tests/integration/      services against a real database
e2e/                    Playwright
```

### Security model

- `src/proxy.ts` only decodes the session cookie to redirect early. It is not the security boundary.
- Every page calls `requireUser()` / `requireOnboardedUser()`. Every Server Action calls `assertUserId()`. Services take that `userId` and filter every query by it. No action accepts a user id from the client.
- Inputs are validated with Zod in the action. The database enforces the same ranges with CHECK constraints (`prisma/migrations/*_check_constraints`).
- Passwords are hashed with bcrypt at cost 12. Login runs a dummy comparison for unknown emails, so response time doesn't reveal which emails are registered.
- Post-login redirects only accept same-origin relative paths.

### Nutrition and food logging

- Foods store values per 100 g, per 100 ml, per piece or per serving (`basis`), plus a usual portion. Entries can be logged in g/ml, pieces or servings where the basis allows it (`lib/services/nutrition-calc.ts`).
- The server computes each entry's nutrition from the stored food and saves a snapshot. The browser preview uses the same function but is never trusted.
- Custom foods are visible only to their owner, never marked verified, and archived instead of deleted so past entries stay intact.
- Food search is `GET /api/foods` (authenticated, user-scoped, paginated) for the add-food dialog; the Nutrition page queries on the server from URL parameters.

### Weight and workouts

- Weight trend is a least-squares fit over the last 28 days and needs 4+ weigh-ins spanning 10+ days. The target date projects that rate forward and is hidden when the trend is flat or falling.
- Workouts store exercises in order with numbered sets. Editing a workout replaces its exercises and sets. Plans are templates; deleting one keeps the workouts logged from it.
- Personal records come from logged sets: heaviest set, best estimated 1RM (Epley, sets of 12 reps or fewer) and most reps for bodyweight work.
- Custom foods and exercises are private to their owner.

### Deleting accounts

Use `deleteUsersAndData` in `src/lib/db/delete-users.ts`, not `prisma.user.delete`. Diary entries and workout rows reference foods and exercises with `NO ACTION`, and Postgres checks that mid-cascade, so a user who logged their own custom exercise can't be removed by a plain cascade. The helper deletes the referencing rows first, in one transaction.

### Data rules

- Day-level records (weight, meals, workouts) use Postgres `DATE` and the user's timezone, so "today" is the user's local date.
- Food entries store a snapshot of their computed nutrition. Editing a food later doesn't rewrite logged history.
- Seed foods and exercises have `userId = null` and `isSeed = true`. They're shared catalogue data, kept apart from user records. Seed foods are stored with `verified = false` and a `source`.
- The app never fabricates measurements. Onboarding records the weight the user entered as today's entry. Everything else starts empty.
- Weekly weight change needs two weigh-ins 4-14 days apart and is shown as a per-week rate. With less data the Overview says so instead of estimating.
- Overview recommendations are rule-based (`lib/services/next-steps.ts`) and use only the user's own records until the AI Coach lands.

### Theming

Light, dark and system themes. Colours are CSS variables in `src/app/globals.css` (`:root` and `.dark`), so components and charts use tokens, not fixed colours. A small inline script in the root layout applies the saved choice (`localStorage["gainos-theme"]`) before first paint, so there is no flash of the wrong theme. The toggle sits in the top bar, the auth pages and onboarding.

### Daily target formula

`src/lib/services/targets.ts`, constants in `src/lib/config/nutrition.ts`:

- BMR: Mifflin-St Jeor. When gender isn't given, it uses the midpoint of the male and female constants.
- Calories = BMR x activity multiplier + surplus (default 400 kcal, user-configurable 0-1000)
- Protein = g/kg (default 1.8, configurable 0.8-3.0) x current weight
- Fat = 25% of calories. Carbs = the remainder.
- Users can switch to manual targets in Settings. Profile edits then leave those targets alone.

## Installable app (PWA)

GainOS installs to a phone home screen or desktop as a standalone app.

| Piece | File |
| --- | --- |
| Web app manifest (name, colours, icons, shortcuts to Diary, Weight and Workouts) | `src/app/manifest.ts` |
| Icons, including a maskable one for Android | `public/icons/`, `src/app/apple-icon.png` (from `npm run icons`) |
| Service worker | `public/sw.js`, registered by `src/components/layout/service-worker-register.tsx` |
| Offline page | `public/offline.html` |
| "Install app" button in the top bar and on sign-in pages | `src/components/layout/install-app-button.tsx`, `src/lib/pwa-install.ts` |

The button shows only when installing is possible: in Chrome and Edge it opens the browser's install dialog, and on
iPhone and iPad it explains Share, then Add to Home Screen. It hides once the app is installed. Firefox on desktop has
no install support, so the button stays hidden there.

The service worker caches only hashed build assets and the offline page. Pages, server actions and `/api` responses
always go to the network and are never stored, so a shared device keeps no one's meals, weight or spending. Without a
connection, a page load shows the offline page; nothing is queued for later. The worker is registered in production
builds only (`npm run build && npm start`); `next dev` skips it. Installing needs HTTPS, which Vercel provides;
`localhost` also counts as secure. On iOS, use Share, then Add to Home Screen. Bump `VERSION` in `public/sw.js` when
its caching rules change.

## Sharing the project as scripts

`npm run share` packs the repository into copy-paste setup scripts in `gainos-share/` (ignored by git), so someone can
recreate GainOS on another machine without git or a file transfer:

| File | Use |
| --- | --- |
| `gainos-setup.mjs` | One Node script with the whole project, for a new machine |
| `gainos-setup.sh` / `.ps1` | The same for Bash or PowerShell, no Node needed |
| `gainos-update.mjs` | Applies this version onto an existing copy (`--dry-run`, `--keep`, `--no-install`) |
| `parts/gainos-part-N-of-M.mjs` | The Node script split into ~90 KB pieces for paste tools with a size limit |
| `HOW-TO-SETUP.md` | Instructions for the person receiving them |

Packed: everything except `.gitignore` matches, `node_modules`, `.next`, `.claude` and files that may hold secrets
(`.env` and similar are never included; `.env.example` is). Every file is SHA-256 checked after it is written. The
engine in `scripts/share/pack/` is adapted from Code Hub's Project to Script tool. When a release removes a file, add
its old path to `OBSOLETE` in `scripts/share/index.ts` so the update script deletes it on older copies. Re-run
`npm run share` after changes; the scripts are snapshots.

## Deployment (Vercel)

1. Provision Postgres (Neon, Supabase, RDS, ...) and set `DATABASE_URL`, `AUTH_SECRET`, `OPENAI_API_KEY`.
2. Build command: `npm run build`. Run `npm run db:deploy` as a release step, or once from CI before the first deploy.
3. Optionally run `npm run db:seed` once to load the food and exercise catalogue.

## Disclaimer

GainOS gives general fitness and nutrition information. It doesn't diagnose conditions or replace advice from a doctor or registered dietitian.
