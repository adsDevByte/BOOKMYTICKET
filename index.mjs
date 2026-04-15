import express from "express";
import cors from "cors";
import { dirname } from "path";
import { fileURLToPath } from "url";

import authRoutes from "./src/routes/auth.mjs";
import seatRoutes from "./src/routes/seats.mjs";
import movieRoutes from "./src/routes/movies.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const port = process.env.PORT || 8080;

const app = new express();

// ── Middleware ──────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json()); // parse JSON request bodies

// ── Static frontend ─────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/index.html");
});

// ── API Routes ───────────────────────────────────────────────────────────
app.use("/auth", authRoutes);       // /auth/register, /auth/login, /auth/me
app.use("/movies", movieRoutes);    // /movies, /movies/:id
app.use("/seats", seatRoutes);      // /seats, /seats/:id/book (protected), etc.

// ── 404 fallback ─────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

app.listen(port, () => console.log(`🎬 Book My Ticket server running on port: ${port}`));
