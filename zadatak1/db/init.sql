CREATE TABLE IF NOT EXISTS game_results (
  id SERIAL PRIMARY KEY,
  username VARCHAR(20) NOT NULL,
  game_type VARCHAR(30) NOT NULL,
  attempts INTEGER NOT NULL CHECK (attempts > 0),
  errors INTEGER NOT NULL DEFAULT 0 CHECK (errors >= 0),
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds > 0),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_game_results_username
  ON game_results(username);

CREATE INDEX IF NOT EXISTS idx_game_results_type
  ON game_results(game_type);
