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

- Presentation tier decision: Keep React routing and view components in `octofit-tracker/frontend/src`, use `CapabilityCard` for shared loading, success, empty, and error states, and keep API URL construction in `src/api/client.ts`.
- Logic tier decision: Keep Express routes under `/api/` and put validation and database operations in exported service functions in `octofit-tracker/backend/src/services/octofitService.ts`. Return deliberate 4xx responses for invalid input instead of exposing cast or validation failures.
- Data tier decision: Use Mongoose schemas for the required fields and relationships, and seed stable demo data with upserts while preserving unrelated records.
- Activity tracking approach: Validate body fields and ObjectIds, confirm the referenced user and team exist, compute `points` from `minutes`, and store the submitted values plus `occurredAt`.
- Team management approach: Validate the team name and mascot, validate and de-duplicate member ObjectIds, confirm every member exists, create the team, and update each member's team reference.
- Leaderboard approach: Aggregate activity points by team, sort totals highest first, join team names, and assign a 1-based rank.
- Workout suggestions approach: Find the user by email, inspect their latest activity, match endurance or strength patterns where applicable, fall back to the user's fitness goal or an available workout, and include an explanatory reason.

## Test plan

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — passed 5/5. A failure means the Mongoose models or seed behavior do not satisfy the data contract.
- API command: `npm run test:api --prefix octofit-tracker/backend` — passed 4/4. A failure means an API route or service response does not satisfy the activity, team, leaderboard, or workout contract.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — passed 15/15. A failure means a route's loading, success, empty, error, or accessible presentation behavior is incomplete.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — passed. A failure means the Express or Mongoose TypeScript code has a compile-time problem.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — passed. A failure means the React or Vite application has a compile or bundling problem.
