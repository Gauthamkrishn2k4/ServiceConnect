# ServiceConnect — Home Service Discovery & Booking Platform

Multi-role full-stack app (Customer / Provider / Admin).

| Layer | Stack |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3, Zod |
| Backend | Node.js, Express 4, TypeScript, Zod |
| Database | MongoDB + Mongoose 8 |
| Auth | JWT in an HttpOnly cookie, bcryptjs (12 rounds) |

Full endpoint reference, response format and business rules: **[docs/API.md](docs/API.md)**.

## Quick start (local)

Prerequisites: Node 20+, a MongoDB instance (local or Atlas).

```bash
# 1. API
cd backend
cp .env.example .env          # set MONGODB_URI and a JWT_SECRET (>= 32 chars); optionally ADMIN_EMAIL / ADMIN_PASSWORD
npm install
npm run seed                  # categories + admin (if ADMIN_* set)
npm run seed:demo             # optional: customer@demo.test / provider@demo.test, password Demo12345
npm run dev                   # http://localhost:5000

# 2. Web (new terminal)
cd frontend
cp .env.example .env.local    # BACKEND_URL=http://localhost:5000
npm install
npm run dev                   # http://localhost:3000
```

Tests (pure business rules: status transitions, slot/date/cancellation-window logic):
`cd backend && npm test`

Admins cannot self-register; create one with `ADMIN_EMAIL`/`ADMIN_PASSWORD` + `npm run seed`.

## Architecture

```
backend/src
  config/       env (Zod-validated, fails fast), db (connects + builds indexes)
  models/       Mongoose schemas, indexes, JSON transforms (never leaks passwordHash)
  validators/   Zod schemas for every body/query/params (strict: unknown keys rejected)
  middleware/   authenticate, requireRole, validate, errorHandler, rate limit, origin guard
  services/     ALL business logic (booking rules, transitions, availability, search, stats)
  controllers/  thin: read validated input -> call service -> sendSuccess
  routes/       wiring + access rules per endpoint
  utils/        ApiError, response envelope, time helpers, status-transition table

frontend/src
  app/          App Router: (public) layout, /providers, /providers/[id], /login, /register,
                /dashboard/{customer|provider|admin}/..., /dashboard/requests/[id]
  components/   ui primitives, layout, requests, providers, provider-dashboard, admin, auth
  lib/          http + api-client (browser), server-api + data (Server Components), services (API layer),
                auth (session/role guards), validation (client Zod), format
  middleware.ts redirects unauthenticated visitors away from /dashboard/*
```

### Why these decisions
- **Layered backend** (routes → controllers → services → models) keeps HTTP concerns away from rules, so rules are testable and reusable.
- **Same-origin API via Next rewrites.** The browser only calls `/api/*` on the frontend domain; Next proxies to Express. The HttpOnly cookie is therefore first-party (`SameSite=Lax`), which works in Safari / with third-party-cookie blocking and removes most CSRF surface. `BACKEND_URL` is server-only (not `NEXT_PUBLIC_`).
- **Authorization lives in the API.** `requireRole` guards routes; services check ownership (customers see only their requests, providers only their listings/assigned requests; 403 otherwise). `authenticate` reloads the user on every request, so suspensions and role changes apply immediately. Frontend role guards (`middleware.ts`, `requireRole`) are UX only.
- **Server Components** fetch initial read-only data (providers, dashboards, requests); **Client Components** handle forms, filters, availability editing, booking slot picker and status actions, then `router.refresh()`.
- **Double-booking protection in the database**: unique partial index on `(providerId, requestedDate, requestedTimeSlot)` for slot-locking requests; plus compare-and-set status updates for concurrent transitions.
- **Snapshots**: a request stores the listing title/rate/category/provider name at booking time so later edits never rewrite history.
- **Time zone**: all "today / past / cancellation cut-off" logic uses `BUSINESS_TIMEZONE` (default `Asia/Kolkata`), not the server's locale.

