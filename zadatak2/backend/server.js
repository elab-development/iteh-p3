import "dotenv/config";
import cors from "cors";
import express from "express";
import { pool } from "./db.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const studentUsername = process.env.STUDENT_USERNAME || "unknown";
const gameType = "concept-match";

app.use(cors());
app.use(express.json());

app.get("/health", async (_req, res) => {
  try {
    const db = await pool.query("SELECT NOW() AS database_time");
    res.json({
      status: "running",
      success: true,
      service: `${gameType}-backend`,
      database: "available",
      databaseTime: db.rows[0].database_time,
      studentUsername
    });
  } catch (error) {
    res.status(503).json({
      status: "running",
      success: false,
      service: `${gameType}-backend`,
      database: "unavailable",
      error: error.message
    });
  }
});

app.get("/results", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, username, game_type, attempts, errors,
              duration_seconds, completed, completed_at
       FROM game_results
       WHERE game_type = $1
       ORDER BY completed_at DESC
       LIMIT 50`,
      [gameType]
    );
    res.json({ success: true, results: result.rows });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Results could not be loaded.",
      details: error.message
    });
  }
});

app.post("/results", async (req, res) => {
  const { attempts, errors = 0, durationSeconds, completed } = req.body || {};

  const valid =
    Number.isInteger(attempts) && attempts > 0 &&
    Number.isInteger(errors) && errors >= 0 &&
    Number.isInteger(durationSeconds) && durationSeconds > 0 &&
    completed === true;

  if (!valid) {
    return res.status(400).json({
      success: false,
      error: "Invalid game result."
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO game_results
       (username, game_type, attempts, errors, duration_seconds, completed)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       RETURNING *`,
      [studentUsername, gameType, attempts, errors, durationSeconds]
    );

    res.status(201).json({ success: true, result: result.rows[0] });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Result could not be saved.",
      details: error.message
    });
  }
});

app.listen(port, "0.0.0.0", () => {
  console.log(`${gameType} backend listening on port ${port}`);
});
