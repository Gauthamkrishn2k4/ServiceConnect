# ServiceConnect API reference

Base path: `/api`. All bodies are JSON. Authentication is a JWT in the `sc_token` **HttpOnly** cookie
(a `Authorization: Bearer <jwt>` header is also accepted for API clients such as Postman).

## Response format

```jsonc
// success
{ "success": true, "message": "optional", "data": <T>, "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }
// failure
{ "success": false, "message": "Human readable", "code": "MACHINE_CODE", "errors": [{ "path": "email", "message": "..." }] }
```

`meta` is present on paginated list endpoints (`?page=1&limit=10`, max `limit` 50).

| Status | Meaning |
|---|---|
| 200 / 201 | OK / created |
| 400 | Bad request (invalid id, past date, inactive provider/listing/category, invalid slot) |
| 401 | Not authenticated / invalid or expired session |
| 403 | Authenticated but not allowed (wrong role, not the owner, suspended account, origin not allowed) |
| 404 | Record or route not found |
| 409 | Conflict (duplicate email/category, slot booked, invalid status transition, not cancellable, concurrent update) |
| 413 | Body larger than 100 kB |
| 422 | Validation failed (`errors[]` lists each field) |
| 429 | Rate limited |
| 500 | Unexpected error (details hidden in production) |

## Endpoints

Access: **Public**, **Auth** (any logged-in user), or a role.

### Auth
| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register `CUSTOMER` or `PROVIDER` (`name,email,password,role?,phone?`). Sets cookie. Providers start `PENDING`. |
| POST | `/auth/login` | Public | Log in (`email,password`). Sets cookie. Suspended accounts get 403. |
| POST | `/auth/logout` | Public | Clears cookie |
| GET | `/auth/me` | Auth | `{ user, provider: { displayName, approvalStatus } \| null }` |
| PATCH | `/auth/me` | Auth | Update `name`, `phone`, `address{street,city,state,postalCode}` |

### Categories & discovery (public)
| Method | Path | Purpose |
|---|---|---|
| GET | `/categories` | Active categories |
| GET | `/providers` | Approved + active providers. Query: `q` (name / service keyword / category name), `category` (id), `area`, `date` (YYYY-MM-DD, works that weekday and not fully blocked), `sort` (`name_asc`\|`name_desc`), `page`, `limit` (default 12) |
| GET | `/providers/:id` | Public profile + active listings (`:id` is the provider's **user id**). 404 if not approved/active |
| GET | `/providers/:id/availability?date=YYYY-MM-DD` | Slots for that day: `{ date, isWorkingDay, slots: [{ slot, available, reason? }] }`, `reason` ∈ `BLOCKED`,`BOOKED`,`PAST` |

### Provider (role `PROVIDER`)
| Method | Path | Purpose |
|---|---|---|
| GET | `/provider/profile` | Own profile (auto-created if missing) |
| PUT | `/provider/profile` | Update `displayName,bio,experienceYears,serviceAreas[],profileImageUrl?`. `approvalStatus` is not editable |
| POST | `/provider/services` | Create listing `categoryId,title,description,baseRate,rateUnit,isActive?` |
| GET | `/provider/services` | Own listings (paginated, `isActive` filter) |
| PUT | `/provider/services/:id` | Update own listing (403 if not owner) |
| DELETE | `/provider/services/:id` | Soft-delete (deactivate) own listing |
| GET / PUT | `/provider/availability` | `{ weekly: [{ dayOfWeek 0-6, slots: ["09:00-11:00"] }], blockedDates: [{ date, slots[] }] }`; empty `slots` on a blocked date = whole day. 409 if blocking time that has active bookings |
| GET | `/provider/dashboard` | `counts{pending,todayAccepted,inProgress,completed}` + lists |
| GET | `/provider/requests` | Assigned requests (`status`, paging) |
| PATCH | `/provider/requests/:id/status` | `{ status: ACCEPTED\|REJECTED\|IN_PROGRESS\|COMPLETED, note? }` |

### Customer requests (role `CUSTOMER`, except detail)
| Method | Path | Purpose |
|---|---|---|
| POST | `/requests` | Create request `providerId,serviceListingId,requestedDate,requestedTimeSlot,serviceAddress,problemDescription` → `PENDING` |
| GET | `/requests/my` | Own requests (`status`, paging) |
| GET | `/requests/dashboard` | `counts` + 5 most recent |
| PATCH | `/requests/:id/cancel` | Cancel own request `{ reason? }` (rules below) |
| GET | `/requests/:id` | Detail; **Auth**: owning customer, assigned provider, or admin; others get 403 |

### Admin (role `ADMIN`)
| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/dashboard` | `totals`, `requestsByStatus`, `providersByApproval` (all computed from the DB) |
| GET | `/admin/categories` | All categories (incl. inactive) |
| POST | `/admin/categories` | Create `{ name, description?, isActive? }` |
| PUT | `/admin/categories/:id` | Update `{ name, description }` |
| PATCH | `/admin/categories/:id/status` | `{ isActive }` |
| GET | `/admin/users` | Filter `role`, `accountStatus`, `q`; paginated; includes `providerApprovalStatus` |
| PATCH | `/admin/users/:id/status` | `{ accountStatus: ACTIVE\|SUSPENDED }` (not on admins / yourself) |
| PATCH | `/admin/providers/:id/status` | `{ approvalStatus: APPROVED\|SUSPENDED }` (`:id` = provider user id) |
| GET | `/admin/requests` | All requests (`status`, `q` = reference prefix) |

### Health
`GET /api/health` → `{ success: true, data: { status: "ok" } }`

## Business rules

**Status transitions (provider)**

```
PENDING ──accept──▶ ACCEPTED ──start──▶ IN_PROGRESS ──complete──▶ COMPLETED
   └──reject──▶ REJECTED
Customer: PENDING | ACCEPTED ──cancel──▶ CANCELLED
```
Anything else (e.g. `REJECTED → COMPLETED`, `PENDING → COMPLETED`) returns **409 `INVALID_STATUS_TRANSITION`**.
Updates are compare-and-set on the current status, so two simultaneous actions cannot both win.

**Cancellation rules (customer)**
- `PENDING`: can be cancelled at any time.
- `ACCEPTED`: only while there are at least `CANCELLATION_CUTOFF_HOURS` (default 2) before the slot starts (business time zone).
- `IN_PROGRESS`, `COMPLETED`, `REJECTED`, `CANCELLED`: not cancellable (409).

**Booking validation (server side)**
1. Provider account `ACTIVE` and profile `APPROVED`; listing `isActive`, owned by that provider; category `isActive`.
2. Date is a real calendar date, not in the past, within `MAX_BOOKING_ADVANCE_DAYS` (default 90), evaluated in `BUSINESS_TIMEZONE`.
3. The slot string must exactly match one of the provider's weekly slots for that weekday.
4. Slot not blocked (whole date or that slot), not already started, and not overlapping an active (`PENDING`/`ACCEPTED`/`IN_PROGRESS`) booking.
5. A unique partial MongoDB index on `(providerId, requestedDate, requestedTimeSlot)` where `slotLocked = true` guarantees no double-booking even under races (→ 409 `SLOT_UNAVAILABLE`).
   `REJECTED`, `CANCELLED` and `COMPLETED` release the slot.

**Privacy**: phone numbers of the counterpart are only returned once a request is `ACCEPTED`/`IN_PROGRESS`/`COMPLETED`.
