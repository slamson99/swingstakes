import { Pool } from 'pg';
import fs from 'fs';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL is not set in .env.local');
  process.exit(1);
}

const isLocal = DATABASE_URL.includes('localhost') || DATABASE_URL.includes('127.0.0.1');
const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

const TOURNAMENTS = [
  { slug: 'masters', name: 'Masters 2026', year: 2026, entryFeeCents: 3000, maxSweepers: 20, hioCount: 1, isActive: false },
  { slug: 'pga', name: 'PGA Championship 2026', year: 2026, entryFeeCents: 3000, maxSweepers: 20, hioCount: 0, isActive: false },
  { slug: 'usopen', name: 'US Open 2026', year: 2026, entryFeeCents: 3000, maxSweepers: 20, hioCount: 0, isActive: false },
  { slug: 'open', name: 'The Open 2026', year: 2026, entryFeeCents: 3000, maxSweepers: 20, hioCount: 0, isActive: true },
];

async function run() {
  console.log('🔌 Connecting to Postgres...');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      mobile TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS tournaments (
      slug TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      year INTEGER NOT NULL DEFAULT 2026,
      entry_fee_cents INTEGER NOT NULL DEFAULT 3000,
      max_sweepers INTEGER NOT NULL DEFAULT 20,
      hio_count INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT FALSE
    );

    CREATE TABLE IF NOT EXISTS sweep_entries (
      id SERIAL PRIMARY KEY,
      tournament_slug TEXT NOT NULL REFERENCES tournaments(slug) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      sweeper_no INTEGER NOT NULL,
      sweeper_name TEXT NOT NULL DEFAULT '',
      mobile TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      tier1 TEXT NOT NULL DEFAULT '',
      tier2 TEXT NOT NULL DEFAULT '',
      tier3 TEXT NOT NULL DEFAULT '',
      tier4 TEXT NOT NULL DEFAULT '',
      paid BOOLEAN NOT NULL DEFAULT FALSE,
      paid_at TIMESTAMPTZ,
      stripe_session_id TEXT,
      stripe_payment_intent TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (tournament_slug, sweeper_no)
    );
  `);

  for (const t of TOURNAMENTS) {
    await pool.query(
      `INSERT INTO tournaments (slug, name, year, entry_fee_cents, max_sweepers, hio_count, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (slug) DO NOTHING`,
      [t.slug, t.name, t.year, t.entryFeeCents, t.maxSweepers, t.hioCount, t.isActive]
    );
  }

  const raw = JSON.parse(fs.readFileSync('src/db/sheets-export.json', 'utf8'));
  const userCache = new Map();
  let inserted = 0;

  for (const [slug, tab] of Object.entries(raw)) {
    for (const entry of tab.entries) {
      const cleanName = (entry.name || '').trim();
      let userId = null;

      if (cleanName) {
        const key = cleanName.toLowerCase();
        if (userCache.has(key)) {
          userId = userCache.get(key);
        } else {
          const existing = await pool.query('SELECT id FROM users WHERE LOWER(name) = LOWER($1) LIMIT 1', [cleanName]);
          if (existing.rows.length > 0) {
            userId = existing.rows[0].id;
          } else {
            const uRes = await pool.query('INSERT INTO users (name) VALUES ($1) RETURNING id', [cleanName]);
            userId = uRes.rows[0].id;
          }
          userCache.set(key, userId);
        }
      }

      const sweeperNo = parseInt(entry.sweeperNo, 10) || 1;
      await pool.query(
        `INSERT INTO sweep_entries
          (tournament_slug, user_id, sweeper_no, sweeper_name, tier1, tier2, tier3, tier4, paid, paid_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (tournament_slug, sweeper_no) DO NOTHING`,
        [
          slug,
          userId,
          sweeperNo,
          cleanName,
          entry.tier1 || '',
          entry.tier2 || '',
          entry.tier3 || '',
          entry.tier4 || '',
          Boolean(entry.paid),
          entry.paid ? new Date().toISOString() : null,
        ]
      );
      inserted++;
    }
  }

  console.log(`✅ Migration complete! Processed ${inserted} sweep entries across ${Object.keys(raw).length} tournaments.`);
  await pool.end();
}

run().catch(err => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
