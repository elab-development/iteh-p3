import pg from "pg";

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.DB_HOST || "database",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "student",
  password: process.env.DB_PASSWORD || "student",
  database: process.env.DB_NAME || "games",
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});