### Data model & relationships
- **User** (`role`, `accountStatus`) — identity; email unique.
- **ProviderProfile** — 1‑to‑1 with a provider `User` (`userId`, unique). Holds public info, `approvalStatus` (`PENDING|APPROVED|SUSPENDED`) and embedded `availability` (weekly slots + blocked dates).
- **ServiceCategory** — admin-managed; name unique (case-insensitive).
- **ServiceListing** — many per provider (`providerId` → User) and each belongs to one category (`categoryId`).
- **ServiceRequest** — links `customerId` (User), `providerId` (User) and `serviceListingId`; holds slot, address, description, `status`, `statusHistory[]`, unique `requestReference` (`SC-YYYYMMDD-XXXXXX`).
- Provider ids everywhere are the provider's **User id**; ProviderProfile is looked up by `userId`.
- Indexes: `users.email` (unique), `(role,accountStatus,createdAt)`; profile `userId` (unique), `(approvalStatus,displayName)`, `serviceAreas`; category `name` (unique, case-insens.), `isActive`; listing `(providerId,isActive)`, `(categoryId,isActive)`; request `requestReference` (unique), `(customerId,createdAt)`, `(providerId,status,requestedDate)`, `status`, `requestedDate`, and the unique partial slot index.

### Security checklist
bcrypt hashing; HttpOnly + Secure (prod) + SameSite cookie; Helmet; CORS allow-list; Origin check on state-changing requests; rate limiting on auth and globally; Zod strict validation everywhere (also prevents Mongo operator injection and mass-assignment such as setting `role`); 100 kB body limit; constant-time-ish login (dummy hash for unknown emails); generic 500s in production; URL fields restricted to http(s); `passwordHash` is `select:false` and stripped in `toJSON`; phone numbers revealed only after acceptance; open-redirect-safe `?next=`.

### Notes on spec choices
- **Sorting**: only by provider name — rating/price are not implemented reliably (rates mix FIXED / PER_HOUR / inspection).
- **Availability filter** (`date`) is approximate (works that weekday, not fully blocked); exact per-slot availability incl. bookings is shown on the provider page.
- `DELETE /provider/services/:id` **deactivates** (soft delete) so past requests stay intact; it can be reactivated.
- No payments. Optional features (email, reviews, geo search, image upload, calendar export) are not implemented; automated tests cover the pure rules only.
- `any` is not used in application code.

## Deployment

**Database** — MongoDB Atlas (free tier). Allow your API host's IPs (or `0.0.0.0/0` for a demo).

**API (Render / Railway / Fly, any Node host)** — `render.yaml` is included.
Root dir `backend`, build `npm ci && npm run build`, start `npm start`.
Environment variables:

| Var | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Atlas connection string |
| `JWT_SECRET` | 48+ random bytes |
| `CLIENT_ORIGINS` | the deployed frontend URL, e.g. `https://serviceconnect.vercel.app` |
| `COOKIE_SAMESITE` | `lax` (default; with the rewrite proxy) |
| `TRUST_PROXY` | `1` (adjust to the number of proxies in front of the API) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | first admin; then run once: `npm run seed:prod` (or `npm run seed` locally against the Atlas URI) |

**Frontend (Vercel)** — Root dir `frontend`. Environment variables:
`BACKEND_URL=https://<your-api-host>` (server-side), `NEXT_PUBLIC_SITE_URL=https://<your-vercel-domain>`, optionally `NEXT_PUBLIC_CURRENCY`.
Leave `NEXT_PUBLIC_API_BASE_URL` empty so requests stay same-origin.

Verify: `GET https://<api>/api/health`, then register → log in → book a slot end to end.

## Suggested manual test script
1. Seed (with `--demo`) and log in as admin → Categories / Users.
2. Register a provider → Business profile, add a Service, set Availability (use the preset). Log in as admin and **Approve** the provider.
3. As a customer: `/providers` → open the provider → pick a date → choose a slot → submit.
4. As the provider: accept → start → complete. Try rejecting an already-accepted request (blocked).
5. As the customer: cancel a pending request; try cancelling an in-progress one (409).
6. Suspend the provider as admin: they disappear from `/providers`.
