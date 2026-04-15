
# 🎬 BookMyTicket

> **Chai Aur SQL Hackathon** — Authentication + Protected Seat Booking  
> Built on top of the [starter codebase](https://github.com/chaicodehq/book-my-ticket)

---

## What was added on top of the starter

| Feature | Details |
|---|---|
| User Registration | `POST /auth/register` — bcrypt-hashed passwords, stored in `users` table |
| User Login | `POST /auth/login` — returns a signed JWT (expires in 7 days) |
| Auth Middleware | `src/middleware/auth.mjs` — verifies JWT on every protected route |
| Protected Booking | `PUT /seats/:id/book` — only logged-in users can book |
| My Bookings | `GET /seats/my-bookings` — see all seats you've booked |
| Cancel Booking | `DELETE /seats/:id/cancel` — cancel your own booking |
| Duplicate Prevention | `SELECT FOR UPDATE` transaction + DB `UNIQUE` constraint on `bookings.seat_id` |
| Mock Movie Data | 4 movies in `src/data/movies.mjs` — no DB needed |
| Full Frontend | `index.html` — auth screen + movie selector + seat hall + bookings panel |

**Nothing from the original starter was removed.** The original `GET /seats` and `PUT /:id/:name` endpoints still work exactly as before.

---

## Project Structure

```
book-my-ticket/
│
├── index.mjs                    ← Entry point — mounts all routes
├── index.html                   ← Frontend UI (single file, no build step)
├── package.json
├── .env.example                 ← Copy to .env and fill in your values
│
├── sql/
│   └── setup.sql                ← Run once — creates users, seats, bookings tables
│
└── src/
    ├── db/
    │   └── pool.mjs             ← PostgreSQL connection pool
    │
    ├── data/
    │   └── movies.mjs           ← Mock movie data (no DB needed)
    │
    ├── middleware/
    │   └── auth.mjs             ← JWT verification middleware
    │
    └── routes/
        ├── auth.mjs             ← /auth/register  /auth/login  /auth/me
        ├── movies.mjs           ← /movies  /movies/:id
        └── seats.mjs            ← /seats  /seats/:id/book  /seats/my-bookings  /seats/:id/cancel
```

---

## ⚙️ How to Run the Project

### Prerequisites

Make sure you have these installed:
- **Node.js** v18 or higher — https://nodejs.org
- **PostgreSQL** (running locally on port 5433, or update `.env`)

---

### Step 1 — Clone the repository

```bash
git clone <your-repo-url>
cd book-my-ticket
```

---

### Step 2 — Install dependencies

```bash
npm install
```

This installs: `express`, `pg`, `cors` (from starter) + `bcryptjs`, `jsonwebtoken` (new).

---

### Step 3 — Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in your values:

```env
PORT=8080

DB_HOST=localhost
DB_PORT=5433
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=sql_class_2_db

JWT_SECRET=replace_this_with_a_long_random_string
```

> **Important:** Change `JWT_SECRET` to a long, random string before deploying. Keep it secret.

---

### Step 4 — Set up the database

Make sure PostgreSQL is running, then execute:

```bash
psql -U postgres -d sql_class_2_db -f sql/setup.sql
```

**What this creates:**

```sql
-- users         → stores registered accounts (bcrypt-hashed passwords)
-- seats         → 20 seats (same as starter + booked_by_user_id column)
-- bookings      → links users ↔ seats ↔ movie_id
```

> If the `sql_class_2_db` database doesn't exist yet, create it first:
> ```bash
> psql -U postgres -c "CREATE DATABASE sql_class_2_db;"
> ```

---

### Step 5 — Start the server

```bash
# Production
npm start

# Development (auto-restarts on file change)
npm run dev
```

Server starts at: **http://localhost:8080**

---

### Step 6 — Open the frontend

Visit **http://localhost:8080** in your browser.

You'll see the BookMyTicket UI:
1. Register a new account (or login if you already have one)
2. Select a movie from the "Now Showing" row
3. Click any green seat in the Cinema Hall to book it
4. View and cancel your bookings at the bottom

---

## 📡 API Reference

### Auth Routes (Public)

#### Register
```
POST /auth/register

Body:
{
  "username": "chai",
  "email":    "chai@example.com",
  "password": "secret123"
}

Response 201:
{
  "success": true,
  "message": "Registration successful!",
  "user": { "id": 1, "username": "chai", "email": "chai@example.com" }
}
```

#### Login
```
POST /auth/login

Body:
{
  "email":    "chai@example.com",
  "password": "secret123"
}

Response 200:
{
  "success": true,
  "message": "Welcome back, chai!",
  "token":   "eyJhbGci...",
  "user":    { "id": 1, "username": "chai", "email": "chai@example.com" }
}
```

#### My Profile (Protected)
```
GET /auth/me
Authorization: Bearer <token>
```

---

### Movie Routes (Public)

```
GET /movies          → list all 4 mock movies
GET /movies/:id      → single movie by id
```

---

### Seat Routes

```
GET    /seats                  → (public)    list all 20 seats
PUT    /seats/:id/book         → (protected) book seat by id
GET    /seats/my-bookings      → (protected) your bookings
DELETE /seats/:id/cancel       → (protected) cancel your booking
PUT    /:id/:name              → (legacy)    original starter endpoint, still works
```

#### Book a Seat (Protected)
```
PUT /seats/5/book
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "movie_id": 1
}

Response 200:
{
  "success": true,
  "message": "Seat 5 booked successfully!",
  "booking": { "seat_id": 5, "booked_by": "chai", "user_id": 1, "movie_id": 1 }
}
```

---

## 🧪 Quick Test with curl

```bash
# 1. Register
curl -s -X POST http://localhost:8080/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"chai","email":"chai@test.com","password":"secret123"}'

# 2. Login (save the token)
TOKEN=$(curl -s -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"chai@test.com","password":"secret123"}' \
  | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

echo "Token: $TOKEN"

# 3. View all seats (public)
curl -s http://localhost:8080/seats | python3 -m json.tool

# 4. Book seat 7
curl -s -X PUT http://localhost:8080/seats/7/book \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"movie_id":1}'

# 5. My bookings
curl -s http://localhost:8080/seats/my-bookings \
  -H "Authorization: Bearer $TOKEN"

# 6. Cancel seat 7
curl -s -X DELETE http://localhost:8080/seats/7/cancel \
  -H "Authorization: Bearer $TOKEN"

# 7. Try booking without auth (should get 401)
curl -s -X PUT http://localhost:8080/seats/3/book \
  -H "Content-Type: application/json" \
  -d '{"movie_id":1}'
```

---

## 🛡️ Security & Design Decisions

### Duplicate booking prevention — two layers
1. **`SELECT FOR UPDATE`** inside a transaction checks `isbooked = 0` before updating. If another request grabs the same seat at the same millisecond, one of them will wait for the lock and then see `isbooked = 1` and fail gracefully.
2. **`UNIQUE` constraint** on `bookings.seat_id` at the database level is a final safety net — even if application logic somehow lets two requests through simultaneously, the DB will reject the second `INSERT`.

### SQL injection prevention
Every query uses `$1`, `$2` placeholders (parameterized queries). No string interpolation is used anywhere in SQL — same approach as the original starter code.

### Password security
Passwords are hashed with `bcryptjs` using 10 salt rounds before being stored. Plain-text passwords are never written to the database.

### JWT
Tokens are signed with `HS256`, expire in 7 days, and the secret is loaded from environment variables (never hardcoded).

### Backward compatibility
The original `GET /seats` and `PUT /:id/:name` endpoints from the starter code work exactly as before. Nothing was removed or broken.

---

## 📦 New Dependencies Added

| Package | Version | Purpose |
|---|---|---|
| `bcryptjs` | ^2.4.3 | Hash and verify passwords |
| `jsonwebtoken` | ^9.0.2 | Sign and verify JWT tokens |

Original packages (`express`, `pg`, `cors`) are unchanged.
>>>>>>> 4aecc21 (made the project for hackathon)
