# Finance Dashboard API

A RESTful backend for a finance dashboard system featuring **role-based access control (RBAC)**, financial records management, and aggregated analytics.

## Tech Stack

- **Runtime**: Node.js (v18+)
- **Framework**: Express.js
- **Database**: SQLite via `better-sqlite3` (file-based, zero-config)
- **Auth**: JWT (24h expiry)
- **Validation**: `express-validator`
- **Testing**: Jest + Supertest

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy environment file
cp .env.example .env

# 3. Start the server (creates finance.db automatically)
npm start

# Server runs at http://localhost:3000
# Default admin: admin@example.com / Admin@123
```

## Running Tests

```bash
npm test
```

Tests use an in-memory SQLite database — no side effects on `finance.db`.

---

## Project Structure

```
├── src/
│   ├── app.js               # Express app factory
│   ├── server.js            # Entry point
│   ├── auth/
│   │   └── jwt.js           # JWT sign/verify
│   ├── db/
│   │   └── index.js         # SQLite setup, migrations, admin seed
│   ├── middleware/
│   │   ├── authenticate.js  # JWT verification
│   │   ├── authorize.js     # RBAC role guard
│   │   └── errorHandler.js  # Global error formatter
│   ├── routes/
│   │   ├── auth.js          # POST /api/auth/*
│   │   ├── users.js         # /api/users (admin only)
│   │   ├── records.js       # /api/records
│   │   └── dashboard.js     # /api/dashboard/*
│   ├── services/
│   │   ├── authService.js
│   │   ├── userService.js
│   │   ├── recordService.js
│   │   └── dashboardService.js
│   └── validations/
│       ├── authValidation.js
│       └── recordValidation.js
└── tests/
    ├── helpers.js
    ├── auth.test.js
    ├── users.test.js
    ├── records.test.js
    └── dashboard.test.js
```

---

## Roles and Permissions

| Action | Viewer | Analyst | Admin |
|--------|--------|---------|-------|
| Login / Register | ✅ | ✅ | ✅ |
| View records | ✅ (all) | ✅ (own only) | ✅ (all) |
| Create records | ❌ | ✅ | ✅ |
| Update records | ❌ | ✅ (own only) | ✅ (any) |
| Delete records (soft) | ❌ | ❌ | ✅ |
| Dashboard summaries | ✅ | ✅ | ✅ |
| Manage users | ❌ | ❌ | ✅ |

---

## API Reference

### Auth

| Method | Path | Description | Auth? |
|--------|------|-------------|-------|
| `POST` | `/api/auth/register` | Self-register as viewer | No |
| `POST` | `/api/auth/login` | Login, receive JWT | No |

#### POST /api/auth/register
```json
{ "email": "user@example.com", "password": "Pass@123", "name": "Jane Doe" }
```

#### POST /api/auth/login
```json
{ "email": "user@example.com", "password": "Pass@123" }
```
**Response:**
```json
{
  "success": true,
  "data": {
    "token": "<JWT>",
    "user": { "id": 1, "email": "...", "name": "...", "role": "viewer" }
  }
}
```

---

### Users (Admin only)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/users` | List all users |
| `GET` | `/api/users/:id` | Get user by ID |
| `POST` | `/api/users` | Create user with specified role |
| `PATCH` | `/api/users/:id` | Update role/status/name |
| `DELETE` | `/api/users/:id` | Deactivate user |

#### POST /api/users
```json
{ "email": "analyst@example.com", "password": "Pass@123", "name": "Ana Lyst", "role": "analyst" }
```

#### PATCH /api/users/:id
```json
{ "role": "admin", "status": "inactive" }
```

---

### Financial Records

| Method | Path | Auth Roles |
|--------|------|------------|
| `GET` | `/api/records` | all |
| `GET` | `/api/records/:id` | all |
| `POST` | `/api/records` | analyst, admin |
| `PUT` | `/api/records/:id` | analyst (own), admin |
| `DELETE` | `/api/records/:id` | admin |

#### POST /api/records
```json
{
  "amount": 5000.00,
  "type": "income",
  "category": "Salary",
  "date": "2026-04-01",
  "notes": "Monthly salary"
}
```

#### GET /api/records — Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `type` | `income` \| `expense` | Filter by type |
| `category` | string | Partial match on category |
| `from` | ISO date | Start of date range |
| `to` | ISO date | End of date range |
| `search` | string | Search in notes and category |
| `page` | integer | Page number (default: 1) |
| `limit` | integer | Results per page (default: 20, max: 100) |

