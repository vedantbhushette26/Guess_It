# Guess_It 🏏

**Guess_It** is a points-only, friends-and-rooms prediction game for live cricket matches. Friends create a private room with a 4-digit code, split a shared 2,000-point pool, call outcomes on upcoming overs in real time, and compete on a live leaderboard.

> **Disclaimer:** Points are for fun only and have no cash value. There is no real money, no cash value, and no gambling mechanics.

---

## Repository Structure

```text
/client                  React 18+ TypeScript website (Vite, Tailwind CSS, Framer Motion, Zustand)
/server                  Node.js + Express + Socket.IO API & Prisma/SQLite backend
/server/data/matches/    Recorded demonstration ball-by-ball JSON match files
/server/src/feeds/       MatchFeed interface, RecordedFeed adapter, LiveFeed v1 contract
/server/src/game/        Pure game logic (point split, 4-digit code generator, questions, settlement, leaderboard)
/shared                  Shared TypeScript types, constants, profanity filter, and Zod schemas
```

---

## Setup & Running Locally

### Prerequisites
- Node.js 20+ and npm 10+

### 1. Install Dependencies
```bash
npm install
```

### 2. Build Shared Types, Configure Environment & Initialize SQLite Database
Build the shared package, copy the server environment template if you want custom values (a working `.env` is already included for local dev), and initialize SQLite:
```bash
npm --workspace=shared run build
cp server/.env.example server/.env
npx --workspace=server prisma generate
npx --workspace=server prisma db push
```

### 3. Run Backend & Frontend (One Command Each)

**Terminal 1 — Start the backend server (`http://localhost:4000`):**
```bash
npm --workspace=server run dev
```

**Terminal 2 — Start the frontend app (`http://localhost:5173`):**
```bash
npm --workspace=client run dev
```

Open `http://localhost:5173` in your browser!

---

## Environment Variables (`server/.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `4000` | HTTP & Socket.IO server port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin for the Vite client |
| `DATABASE_URL` | `file:./dev.db` | SQLite connection string (Prisma schema is portable to Postgres) |
| `JWT_SECRET` | `guess-it-dev-secret...` | Signing secret for per-player room session tokens |
| `BALL_INTERVAL_MS` | `3000` | Milliseconds between ball deliveries in `RecordedFeed` |
| `OVER_BREAK_MS` | `20000` | Pre-over prediction countdown window before ball 1 locks questions |
| `LLM_PROVIDER` | *(empty)* | Optional: `openai` or `gemini`. Leave empty for deterministic template fallback |
| `LLM_API_KEY` | *(empty)* | Optional API key for the LLM provider |
| `LLM_MODEL` | *(empty)* | Optional model name (e.g., `gpt-4o-mini` or `gemini-2.0-flash`) |
| `LLM_BASE_URL` | *(empty)* | Optional custom base URL for OpenAI-compatible or Gemini endpoints |

---

## Game Rules & Multipliers

- **Room Pool Split:** Each room starts with **2,000 points**, split equally among joined players using integer division when the host starts the game. Any remainder goes to the host (for example, `2,000 ÷ 3 = 666` each, host gets `668`).
- **Room Capacity:** 2 to 10 players per room. Joining is allowed only while the room status is `waiting`.
- **Prediction Limits:** Players can predict **10 to 200 points** (capped at their current balance) or **Pass**. Players with 0 points (or fewer than 10 points) can still pass and watch.
- **Fixed Multipliers:**
  - **Yes / No Questions (`2.0x`):** Correct calls return `Math.round(stake * 2.0)` total points (original points + 1.0x winnings). Incorrect calls lose the committed points.
  - **Runs-in-Range Questions (`3.0x`):** Correct calls return `Math.round(stake * 3.0)` total points (original points + 2.0x winnings). Incorrect calls lose the committed points.
- **Leaderboard Tie-Breakers:** Sorted by points descending, then correct predictions descending, then join order ascending.

---

## Supported Question Types (v1)

