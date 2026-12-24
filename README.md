# PokeSAD

Decision-support app for building a Pokémon team. The trainer assembles an ally roster, optionally names an opposing team, and receives a ranked shortlist with a numeric score and rule-based reasons. The final pick stays with the user.

**Live demo:** [https://poke-sad.vercel.app](https://poke-sad.vercel.app)

The ranking engine is a pure TypeScript module. It scores candidates from a cached Pokédex pool and the 18-type chart. Moves, abilities, items, natures, levels, EVs, and IVs are outside the model. An opponent is represented only by species types.

## Features

- **Complement mode** ranks the next member for an incomplete ally team by uncovered offensive types, critical defensive holes, base-stat total, and type redundancy.
- **Opponent mode** ranks candidates that hit the opposing roster and resist its types.
- Adjustable weights for attack, defense, and stats, plus a redundancy penalty. Changing a slider recomputes the ranking in the browser.
- Deterministic order: higher score, then higher BST, then lower Pokédex number.
- Each ranked candidate includes score components and at least three generated reasons.
- Optional full-team preview: greedy fill up to six members, recomputing after each pick.
- When the ally team already has six members, leave-one-out evaluation marks the weakest slot and ranks one-for-one replacements.
- Filters for region, box membership, FireRed / LeafGreen journey checkpoints, and first-stage species only.
- Guest mode in `localStorage`, Google sign-in, saved teams, Bill’s PC box, shareable team links, and an authenticated online battle lobby.
- Light and dark themes, accessibility controls (high contrast, reduced motion, text scale), and a VLibras widget.

## Tech stack

Versions below are the ones resolved in `package-lock.json`.

| Layer | Choice |
| --- | --- |
| App | Next.js 16.4.6 (App Router), React 19.3.0, TypeScript 5.9.3 (`strict`) |
| Styling | Tailwind CSS 4.3.3 |
| Auth | Better Auth 1.7.7 with Google, Prisma adapter |
| Database | PostgreSQL via Prisma 7.10.0 and `@prisma/adapter-pg` |
| Tests | Node.js built-in test runner (`node --test`) |
| Runtime | Node.js `>=22.18.0` (`package.json` `engines`; `.nvmrc` pins `22`) |

Pokémon data is compiled from [PokéAPI](https://pokeapi.co) by `scripts/build-pool.ts` and `scripts/build-evolutions.ts`, then committed under `data/`. Runtime ranking reads `data/pool.json` (1,025 species) and `data/evolved.json`. Pool sprites are remote URLs; those image files are not stored in the repository.

## Architecture

```mermaid
flowchart LR
  subgraph browser [Browser]
    UI[PokeSadApp]
    Engine[Decision engine]
    Guest[Guest localStorage]
    PoolCache[data/pool.json]
  end

  subgraph next [Next.js server]
    Auth["/api/auth Better Auth"]
    Actions[Server Actions]
    BattleMem[In-memory battle store]
    PoolRoute["GET /pool.json"]
  end

  DB[(PostgreSQL)]
  Google[Google OAuth]

  UI --> Engine
  Engine --> PoolCache
  UI --> Guest
  UI --> Actions
  UI --> Auth
  Auth --> Google
  Auth --> DB
  Actions --> DB
  UI --> BattleMem
  PoolRoute --> PoolCache
```

The home route renders `PokeSadApp`. Ranking runs on the client through `getRecommendations` in `src/features/engine/recommend.ts`. The UI recalculates when weights or filters change; there is no recommend HTTP call in that path.

User mutations go through Server Actions under `src/actions/`. Each action treats the caller as untrusted: it loads the Better Auth session, validates input, and returns only what the UI needs.

Route Handlers are used where the contract is HTTP:

- `src/app/api/auth/[...all]/route.ts` — Better Auth
- `src/app/pool.json/route.ts` — serves the cached pool

Shared teams are rendered at `/time` from query parameters parsed in `src/features/share/`.

### Decision engine

`src/features/engine/` is pure: no I/O, no `fetch`, no `process.env`.

Type effectiveness uses an 18×18 chart. Dual types multiply. Possible attack multipliers are `0`, `0.25`, `0.5`, `1`, `2`, and `4`. The multiplier is scaled with:

```
s(m) = 0                      if m = 0
s(m) = (log2(m) + 2) / 4      if m > 0
```

Default weights: attack `0.35`, defense `0.35`, stats `0.30`, redundancy penalty `0.20`.

```
stats(c)       = min(BST(c) / 600, 1)
score(c)       = 100 * (wA*attack + wD*defense + wS*stats - wR*redundancy)
                 clamped to 0..100
```

**Opponent mode.** Attack is the average, over opposing members, of the best scaled multiplier among the candidate’s types. Defense is the average of `1` minus the opponent’s best scaled hit against the candidate.

**Complement mode.** Attack is the share of still-uncovered defender types that the candidate hits for at least `2×` (`1` if the team already covers every type). Defense is the share of critical team weaknesses the candidate resists. A critical weakness is an attacking type that hits more members for `2×` than the members that resist it. With no critical weaknesses, defense is the mean of `1 - s(mult(X, candidate))` over the 18 types.

Redundancy is the share of the candidate’s types already present on the ally team. In opponent mode with an empty ally team it is `0`.

Regression tests in `src/features/engine/recommend.test.ts` lock the opponent-mode case against Charizard with default weights: Golem scores `86`, Gyarados scores `70.75`.

### Authentication and guest mode

Google sign-in uses Better Auth (`src/lib/auth.ts`, `src/lib/auth-client.ts`). Sessions persist in PostgreSQL through the Prisma adapter. Server Actions call `auth.api.getSession` (or `requireUserId`) before reading or writing account data.

Without a Google session, guest mode stores trainer, box ids, and teams in `localStorage` under `pokesad-guest`. After a later Google sign-in, `importGuest` merges that payload into the account inside a transaction. Online battle requires a session; the guest gate does not open the lobby.

Theme is stored in a cookie and `localStorage` for first paint. With a session, `User.theme` is the source of truth (`src/actions/user/theme.ts`).

### Database

`prisma/schema.prisma` models Better Auth tables plus app fields:

| Model | Role |
| --- | --- |
| `User` | Account plus `trainer`, `theme` (default `"dark"`), and `boxIds` |
| `Session`, `Account`, `Verification` | Better Auth |
| `Team` | Named roster: `name`, `pokemonIds`, owner `userId` |

Migrations in `prisma/migrations/` create those tables and add `theme` and `boxIds`. Saved teams are capped at 12 per user, names at 24 characters, and rosters at 1–6 unique known species (`src/features/teams/validate.ts`). The box holds at most 300 ids (`src/features/box/validate.ts`).

The schema also declares `BattleLobby`, `BattleMatch`, and `BattleChallenge`. The current lobby keeps presence, challenges, and match state in process memory (`src/features/battle/store.ts`). Those three models have no migration files in this repository.

Prisma 7 reads the datasource URL from `prisma/prisma7.config.ts`. Connection strings with `sslmode=prefer|require|verify-ca` are rewritten to `sslmode=verify-full`.

### Online battle

Authenticated trainers heartbeat into an in-memory lobby, send challenges, and resolve turns through Server Actions in `src/actions/battle/actions.ts`. Battle rules live in `src/features/battle/engine.ts`. This path is separate from the team-recommendation engine.

## Project structure

```
src/
  app/                 App Router pages, auth handler, pool route
  actions/             Server Actions (trainer, team, box, guest, theme, battle)
  components/          UI, including mobile screens and 8-bit primitives
  features/
    engine/            Pure ranking, coverage, explanations, swap diagnosis
    pokemon/           Cached pool, regions, evolutions, filters
    journey/           FireRed / LeafGreen checkpoints
    battle/            Lobby sync and turn engine
    guest/             Local guest state and account merge
    teams/, box/       Validation
    share/             Share-link encoding
  lib/                 Auth, Prisma, theme, accessibility
data/                  pool.json and evolved.json
scripts/               Pool builders and the test runner
prisma/                Schema, Prisma 7 config, migrations
.github/workflows/     CI and Vercel deploy hook
```

## Local development

### Prerequisites

- Node.js 22.18 or newer
- npm
- Docker, for the PostgreSQL 17 service in `docker-compose.yml` (host port `5433`)

### Environment

Copy `.env.example` to `.env` and fill in the empty secrets:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/pokesad"
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

`BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` must be real values for Google sign-in. Do not commit `.env`.

Google OAuth callback path used by the auth config: `/api/auth/callback/google`.

### Setup

```bash
npm install
docker compose up -d
npm run db:migrate
npm run dev
```

`npm install` runs `prisma generate`. There is no database seed script; the Pokédex pool is already committed under `data/`.

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` and `tsc --noEmit` |
| `npm test` | Runs every `src/**/*.test.ts` file with `node --test` |
| `npm run build` | Production Next.js build, then `prisma migrate deploy` |
| `npm run build:ci` | Next.js build without applying migrations |
| `npm start` | Serve the production build |
| `npm run db:migrate` | `prisma migrate dev` and regenerate the client |
| `npm run db:deploy` | Apply pending migrations |

The committed files in `data/` are produced by `scripts/build-pool.ts` and `scripts/build-evolutions.ts`. Those scripts are not wired to an npm script and `tsx` is not a project dependency. Rebuild only if you need a fresh PokéAPI snapshot.

## Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on pull requests and pushes to `main`:

1. `npm run lint`
2. `npm run typecheck`
3. `npm test`
4. `npm run build:ci`

The CI build sets placeholder `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL` values. It does not need a live database.

## Deploy

The production app is on Vercel at [https://poke-sad.vercel.app](https://poke-sad.vercel.app).

On the Hobby plan, Git deploys run for the account owner. [`.github/workflows/vercel-deploy-hook.yml`](.github/workflows/vercel-deploy-hook.yml) posts to a Vercel Deploy Hook when someone other than `CarlosAlexandredevv` pushes to `main`. The hook URL belongs in the GitHub Actions secret `VERCEL_DEPLOY_HOOK`, never in the repository.

Production also needs `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET`. `npm run build` applies Prisma migrations after `next build`.