**Example:**
```
GET /api/records?type=income&from=2026-01-01&to=2026-04-30&page=1&limit=10
```

---

### Dashboard

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/dashboard/summary` | Total income, expense, net balance |
| `GET` | `/api/dashboard/by-category` | Totals grouped by category + type |
| `GET` | `/api/dashboard/trends` | Monthly income/expense (last 12 months) |
| `GET` | `/api/dashboard/recent` | Last 10 transactions |

#### GET /api/dashboard/summary — Response
```json
{
  "success": true,
  "data": {
    "totalIncome": 15000.00,
    "totalExpense": 4500.00,
    "netBalance": 10500.00
  }
}
```

---

## Error Response Format

All errors follow a consistent structure:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input validation failed",
    "details": [{ "field": "amount", "message": "Amount must be a positive number" }]
  }
}
```

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `UNAUTHORIZED` | 401 | Missing or invalid token |
| `INVALID_TOKEN` | 401 | Expired or malformed JWT |
| `INVALID_CREDENTIALS` | 401 | Wrong email/password |
| `ACCOUNT_INACTIVE` | 403 | User has been deactivated |
| `FORBIDDEN` | 403 | Insufficient role |
| `NOT_FOUND` | 404 | Resource does not exist |
| `EMAIL_CONFLICT` | 409 | Email already registered |
| `VALIDATION_ERROR` | 422 | Invalid input data |

---

## Example cURL Workflow

```bash
# 1. Login as admin
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin@123"}' | \
  node -e "process.stdin.resume();let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).data.token))")

# 2. Create an analyst user
curl -X POST http://localhost:3000/api/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"email":"analyst@example.com","password":"Pass@123","name":"Ana Lyst","role":"analyst"}'

# 3. Create a financial record
curl -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":5000,"type":"income","category":"Salary","date":"2026-04-01","notes":"April salary"}'

# 4. Get dashboard summary
curl http://localhost:3000/api/dashboard/summary \
  -H "Authorization: Bearer $TOKEN"

# 5. Get records filtered by date range
curl "http://localhost:3000/api/records?from=2026-04-01&to=2026-04-30" \
  -H "Authorization: Bearer $TOKEN"
```

---

## Database Schema

```sql
-- Users table
CREATE TABLE users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  email      TEXT    NOT NULL UNIQUE,
  password   TEXT    NOT NULL,       -- bcrypt hash
  name       TEXT    NOT NULL,
  role       TEXT    NOT NULL DEFAULT 'viewer',   -- viewer|analyst|admin
  status     TEXT    NOT NULL DEFAULT 'active',   -- active|inactive
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Financial records (soft-delete via deleted_at)
CREATE TABLE financial_records (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  amount     REAL    NOT NULL CHECK(amount > 0),
  type       TEXT    NOT NULL,       -- income|expense
  category   TEXT    NOT NULL,
  date       TEXT    NOT NULL,       -- ISO 8601 YYYY-MM-DD
  notes      TEXT,
  deleted_at TEXT    DEFAULT NULL,   -- NULL = not deleted
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
```

---

## Assumptions and Design Decisions

1. **Self-registration always creates a Viewer**. Assigning elevated roles requires an Admin via `POST /api/users`.
2. **Analysts see only their own records** in list, detail, and dashboard endpoints. Admins and Viewers see all.
3. **Soft deletes**: Records are never physically removed. `deleted_at` is set to the timestamp of deletion. Soft-deleted records are excluded from all queries.
4. **Default admin seed**: On first startup, if no admin exists, `admin@example.com` / `Admin@123` is created. Change the password after deployment.
5. **JWT expiry**: 24 hours. No refresh token (out of scope).
6. **Analysts cannot update others' records**: The service layer enforces this in addition to the route-level role check.
7. **Admin cannot self-deactivate**: Prevents accidental lockout.
8. **SQLite WAL mode** is enabled for improved concurrent read performance.

---

## Tradeoffs

| Decision | Rationale |
|----------|-----------|
| SQLite over Postgres | Zero-config for assessment; easy swap via service layer |
| `better-sqlite3` (sync) | Simpler code; fine for single-process use |
| No refresh tokens | Keeps auth scope minimal; straightforward to add |
| Flat role model | Covers all 3 required roles cleanly; extensible via DB constraint change |
| In-memory DB for tests | Test isolation without cleanup scripts |
