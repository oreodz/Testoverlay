const { Pool } = require('pg');

let pool = null;

if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
  });
  pool
    .query(`
      CREATE TABLE IF NOT EXISTS widget_configs (
        user_id VARCHAR(255) PRIMARY KEY,
        config JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `)
    .catch((err) => console.warn('[DB] Table init warning:', err.message));
}

async function loadUserConfig(uid) {
  if (!pool) return null;
  try {
    const res = await pool.query('SELECT config FROM widget_configs WHERE user_id = $1', [uid]);
    return res.rows[0]?.config || null;
  } catch (err) {
    console.warn('[DB] Load config failed:', err.message);
    return null;
  }
}

async function saveUserConfig(uid, config) {
  if (!pool) return false;
  try {
    await pool.query(
      `INSERT INTO widget_configs (user_id, config, updated_at)
       VALUES ($1, $2::jsonb, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id)
       DO UPDATE SET config = EXCLUDED.config, updated_at = CURRENT_TIMESTAMP`,
      [uid, JSON.stringify(config)]
    );
    return true;
  } catch (err) {
    console.warn('[DB] Save config failed:', err.message);
    return false;
  }
}

module.exports = { loadUserConfig, saveUserConfig };
