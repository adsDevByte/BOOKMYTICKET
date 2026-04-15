import express from "express";
import movies from "../data/movies.mjs";

const router = express.Router();

/**
 * GET /movies
 * Public - anyone can browse movies
 */
router.get("/", (req, res) => {
  res.json({ success: true, movies });
});

/**
 * GET /movies/:id
 * Public - get a single movie by id
 */
router.get("/:id", (req, res) => {
  const movie = movies.find((m) => m.id === parseInt(req.params.id));

  if (!movie) {
    return res.status(404).json({ success: false, message: "Movie not found." });
  }

  res.json({ success: true, movie });
});

export default router;
