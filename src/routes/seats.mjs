import express from "express";
import pool from "../db/pool.mjs";
import authMiddleware from "../middleware/auth.mjs";

const router = express.Router();


router.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM seats ORDER BY id");
    res.json({ success: true, seats: result.rows });
  } catch (err) {
    console.error("Get seats error:", err);
    res.status(500).json({ success: false, message: "Internal server error." });
  }
});


router.put("/:id/book", authMiddleware, async (req, res) => {
  const seatId = req.params.id;
  const userId = req.user.id;
  const username = req.user.username;
  const { movie_id } = req.body;

  const conn = await pool.connect(); // pick a connection from the pool

  try {
    // Begin transaction - keep it as small as possible
    await conn.query("BEGIN");

    // Lock the row to prevent concurrent bookings of the same seat
    // $1 placeholder avoids SQL injection
    const checkSeat = await conn.query(
      "SELECT * FROM seats WHERE id = $1 AND isbooked = 0 FOR UPDATE",
      [seatId]
    );

    if (checkSeat.rowCount === 0) {
      await conn.query("ROLLBACK");
      conn.release();
      return res.status(409).json({
        success: false,
        message: "Seat is already booked or does not exist.",
      });
    }

    // Safe to update - set booked, store user name and user id
    await conn.query(
      "UPDATE seats SET isbooked = 1, name = $2, booked_by_user_id = $3 WHERE id = $1",
      [seatId, username, userId]
    );

    // Also record in bookings table
    await conn.query(
      "INSERT INTO bookings (user_id, seat_id, movie_id) VALUES ($1, $2, $3)",
      [userId, seatId, movie_id || null]
    );

    await conn.query("COMMIT");
    conn.release();

    res.status(200).json({
      success: true,
      message: `Seat ${seatId} booked successfully!`,
      booking: {
        seat_id: parseInt(seatId),
        booked_by: username,
        user_id: userId,
        movie_id: movie_id || null,
      },
    });
  } catch (err) {
    await conn.query("ROLLBACK");
    conn.release();
    console.error("Booking error:", err);
    res.status(500).json({ success: false, message: "Internal server error." });
  }
});

/**
 * GET /seats/my-bookings
 * PROTECTED - logged-in user sees their own bookings
 */
router.get("/my-bookings", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.id AS booking_id, b.seat_id, b.movie_id, b.booked_at,
              s.name AS seat_name
      FROM bookings b
      JOIN seats s ON s.id = b.seat_id
      WHERE b.user_id = $1
      ORDER BY b.booked_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      user: req.user.username,
      bookings: result.rows,
    });
  } catch (err) {
    console.error("My bookings error:", err);
    res.status(500).json({ success: false, message: "Internal server error." });
  }
});

/**
 * DELETE /seats/:id/cancel
 * PROTECTED - only the user who booked can cancel
 */
router.delete("/:id/cancel", authMiddleware, async (req, res) => {
  const seatId = req.params.id;
  const userId = req.user.id;

  const conn = await pool.connect();

  try {
    await conn.query("BEGIN");

    // Check the booking belongs to this user
    const booking = await conn.query(
      "SELECT * FROM bookings WHERE seat_id = $1 AND user_id = $2 FOR UPDATE",
      [seatId, userId]
    );

    if (booking.rowCount === 0) {
      await conn.query("ROLLBACK");
      conn.release();
      return res.status(403).json({
        success: false,
        message: "No booking found for this seat under your account.",
      });
    }

    // Free the seat
    await conn.query(
      "UPDATE seats SET isbooked = 0, name = NULL, booked_by_user_id = NULL WHERE id = $1",
      [seatId]
    );

    // Remove booking record
    await conn.query(
      "DELETE FROM bookings WHERE seat_id = $1 AND user_id = $2",
      [seatId, userId]
    );

    await conn.query("COMMIT");
    conn.release();

    res.json({
      success: true,
      message: `Booking for seat ${seatId} cancelled successfully.`,
    });
  } catch (err) {
    await conn.query("ROLLBACK");
    conn.release();
    console.error("Cancel booking error:", err);
    res.status(500).json({ success: false, message: "Internal server error." });
  }
});

// -----------------------------------------------------------------------
// LEGACY ENDPOINT - Preserved from original starter code
// PUT /:id/:name  (no auth - kept for backward compatibility)
// -----------------------------------------------------------------------
router.put("/:id/:name", async (req, res) => {
  try {
    const id = req.params.id;
    const name = req.params.name;

    const conn = await pool.connect();

    await conn.query("BEGIN");

    const sql =
      "SELECT * FROM seats WHERE id = $1 AND isbooked = 0 FOR UPDATE";
    const result = await conn.query(sql, [id]);

    if (result.rowCount === 0) {
      await conn.query("ROLLBACK");
      conn.release();
      return res.json({ error: "Seat already booked" });
    }

    const sqlU = "UPDATE seats SET isbooked = 1, name = $2 WHERE id = $1";
    const updateResult = await conn.query(sqlU, [id, name]);

    await conn.query("COMMIT");
    conn.release();

    res.send(updateResult);
  } catch (ex) {
    console.log(ex);
    res.status(500).send("Internal server error");
  }
});

export default router;
