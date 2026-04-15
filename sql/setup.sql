-- ============================================================
-- Book My Ticket - Full Database Setup
-- Run this entire file once to set up all tables
-- ============================================================

-- ── Users table ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id           SERIAL PRIMARY KEY,
  username     VARCHAR(100)        NOT NULL,
  email        VARCHAR(255) UNIQUE NOT NULL,
  password     VARCHAR(255)        NOT NULL,  -- bcrypt hashed
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ── Seats table (same schema as original starter) ───────────
-- Added booked_by_user_id to track WHO booked a seat
CREATE TABLE IF NOT EXISTS seats (
  id                  SERIAL PRIMARY KEY,
  name                VARCHAR(255),           -- set to username on booking
  isbooked            INT DEFAULT 0,          -- 0 = free, 1 = booked
  booked_by_user_id   INT REFERENCES users(id) ON DELETE SET NULL
);

-- Seed 20 seats if table is empty (matches original starter)
INSERT INTO seats (isbooked)
SELECT 0 FROM generate_series(1, 20)
WHERE NOT EXISTS (SELECT 1 FROM seats LIMIT 1);

-- ── Bookings table ───────────────────────────────────────────
-- Joins users <-> seats and optionally a movie
CREATE TABLE IF NOT EXISTS bookings (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
  seat_id     INT NOT NULL REFERENCES seats(id)  ON DELETE CASCADE,
  movie_id    INT,                                -- references mock movie data (no FK needed)
  booked_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (seat_id)   -- one booking per seat at a time (prevents duplicates at DB level)
);
