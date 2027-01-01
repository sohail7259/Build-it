import 'dotenv/config';
import { PersistenceStore } from './store';

async function runMigration() {
  const store = new PersistenceStore();
  const status = await store.init();
  console.log(`[db:migrate] Storage mode: ${status.mode}`);
  console.log(`[db:migrate] ${status.detail}`);

  if (status.mode === 'postgres' && process.env.DATABASE_URL) {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await pool.query(`
      CREATE TABLE IF NOT EXISTS station_configs (
        id SERIAL PRIMARY KEY,
        station_key TEXT NOT NULL UNIQUE,
        config JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS vehicle_profiles (
        id TEXT PRIMARY KEY,
        profile JSONB NOT NULL
      );
      CREATE TABLE IF NOT EXISTS scenarios (
        id TEXT PRIMARY KEY,
        definition JSONB NOT NULL
      );
    `);
    await pool.end();
    console.log('[db:migrate] PostgreSQL tables verified/created.');
  } else {
    console.log('[db:migrate] Seeded local JSON store with default station config, vehicles, and scenarios.');
  }
}

runMigration().catch((err) => {
  console.error('[db:migrate] Failed:', err);
  process.exit(1);
});
