# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Keep route components under `octofit-tracker/frontend/src/components`, use `src/api/client.ts` for URL construction and fetch behavior, and render loading, empty, success, and accessible error states for each capability. Use the shared React app and Bootstrap layout rather than duplicating page structure.
- Logic tier decision: Use explicit Express routes and service functions under `octofit-tracker/backend/src/routes` and `octofit-tracker/backend/src/services`. Keep request validation and error responses at the API/service boundary, and do not let invalid Mongoose casts become 500 responses.
- Data tier decision: Define required fields and ObjectId relationships in the Mongoose schemas. Seed stable demo users, teams, activities, and workouts with upserts; preserve unrelated records and reconcile a demo user's team membership when reseeding.
- Activity tracking approach: Validate `userId` and `teamId` as existing ObjectIds before creating an activity. Store the submitted user, team, type, and minutes, compute positive points, set `occurredAt`, and support both list and create operations through the shared service.
- Team management approach: Require a team name and mascot; default `members` to an empty array. Accept existing member ObjectIds, preserve submitted name and mascot in responses, and expose 400 responses for missing or invalid team input.
- Leaderboard approach: Aggregate activity points by team, sort descending by `totalPoints`, and add a 1-based rank to each `{ teamName, totalPoints, rank }` entry. Read from stored activity records rather than maintaining a separate leaderboard collection.
- Workout suggestions approach: Find the user by email, match workouts to the user's fitness goal or recent activity focus, and return a clear reason for the first recommendation. Return a deliberate 4xx when no user matches; keep suggestion logic in backend services and render the returned suggestions in the frontend.

## Test plan

- Data tier: `npm run test:data --prefix octofit-tracker/backend`
  - Verifies required Mongoose fields, ObjectId relationships, seeded representative records, preservation of unrelated records, membership reconciliation, and idempotent reseeding. Failures indicate incomplete schemas or seed behavior.
- API tier: `npm run test:api --prefix octofit-tracker/backend`
  - Verifies activity and team create/list behavior, deliberate 4xx responses, ranked team totals, workout matching, and unknown-user handling. Failures indicate missing route or service behavior.
- Presentation tier: `npm test --prefix octofit-tracker/frontend`
  - Verifies API rendering and workout requests across `/activities`, `/teams`, `/leaderboard`, and `/workouts`, including loading, empty, success, and accessible error states. Failures indicate incomplete components or API client usage.
- Backend build: `npm run build --prefix octofit-tracker/backend`
  - Verifies backend TypeScript and Express/Mongoose integration. Run after the data and API tests pass.
- Frontend build: `npm run build --prefix octofit-tracker/frontend`
  - Verifies frontend TypeScript and Vite production compilation. Run after the presentation tests pass.

Implementation order: data tier first, then API routes/services, then presentation components, and finally both builds. Re-run the smallest relevant command after each capability change.