Questions are generated from the feed's current state at the start of each over (max 2 per over, no duplicates) and lock when ball 1 of that over is delivered:

1. **Next-Over Runs (`NEXT_OVER_RUNS`, `3.0x`):** *"How many runs will [current bowler] concede in the next over?"* — Options: `0-4`, `5-9`, `10+`.
2. **Boundary (`BOUNDARY`, `2.0x`):** *"Will [current batter] hit a four or six in the next over?"* — Options: `Yes`, `No`.
3. **Wicket (`WICKET`, `2.0x`):** *"Will a wicket fall in the next over?"* — Options: `Yes`, `No`.
4. **Batter Runs (`BATTER_RUNS`, `2.0x`):** *"Will [current batter] score 10+ runs in the next 6 balls?"* — Options: `Yes`, `No`.

---

## Match Data Layer & Feed Adapters

- `MatchFeed` (`/server/src/feeds/types.ts`) defines `listMatches()`, `getMatch(id)`, and `getLatestState(id, cursor)`.
- `RecordedFeed` (`/server/src/feeds/recordedFeed.ts`) replays stored ball-by-ball JSON files from `/server/data/matches/` on a synchronized server clock so all clients observe the exact same ball simultaneously. Future balls are never exposed to clients.
- `LiveFeed` (`/server/src/feeds/liveFeed.ts`) defines the `LiveFeedAdapter` contract so a real-time cricket data API can be plugged in later without changing game logic.

---

## Demo Walkthrough Script

1. Open **Browser Window 1** at `http://localhost:5173`. After the 2.5s splash screen (or clicking **Get in the game**), select **India vs Pakistan, T20 World Cup 2027** (`LIVE`).
2. Read the match overview and click **Create room**. Enter a display name (e.g., `RohitFan`) and submit to get a **4-digit room code**.
3. Open **Browser Window 2** (or a second tab — session tokens are isolated per tab via `sessionStorage`) at `http://localhost:5173/join`. Enter the 4-digit room code, type a second name (e.g., `ViratFan`), and click **Join room**.
4. Observe the live lobby in both windows update immediately (`2,000 ÷ 2 = 1000 each`). In Window 1 (host), click **Start game**.
5. Both players immediately enter the **Live Arena** and receive Over 1 questions with a 20-second countdown to lock. Select options and point amounts (or Pass) and submit before ball 1 delivers.
6. Watch Over 1 play out ball-by-ball every 3 seconds. When ball 6 completes, questions settle atomically, animated results appear, and the live leaderboard updates.
7. Continue through Over 2 (and all 6 demo overs to see the **Match Complete** confetti podium!).

---

## Running Tests

```bash
npm test
```

Or individually:
```bash
npm --workspace=server test
npm --workspace=client test
```

- **Server Vitest suite:** Unit tests for point split, 4-digit code generation & collision/exhaustion handling, all 4 question settlement evaluators & multipliers, leaderboard sorting, plus a Prisma SQLite integration test verifying the one-settlement-per-question guarantee under concurrent calls.
- **Client React Testing Library suite:** Tests for the 4-digit auto-advance join flow, display name validation, and the predict/pass/zero-points UI flows.

---

## Known Limitations (v1)

- **Recorded Demonstration Data Only:** Match feeds replay pre-recorded JSON files (`ind-pak-t20wc-2027.json` is a 6-over demo replay; `aus-eng-t20-2027.json` is a 4-over demo replay). `LiveFeed` is an unimplemented interface stub for v1.
- **Points-Only / No Real-Money Features:** Points have zero cash value and cannot be bought, redeemed, or transferred.
- **Deterministic Overview Fallback:** When `LLM_API_KEY` is not set, match overviews use the deterministic template fallback (`"[Team A] vs [Team B] at [venue]. [Status]. Watch for [stat from feed]."`), cached for 5 minutes.
- **SQLite Default:** Uses SQLite (`dev.db`) out of the box for zero-config local runs; switch `provider = "postgresql"` and `DATABASE_URL` in `server/prisma/schema.prisma` to target Postgres.
