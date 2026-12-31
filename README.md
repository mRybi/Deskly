# DeskLy

Reservation system for meeting rooms and desks. Pick a resource, select a time slot by dragging on a weekly calendar, and book it. The backend guarantees that two reservations for the same resource never overlap, even when requests arrive at the same moment.

Built as a portfolio project to practice a production-style fullstack setup: React 19, ASP.NET Core 10 (Minimal API), EF Core and SQL Server.

![Calendar with a selection](images/slot-selection.png)
![Succesfull reservation](images/success-message.png)

**Status:** MVP. Browsing resources, booking with conflict detection and a calendar view work. Authentication, cancelling reservations and CI are planned (see [Roadmap](#roadmap)).

## Features

- Resource list with filtering (rooms / desks) and debounced search
- Weekly calendar per resource, showing existing reservations
- Drag-and-drop time selection (15-minute grid) that fills in the booking form
- Booking form with client-side validation (React Hook Form + Zod) and server errors mapped onto form fields
- Conflict detection with a clear "slot already taken" response (HTTP 409)
- Business rules configurable without recompiling (min/max duration, booking horizon)

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, TanStack Query, React Router, React Hook Form, Zod |
| Backend | .NET 10, ASP.NET Core Minimal API, EF Core, ProblemDetails (RFC 9457) |
| Database | SQL Server 2022 (Docker) |
| Tests | xUnit, Testcontainers (SQL Server), `FakeTimeProvider` |

## Design decisions

**Preventing double bookings.** Checking for a conflict and then inserting is not safe on its own: two concurrent requests can both pass the check. Creating a reservation runs in a `Serializable` transaction. Under heavy contention SQL Server may pick one of the transactions as a deadlock victim (error 1205), so the endpoint retries a few times with a short randomized delay. A race test fires parallel requests for the same slot and asserts that exactly one succeeds and the rest get `409`.

**Alternatives considered:** an application lock (`sp_getapplock`) per resource, a `rowversion` token on the resource row, and slot-based storage with a unique index. The first one is the most likely replacement if contention ever becomes a problem.

**Time handling.** The API accepts and returns UTC only (ISO 8601 with `Z`). Dates without a time zone are rejected with a validation error instead of being guessed. The frontend converts the user's local time to UTC explicitly. Time is injected through `TimeProvider`, so rules like "not in the past" are deterministic in tests.

**Validation.** Business rules live in one validator class with unit tests for the boundaries (exactly 15 minutes, exactly 8 hours, end equal to start, and so on). Errors come back as `ValidationProblem` keyed by JSON field name, so the frontend can attach each message to the right input. The frontend repeats only obvious checks; the backend is the source of truth.

**Configuration.** Limits are bound from `appsettings.json` with the Options pattern and validated on startup.

**Errors.** Every non-2xx response uses `application/problem+json`. Unhandled exceptions return a generic 500 without stack traces.

## Getting started

### Prerequisites

- .NET 10 SDK
- Node.js (LTS)
- Docker (Docker Desktop or OrbStack)

### 1. Start the database

```bash
cp .env.example .env        # then set a strong MSSQL_SA_PASSWORD
docker compose up -d
```

SQL Server needs a few seconds to start; wait for `SQL Server is now ready for client connections` in `docker compose logs db`. On Apple Silicon the image runs under x86 emulation, so the first start is slower.

### 2. Configure the backend

Use the same password as in `.env`:

```bash
cd backend/src/Deskly.Api
dotnet user-secrets init
dotnet user-secrets set 'ConnectionStrings:Default' 'Server=localhost,1433;Database=Deskly;User Id=sa;Password=<your password>;TrustServerCertificate=True'
cd ../../..
```

### 3. Create the schema

```bash
dotnet tool install --global dotnet-ef --version "10.*"
dotnet ef database update --project backend/src/Deskly.Api
```

### 4. Run

```bash
# terminal 1: API
dotnet watch --project backend/src/Deskly.Api

# terminal 2: frontend
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api` to the backend. If the backend uses a different port than the one in `frontend/vite.config.ts`, adjust the proxy target (the port is in `backend/src/Deskly.Api/Properties/launchSettings.json`).

### Tests

```bash
dotnet test backend/tests/Deskly.UnitTests          # fast, no Docker
dotnet test backend/tests/Deskly.IntegrationTests   # needs Docker (Testcontainers)
```

## API

| Method | Path | Description | Responses |
|---|---|---|---|
| GET | `/api/resources` | List resources (`type`, `search` filters) | 200 |
| GET | `/api/resources/{id}` | Get one resource | 200, 404 |
| GET | `/api/reservations` | List reservations (`resourceId`, `from`, `to`) | 200, 400 |
| POST | `/api/reservations` | Create a reservation | 201, 400, 404, 409 |
| DELETE | `/api/reservations/{id}` | Remove reservation | 204, 404, 409 |

All timestamps are UTC, for example `2026-12-18T12:00:00Z`. OpenAPI document is served in development at `/openapi/v1.json`.

## Project structure

```
deskly/
├── backend/
│   ├── src/Deskly.Api/            # endpoints, contracts, validators, EF Core
│   └── tests/
│       ├── Deskly.UnitTests/
│       └── Deskly.IntegrationTests/
├── frontend/
│   └── src/
│       ├── api/                   # fetch client, shared types
│       ├── features/              # resources, reservations (queries, calendar, form)
│       ├── pages/
│       └── utils/
├── docker-compose.yml
└── .env.example
```

## Known limitations

- No authentication yet: `UserId` on a reservation is a temporary placeholder.
- The `Location` header of `POST /api/reservations` points to an endpoint that does not exist yet (`GET /api/reservations/{id}`).
- The calendar shows Monday to Friday, 08:00 to 18:00 only.
- `GET /api/reservations` has no pagination; use `from` and `to` to limit the range.
- Any client can cancel any reservation until authentication is in place.

## Roadmap

### Done

- [x] Database schema, migrations and seed data (rooms and desks)
- [x] `GET /api/resources` with filters, DTO projection and cancellation tokens
- [x] `POST /api/reservations` with validation, conflict detection and deadlock retry
- [x] Reservation rules validator with unit tests, Options pattern and `TimeProvider`
- [x] `GET /api/reservations` with a date range filter
- [x] Frontend: resource list, booking form and server error mapping
- [x] Frontend: weekly calendar with drag-and-drop slot selection
- [x] Integration test for the booking race condition

### Next: finish the core

- [ ] Rest of integration tests (all conflict variants, adjacent slots, other resource, 400 and 404 cases)
- [ ] Unit tests for date parsing (`TryParseUtc`) and calendar helper functions
- [ ] Logging for created and rejected reservations
- [ ] Describe responses in OpenAPI (201, 400, 404, 409)
- [ ] UTC value converter so dates read from the database always carry `Z`
- [ ] `GET /api/reservations/{id}` (fixes the `Location` header)
- [x] `DELETE /api/reservations/{id}` and a cancel button in the UI
- [x] "My reservations" page PS After Login feature list will be filltered by User

### Authentication and roles

- [ ] ASP.NET Core Identity with registration and login
- [ ] JWT, protected endpoints, `UserId` taken from the token
- [ ] Roles: User and Admin
- [ ] Login and registration screens
- [ ] Users can only cancel their own reservations

### Admin

- [ ] Resource CRUD endpoints (Admin only)
- [ ] Admin panel: resource form and reservation overview

### Quality and delivery

- [ ] GitHub Actions: build, unit and integration tests, frontend lint and tests
- [ ] Frontend tests (Vitest and Testing Library) for the form schema and error mapping
- [ ] API and frontend as services in `docker-compose.yml`
- [ ] Deployment (Azure App Service + Azure SQL, or a VPS) and a link in this README
- [ ] Screenshots or GIF in this README

### Nice to have

- [ ] Real-time updates with SignalR (a taken slot disappears for everyone)
- [ ] Pagination and sorting for lists
- [ ] Resource availability (free / busy now) on the list page
- [ ] End-to-end tests (Playwright)
- [ ] Email confirmation and reminders
- [ ] Keyboard-accessible calendar selection
