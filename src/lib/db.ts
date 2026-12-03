import { Pool } from 'pg';
import exportData from '@/db/sheets-export.json';

export interface SweeperEntry {
  id: string; // sweeperNo as string for UI compatibility
  dbId?: number;
  userId?: number | null;
  tournamentSlug: string;
  name: string;
  mobile: string;
  email: string;
  bsb?: string;
  accountNumber?: string;
  predictedScore?: string;
  division?: number;
  sidePotPaid?: boolean;
  avatarConfig?: Record<string, string> | null;
  tier1: string;
  tier2: string;
  tier3: string;
  tier4: string;
  paid: boolean;
  paidAt?: string | null;
  stripeSessionId?: string | null;
}

export interface UserProfile {
  id: number;
  name: string;
  mobile: string;
  email: string;
  createdAt: string;
}

export interface TournamentConfig {
  slug: string;
  name: string;
  year: number;
  entryFeeCents: number;
  maxSweepers: number;
  hioCount: number;
  isActive: boolean;
  espnLeague: string;
  espnEventId: string;
  courseName: string;
  courseLocation: string;
  courseType: string;
  courseLat: number;
  courseLon: number;
}

export interface BanterMessage {
  id: number;
  tournamentSlug: string;
  authorName: string;
  message: string;
  reactions: Record<string, number>;
  createdAt: string;
}

export interface H2HBet {
  id: number;
  tournamentSlug: string;
  proposerName: string;
  targetName: string;
  betType: 'team' | 'golfer';
  proposerPick: string;
  targetPick: string;
  stakeCents: number;
  chargeCents: number;
  status: string;
  proposerPaid: boolean;
  targetPaid: boolean;
  proposerPaymentIntent?: string | null;
  createdAt: string;
}

export interface TransactionRecord {
  id: number;
  userName: string;
  tournamentSlug: string;
  type: string;
  description: string;
  amountCents: number;
  status: string;
  stripeRef: string;
  createdAt: string;
}

const TOURNAMENT_DEFAULTS: TournamentConfig[] = [
  {
    slug: 'masters', name: 'Masters 2026', year: 2026, entryFeeCents: 3000, maxSweepers: 20, hioCount: 1, isActive: false,
    espnLeague: '', espnEventId: '', courseName: 'Augusta National', courseLocation: 'Augusta, GA', courseType: 'Parkland', courseLat: 33.5021, courseLon: -82.0226,
  },
  {
    slug: 'pga', name: 'PGA Championship 2026', year: 2026, entryFeeCents: 3000, maxSweepers: 20, hioCount: 0, isActive: false,
    espnLeague: '', espnEventId: '', courseName: 'Aronimink Golf Club', courseLocation: 'Newtown Square, PA', courseType: 'Parkland', courseLat: 39.992, courseLon: -75.412,
  },
  {
    slug: 'usopen', name: 'US Open 2026', year: 2026, entryFeeCents: 3000, maxSweepers: 20, hioCount: 0, isActive: false,
    espnLeague: '', espnEventId: '', courseName: 'Shinnecock Hills', courseLocation: 'Southampton, NY', courseType: 'Links', courseLat: 40.896, courseLon: -72.441,
  },
  {
    slug: 'open', name: 'The Open 2026', year: 2026, entryFeeCents: 3000, maxSweepers: 20, hioCount: 0, isActive: false,
    espnLeague: '', espnEventId: '', courseName: 'Royal Birkdale', courseLocation: 'Southport, England', courseType: 'Coastal Links', courseLat: 53.621, courseLon: -3.033,
  },
  {
    slug: 'ausopen', name: 'Australian Open 2026', year: 2026, entryFeeCents: 3000, maxSweepers: 20, hioCount: 0, isActive: true,
    espnLeague: 'eur', espnEventId: '401921632', courseName: 'Kingston Heath Golf Club', courseLocation: 'Melbourne, VIC', courseType: 'Melbourne Sandbelt', courseLat: -37.959, courseLon: 145.095,
  },
];

let pool: Pool | null = null;
let schemaReady = false;

export function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured');
  }
  if (!pool) {
    const isLocal = process.env.DATABASE_URL.includes('localhost') || process.env.DATABASE_URL.includes('127.0.0.1');
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return pool;
}

export async function ensureSchemaAndSeed(): Promise<void> {
  if (schemaReady) return;
  const db = getPool();

  await db.query(`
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
      is_active BOOLEAN NOT NULL DEFAULT FALSE,
      espn_league TEXT NOT NULL DEFAULT '',
      espn_event_id TEXT NOT NULL DEFAULT '',
      course_name TEXT NOT NULL DEFAULT '',
      course_location TEXT NOT NULL DEFAULT '',
      course_type TEXT NOT NULL DEFAULT '',
      course_lat DOUBLE PRECISION NOT NULL DEFAULT -37.959,
      course_lon DOUBLE PRECISION NOT NULL DEFAULT 145.095
    );

    ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS espn_league TEXT NOT NULL DEFAULT '';
    ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS espn_event_id TEXT NOT NULL DEFAULT '';
    ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS course_name TEXT NOT NULL DEFAULT '';
    ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS course_location TEXT NOT NULL DEFAULT '';
    ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS course_type TEXT NOT NULL DEFAULT '';
    ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS course_lat DOUBLE PRECISION NOT NULL DEFAULT -37.959;
    ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS course_lon DOUBLE PRECISION NOT NULL DEFAULT 145.095;
    ALTER TABLE tournaments ADD COLUMN IF NOT EXISTS draft_videos JSONB NOT NULL DEFAULT '{}'::jsonb;

    ALTER TABLE sweep_entries ADD COLUMN IF NOT EXISTS bsb TEXT NOT NULL DEFAULT '';
    ALTER TABLE sweep_entries ADD COLUMN IF NOT EXISTS account_number TEXT NOT NULL DEFAULT '';
    ALTER TABLE sweep_entries ADD COLUMN IF NOT EXISTS predicted_score TEXT NOT NULL DEFAULT '';
    ALTER TABLE sweep_entries ADD COLUMN IF NOT EXISTS division INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE sweep_entries ADD COLUMN IF NOT EXISTS side_pot_paid BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_config JSONB DEFAULT NULL;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS bsb TEXT NOT NULL DEFAULT '';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS account_number TEXT NOT NULL DEFAULT '';
    ALTER TABLE sweep_entries ADD COLUMN IF NOT EXISTS avatar_config JSONB DEFAULT NULL;

    CREATE TABLE IF NOT EXISTS transactions (
      id SERIAL PRIMARY KEY,
      user_name TEXT NOT NULL,
      tournament_slug TEXT NOT NULL DEFAULT 'ausopen',
      type TEXT NOT NULL,
      description TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'paid',
      stripe_ref TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS banter_messages (
      id SERIAL PRIMARY KEY,
      tournament_slug TEXT NOT NULL REFERENCES tournaments(slug) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      message TEXT NOT NULL,
      reactions JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS h2h_bets (
      id SERIAL PRIMARY KEY,
      tournament_slug TEXT NOT NULL REFERENCES tournaments(slug) ON DELETE CASCADE,
      proposer_name TEXT NOT NULL,
      target_name TEXT NOT NULL,
      bet_type TEXT NOT NULL DEFAULT 'team',
      proposer_pick TEXT NOT NULL,
      target_pick TEXT NOT NULL,
      stake_cents INTEGER NOT NULL,
      charge_cents INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending_payment',
      proposer_paid BOOLEAN NOT NULL DEFAULT FALSE,
      target_paid BOOLEAN NOT NULL DEFAULT FALSE,
      proposer_payment_intent TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE h2h_bets ADD COLUMN IF NOT EXISTS proposer_payment_intent TEXT;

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

  // Seed tournaments if empty or backfill metadata
  for (const t of TOURNAMENT_DEFAULTS) {
    await db.query(
      `INSERT INTO tournaments (slug, name, year, entry_fee_cents, max_sweepers, hio_count, is_active, espn_league, espn_event_id, course_name, course_location, course_type, course_lat, course_lon)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       ON CONFLICT (slug) DO UPDATE SET
         espn_league = COALESCE(NULLIF(tournaments.espn_league, ''), EXCLUDED.espn_league),
         espn_event_id = COALESCE(NULLIF(tournaments.espn_event_id, ''), EXCLUDED.espn_event_id),
         course_name = COALESCE(NULLIF(tournaments.course_name, ''), EXCLUDED.course_name),
         course_location = COALESCE(NULLIF(tournaments.course_location, ''), EXCLUDED.course_location),
         course_type = COALESCE(NULLIF(tournaments.course_type, ''), EXCLUDED.course_type),
         course_lat = COALESCE(tournaments.course_lat, EXCLUDED.course_lat),
         course_lon = COALESCE(tournaments.course_lon, EXCLUDED.course_lon)`,
      [t.slug, t.name, t.year, t.entryFeeCents, t.maxSweepers, t.hioCount, t.isActive, t.espnLeague, t.espnEventId, t.courseName, t.courseLocation, t.courseType, t.courseLat, t.courseLon]
    );
  }

  // Seed sweep_entries from Google Sheets export if table is empty
  const countRes = await db.query('SELECT COUNT(*)::int AS cnt FROM sweep_entries');
  if (countRes.rows[0].cnt === 0) {
    const userCache = new Map<string, number>();
    const raw = exportData as Record<string, { title: string; entries: Array<{ sweeperNo: string; name: string; tier1: string; tier2: string; tier3: string; tier4: string; paid: boolean }> }>;

    for (const [slug, tab] of Object.entries(raw)) {
      for (const entry of tab.entries) {
        const cleanName = (entry.name || '').trim();
        let userId: number | null = null;

        if (cleanName) {
          const key = cleanName.toLowerCase();
          if (userCache.has(key)) {
            userId = userCache.get(key)!;
          } else {
            const uRes = await db.query(
              `INSERT INTO users (name) VALUES ($1) RETURNING id`,
              [cleanName]
            );
            userId = uRes.rows[0].id;
            userCache.set(key, userId!);
          }
        }

        const sweeperNo = parseInt(entry.sweeperNo, 10) || 1;
        await db.query(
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
      }
    }
  }

  schemaReady = true;
}

function getFallbackEntries(slug: string): SweeperEntry[] {
  const raw = exportData as Record<string, { title: string; entries: Array<{ sweeperNo: string; name: string; tier1: string; tier2: string; tier3: string; tier4: string; paid: boolean }> }>;
  const tab = raw[slug] || raw['open'];
  if (!tab) return [];
  return tab.entries
    .filter(e => e.name)
    .map(e => ({
      id: e.sweeperNo,
      tournamentSlug: slug,
      name: e.name,
      mobile: '',
      email: '',
      tier1: e.tier1,
      tier2: e.tier2,
      tier3: e.tier3,
      tier4: e.tier4,
      paid: e.paid,
    }));
}

export async function getSweepersByTournament(slug: string): Promise<{ sweepers: SweeperEntry[]; source: 'postgres' | 'fallback' }> {
  if (!hasDatabaseUrl()) {
    return { sweepers: getFallbackEntries(slug), source: 'fallback' };
  }

  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(
    `SELECT se.*, COALESCE(NULLIF(se.mobile, ''), u.mobile, '') AS resolved_mobile,
            COALESCE(NULLIF(se.email, ''), u.email, '') AS resolved_email,
            COALESCE(se.avatar_config, u.avatar_config) AS resolved_avatar
     FROM sweep_entries se
     LEFT JOIN users u ON se.user_id = u.id
     WHERE se.tournament_slug = $1 AND se.sweeper_name <> ''
     ORDER BY se.sweeper_no ASC`,
    [slug]
  );

  return {
    source: 'postgres',
    sweepers: res.rows.map(r => ({
      id: String(r.sweeper_no),
      dbId: r.id,
      userId: r.user_id,
      tournamentSlug: r.tournament_slug,
      name: r.sweeper_name,
      mobile: r.resolved_mobile || '',
      email: r.resolved_email || '',
      bsb: r.bsb || '',
      accountNumber: r.account_number || '',
      predictedScore: r.predicted_score || '',
      division: r.division || Math.ceil((r.sweeper_no || 1) / 20),
      sidePotPaid: Boolean(r.side_pot_paid),
      avatarConfig: r.resolved_avatar || null,
      tier1: r.tier1 || '',
      tier2: r.tier2 || '',
      tier3: r.tier3 || '',
      tier4: r.tier4 || '',
      paid: Boolean(r.paid),
      paidAt: r.paid_at ? new Date(r.paid_at).toISOString() : null,
      stripeSessionId: r.stripe_session_id || null,
    })),
  };
}

export async function getAllUsers(): Promise<UserProfile[]> {
  if (!hasDatabaseUrl()) {
    const raw = exportData as Record<string, { entries: Array<{ name: string }> }>;
    const seen = new Set<string>();
    const list: UserProfile[] = [];
    let idx = 1;
    for (const tab of Object.values(raw)) {
      for (const e of tab.entries) {
        const n = (e.name || '').trim();
        if (n && !seen.has(n.toLowerCase())) {
          seen.add(n.toLowerCase());
          list.push({ id: idx++, name: n, mobile: '', email: '', createdAt: new Date().toISOString() });
        }
      }
    }
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }

  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(`SELECT id, name, mobile, email, created_at FROM users ORDER BY name ASC`);
  return res.rows.map(r => ({
    id: r.id,
    name: r.name,
    mobile: r.mobile || '',
    email: r.email || '',
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function registerSweeperEntry(params: {
  tournamentSlug: string;
  name: string;
  mobile: string;
  email: string;
  predictedScore?: string;
  avatarConfig?: Record<string, string> | null;
}): Promise<SweeperEntry> {
  if (!hasDatabaseUrl()) {
    throw new Error('Database not connected. Add DATABASE_URL to enable live registrations.');
  }
  await ensureSchemaAndSeed();
  const db = getPool();
  const cleanName = params.name.trim();
  const cleanMobile = params.mobile.trim();
  const cleanEmail = params.email.trim();
  const cleanPred = (params.predictedScore || '').trim();
  const avatarJson = params.avatarConfig ? JSON.stringify(params.avatarConfig) : null;

  // Check if user already registered in this tournament
  const existingEntry = await db.query(
    `SELECT id, sweeper_no FROM sweep_entries WHERE tournament_slug = $1 AND LOWER(sweeper_name) = LOWER($2)`,
    [params.tournamentSlug, cleanName]
  );

  // Upsert user directory
  let userId: number;
  const existingUser = await db.query(`SELECT id FROM users WHERE LOWER(name) = LOWER($1) LIMIT 1`, [cleanName]);
  if (existingUser.rows.length > 0) {
    userId = existingUser.rows[0].id;
    await db.query(
      `UPDATE users SET mobile = COALESCE(NULLIF($1, ''), mobile), email = COALESCE(NULLIF($2, ''), email), avatar_config = COALESCE($3::jsonb, avatar_config) WHERE id = $4`,
      [cleanMobile, cleanEmail, avatarJson, userId]
    );
  } else {
    const uRes = await db.query(
      `INSERT INTO users (name, mobile, email, avatar_config) VALUES ($1, $2, $3, $4::jsonb) RETURNING id`,
      [cleanName, cleanMobile, cleanEmail, avatarJson]
    );
    userId = uRes.rows[0].id;
  }

  if (existingEntry.rows.length > 0) {
    const row = existingEntry.rows[0];
    await db.query(
      `UPDATE sweep_entries SET mobile = COALESCE(NULLIF($1, ''), mobile), email = COALESCE(NULLIF($2, ''), email), predicted_score = COALESCE(NULLIF($3, ''), predicted_score), avatar_config = COALESCE($4::jsonb, avatar_config), user_id = $5 WHERE id = $6`,
      [cleanMobile, cleanEmail, cleanPred, avatarJson, userId, row.id]
    );
    const { sweepers } = await getSweepersByTournament(params.tournamentSlug);
    return sweepers.find(s => s.dbId === row.id)!;
  }

  // Find next available sweeper_no (either empty slot or max + 1) — unlimited divisions of 20
  const emptySlot = await db.query(
    `SELECT id, sweeper_no FROM sweep_entries WHERE tournament_slug = $1 AND sweeper_name = '' ORDER BY sweeper_no ASC LIMIT 1`,
    [params.tournamentSlug]
  );

  let targetNo: number;
  if (emptySlot.rows.length > 0) {
    targetNo = emptySlot.rows[0].sweeper_no;
    const division = Math.ceil(targetNo / 20);
    await db.query(
      `UPDATE sweep_entries SET user_id = $1, sweeper_name = $2, mobile = $3, email = $4, predicted_score = $5, avatar_config = $6::jsonb, division = $7 WHERE id = $8`,
      [userId, cleanName, cleanMobile, cleanEmail, cleanPred, avatarJson, division, emptySlot.rows[0].id]
    );
  } else {
    const maxRes = await db.query(
      `SELECT COALESCE(MAX(sweeper_no), 0)::int AS max_no FROM sweep_entries WHERE tournament_slug = $1`,
      [params.tournamentSlug]
    );
    targetNo = maxRes.rows[0].max_no + 1;
    const division = Math.ceil(targetNo / 20);
    await db.query(
      `INSERT INTO sweep_entries (tournament_slug, user_id, sweeper_no, sweeper_name, mobile, email, predicted_score, avatar_config, division)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)`,
      [params.tournamentSlug, userId, targetNo, cleanName, cleanMobile, cleanEmail, cleanPred, avatarJson, division]
    );
  }

  const { sweepers } = await getSweepersByTournament(params.tournamentSlug);
  return sweepers.find(s => s.id === String(targetNo))!;
}

export async function updateSweeperEntry(params: {
  tournamentSlug: string;
  sweeperNo: string;
  name?: string;
  mobile?: string;
  email?: string;
  bsb?: string;
  accountNumber?: string;
  tier1?: string;
  tier2?: string;
  tier3?: string;
  tier4?: string;
  paid?: boolean;
}): Promise<void> {
  if (!hasDatabaseUrl()) {
    throw new Error('Database not connected. Add DATABASE_URL to save changes.');
  }
  await ensureSchemaAndSeed();
  const db = getPool();
  const no = parseInt(params.sweeperNo, 10);

  const currentRes = await db.query(
    `SELECT * FROM sweep_entries WHERE tournament_slug = $1 AND sweeper_no = $2`,
    [params.tournamentSlug, no]
  );
  if (currentRes.rows.length === 0) {
    throw new Error(`Sweeper #${params.sweeperNo} not found in ${params.tournamentSlug}`);
  }
  const cur = currentRes.rows[0];

  const nextName = params.name !== undefined ? params.name.trim() : cur.sweeper_name;
  const nextMobile = params.mobile !== undefined ? params.mobile.trim() : cur.mobile;
  const nextEmail = params.email !== undefined ? params.email.trim() : cur.email;
  const nextBsb = params.bsb !== undefined ? params.bsb.trim() : (cur.bsb || '');
  const nextAcct = params.accountNumber !== undefined ? params.accountNumber.trim() : (cur.account_number || '');
  const nextPaid = params.paid !== undefined ? params.paid : cur.paid;

  await db.query(
    `UPDATE sweep_entries
     SET sweeper_name = $1,
         mobile = $2,
         email = $3,
         bsb = $4,
         account_number = $5,
         tier1 = $6,
         tier2 = $7,
         tier3 = $8,
         tier4 = $9,
         paid = $10,
         paid_at = CASE WHEN $10 = TRUE AND paid = FALSE THEN NOW() WHEN $10 = FALSE THEN NULL ELSE paid_at END
     WHERE id = $11`,
    [
      nextName,
      nextMobile,
      nextEmail,
      nextBsb,
      nextAcct,
      params.tier1 !== undefined ? params.tier1.trim() : cur.tier1,
      params.tier2 !== undefined ? params.tier2.trim() : cur.tier2,
      params.tier3 !== undefined ? params.tier3.trim() : cur.tier3,
      params.tier4 !== undefined ? params.tier4.trim() : cur.tier4,
      nextPaid,
      cur.id,
    ]
  );

  if (cur.user_id) {
    await db.query(
      `UPDATE users SET name = $1, mobile = $2, email = $3 WHERE id = $4`,
      [nextName, nextMobile, nextEmail, cur.user_id]
    );
  }
}

export async function deleteSweeperEntry(tournamentSlug: string, sweeperNo: string): Promise<void> {
  if (!hasDatabaseUrl()) {
    throw new Error('Database not connected.');
  }
  await ensureSchemaAndSeed();
  const db = getPool();
  await db.query(
    `DELETE FROM sweep_entries WHERE tournament_slug = $1 AND sweeper_no = $2`,
    [tournamentSlug, parseInt(sweeperNo, 10)]
  );
}

export async function markPaidByStripe(params: {
  tournamentSlug: string;
  sweeperNo?: string;
  sweeperNos?: string[];
  sessionId: string;
  paymentIntent?: string;
}): Promise<void> {
  if (!hasDatabaseUrl()) return;
  await ensureSchemaAndSeed();
  const db = getPool();
  const list = params.sweeperNos && params.sweeperNos.length > 0
    ? params.sweeperNos
    : params.sweeperNo
      ? [params.sweeperNo]
      : [];

  for (const no of list) {
    await db.query(
      `UPDATE sweep_entries
       SET paid = TRUE, paid_at = NOW(), stripe_session_id = $1, stripe_payment_intent = $2
       WHERE tournament_slug = $3 AND sweeper_no = $4`,
      [params.sessionId, params.paymentIntent || null, params.tournamentSlug, parseInt(no, 10)]
    );
  }
}

export async function getTournamentConfig(slug: string): Promise<TournamentConfig> {
  const fallback = TOURNAMENT_DEFAULTS.find(t => t.slug === slug) || TOURNAMENT_DEFAULTS[TOURNAMENT_DEFAULTS.length - 1];
  if (!hasDatabaseUrl()) return fallback;
  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(`SELECT * FROM tournaments WHERE slug = $1 LIMIT 1`, [slug]);
  if (res.rows.length === 0) return fallback;
  const r = res.rows[0];
  return {
    slug: r.slug,
    name: r.name,
    year: r.year,
    entryFeeCents: r.entry_fee_cents,
    maxSweepers: r.max_sweepers,
    hioCount: r.hio_count,
    isActive: r.is_active,
    espnLeague: r.espn_league || '',
    espnEventId: r.espn_event_id || '',
    courseName: r.course_name || fallback.courseName,
    courseLocation: r.course_location || fallback.courseLocation,
    courseType: r.course_type || fallback.courseType,
    courseLat: r.course_lat ?? fallback.courseLat,
    courseLon: r.course_lon ?? fallback.courseLon,
  };
}

export async function getBanterMessages(tournamentSlug: string): Promise<BanterMessage[]> {
  if (!hasDatabaseUrl()) return [];
  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(
    `SELECT id, tournament_slug, author_name, message, reactions, created_at
     FROM banter_messages
     WHERE tournament_slug = $1
     ORDER BY created_at DESC
     LIMIT 50`,
    [tournamentSlug]
  );
  return res.rows.map(r => ({
    id: r.id,
    tournamentSlug: r.tournament_slug,
    authorName: r.author_name,
    message: r.message,
    reactions: r.reactions || {},
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function postBanterMessage(tournamentSlug: string, authorName: string, message: string): Promise<BanterMessage> {
  if (!hasDatabaseUrl()) throw new Error('Database not connected');
  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(
    `INSERT INTO banter_messages (tournament_slug, author_name, message)
     VALUES ($1, $2, $3)
     RETURNING id, tournament_slug, author_name, message, reactions, created_at`,
    [tournamentSlug, authorName.trim(), message.trim()]
  );
  const r = res.rows[0];
  return {
    id: r.id,
    tournamentSlug: r.tournament_slug,
    authorName: r.author_name,
    message: r.message,
    reactions: r.reactions || {},
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function reactBanterMessage(id: number, emoji: string): Promise<Record<string, number>> {
  if (!hasDatabaseUrl()) throw new Error('Database not connected');
  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(
    `UPDATE banter_messages
     SET reactions = jsonb_set(
       COALESCE(reactions, '{}'::jsonb),
       ARRAY[$2],
       to_jsonb(COALESCE((reactions->>$2)::int, 0) + 1)
     )
     WHERE id = $1
     RETURNING reactions`,
    [id, emoji]
  );
  return res.rows[0]?.reactions || {};
}

export async function getDraftVideos(tournamentSlug: string): Promise<Record<string, string>> {
  if (!hasDatabaseUrl()) return {};
  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(`SELECT draft_videos FROM tournaments WHERE slug = $1 LIMIT 1`, [tournamentSlug]);
  return res.rows[0]?.draft_videos || {};
}

export async function getH2HBets(tournamentSlug: string): Promise<H2HBet[]> {
  if (!hasDatabaseUrl()) return [];
  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(
    `SELECT * FROM h2h_bets WHERE tournament_slug = $1 ORDER BY created_at DESC LIMIT 40`,
    [tournamentSlug]
  );
  return res.rows.map(r => ({
    id: r.id,
    tournamentSlug: r.tournament_slug,
    proposerName: r.proposer_name,
    targetName: r.target_name,
    betType: r.bet_type === 'golfer' ? 'golfer' : 'team',
    proposerPick: r.proposer_pick,
    targetPick: r.target_pick,
    stakeCents: r.stake_cents,
    chargeCents: r.charge_cents,
    status: r.status,
    proposerPaid: Boolean(r.proposer_paid),
    targetPaid: Boolean(r.target_paid),
    proposerPaymentIntent: r.proposer_payment_intent || null,
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function getH2HBetById(h2hId: number): Promise<H2HBet | null> {
  if (!hasDatabaseUrl()) return null;
  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(`SELECT * FROM h2h_bets WHERE id = $1 LIMIT 1`, [h2hId]);
  if (res.rows.length === 0) return null;
  const r = res.rows[0];
  return {
    id: r.id,
    tournamentSlug: r.tournament_slug,
    proposerName: r.proposer_name,
    targetName: r.target_name,
    betType: r.bet_type === 'golfer' ? 'golfer' : 'team',
    proposerPick: r.proposer_pick,
    targetPick: r.target_pick,
    stakeCents: r.stake_cents,
    chargeCents: r.charge_cents,
    status: r.status,
    proposerPaid: Boolean(r.proposer_paid),
    targetPaid: Boolean(r.target_paid),
    proposerPaymentIntent: r.proposer_payment_intent || null,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function createH2HBet(params: {
  tournamentSlug: string;
  proposerName: string;
  targetName: string;
  betType: 'team' | 'golfer';
  proposerPick: string;
  targetPick: string;
  stakeCents: number;
  chargeCents: number;
}): Promise<H2HBet> {
  if (!hasDatabaseUrl()) throw new Error('Database not connected');
  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(
    `INSERT INTO h2h_bets (tournament_slug, proposer_name, target_name, bet_type, proposer_pick, target_pick, stake_cents, charge_cents, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending_payment')
     RETURNING *`,
    [params.tournamentSlug, params.proposerName, params.targetName, params.betType, params.proposerPick, params.targetPick, params.stakeCents, params.chargeCents]
  );
  const r = res.rows[0];
  return {
    id: r.id,
    tournamentSlug: r.tournament_slug,
    proposerName: r.proposer_name,
    targetName: r.target_name,
    betType: r.bet_type,
    proposerPick: r.proposer_pick,
    targetPick: r.target_pick,
    stakeCents: r.stake_cents,
    chargeCents: r.charge_cents,
    status: r.status,
    proposerPaid: false,
    targetPaid: false,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function markH2HPaid(h2hId: number, role: 'proposer' | 'target', paymentIntent?: string): Promise<void> {
  if (!hasDatabaseUrl()) return;
  await ensureSchemaAndSeed();
  const db = getPool();
  if (role === 'proposer') {
    await db.query(
      `UPDATE h2h_bets SET proposer_paid = TRUE, proposer_payment_intent = COALESCE($2, proposer_payment_intent), status = CASE WHEN target_paid THEN 'accepted' ELSE 'open' END WHERE id = $1`,
      [h2hId, paymentIntent || null]
    );
  } else {
    await db.query(
      `UPDATE h2h_bets SET target_paid = TRUE, status = CASE WHEN proposer_paid THEN 'accepted' ELSE status END WHERE id = $1`,
      [h2hId]
    );
  }
}

export async function declineH2HBet(h2hId: number): Promise<void> {
  if (!hasDatabaseUrl()) return;
  await ensureSchemaAndSeed();
  const db = getPool();
  await db.query(`UPDATE h2h_bets SET status = 'declined' WHERE id = $1`, [h2hId]);
}

export async function recordTransaction(params: {
  userName: string;
  tournamentSlug: string;
  type: string;
  description: string;
  amountCents: number;
  status: string;
  stripeRef?: string;
}): Promise<void> {
  if (!hasDatabaseUrl()) return;
  await ensureSchemaAndSeed();
  const db = getPool();
  await db.query(
    `INSERT INTO transactions (user_name, tournament_slug, type, description, amount_cents, status, stripe_ref)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [params.userName.trim(), params.tournamentSlug, params.type, params.description, params.amountCents, params.status, params.stripeRef || '']
  );
}

export async function getUserTransactions(userName: string): Promise<TransactionRecord[]> {
  if (!hasDatabaseUrl()) return [];
  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(
    `SELECT * FROM transactions WHERE LOWER(user_name) = LOWER($1) ORDER BY created_at DESC LIMIT 50`,
    [userName.trim()]
  );
  return res.rows.map(r => ({
    id: r.id,
    userName: r.user_name,
    tournamentSlug: r.tournament_slug,
    type: r.type,
    description: r.description,
    amountCents: r.amount_cents,
    status: r.status,
    stripeRef: r.stripe_ref || '',
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function findOrCreateUserAccount(identifier: string): Promise<{ name: string; mobile: string; email: string; bsb: string; accountNumber: string; avatarConfig: any }> {
  const clean = identifier.trim();
  if (!hasDatabaseUrl()) {
    return { name: clean, mobile: '', email: '', bsb: '', accountNumber: '', avatarConfig: null };
  }
  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(
    `SELECT name, mobile, email, bsb, account_number, avatar_config
     FROM users
     WHERE LOWER(name) = LOWER($1) OR LOWER(email) = LOWER($1) OR REPLACE(mobile, ' ', '') = REPLACE($1, ' ', '')
     LIMIT 1`,
    [clean]
  );
  if (res.rows.length > 0) {
    const r = res.rows[0];
    return {
      name: r.name,
      mobile: r.mobile || '',
      email: r.email || '',
      bsb: r.bsb || '',
      accountNumber: r.account_number || '',
      avatarConfig: r.avatar_config || null,
    };
  }
  const isEmail = clean.includes('@');
  const isPhone = /^[+0-9\s-]{8,}$/.test(clean);
  const nameVal = isEmail ? clean.split('@')[0] : isPhone ? `Player ${clean.slice(-4)}` : clean;
  await db.query(
    `INSERT INTO users (name, mobile, email) VALUES ($1, $2, $3)`,
    [nameVal, isPhone ? clean : '', isEmail ? clean : '']
  );
  return { name: nameVal, mobile: isPhone ? clean : '', email: isEmail ? clean : '', bsb: '', accountNumber: '', avatarConfig: null };
}

export async function updateUserAccount(params: {
  currentName: string;
  name?: string;
  mobile?: string;
  email?: string;
  bsb?: string;
  accountNumber?: string;
  avatarConfig?: any;
}): Promise<void> {
  if (!hasDatabaseUrl()) return;
  await ensureSchemaAndSeed();
  const db = getPool();
  const nextName = (params.name || params.currentName).trim();
  const avatarJson = params.avatarConfig ? JSON.stringify(params.avatarConfig) : null;
  await db.query(
    `UPDATE users
     SET name = $1,
         mobile = COALESCE($2, mobile),
         email = COALESCE($3, email),
         bsb = COALESCE($4, bsb),
         account_number = COALESCE($5, account_number),
         avatar_config = COALESCE($6::jsonb, avatar_config)
     WHERE LOWER(name) = LOWER($7)`,
    [nextName, params.mobile, params.email, params.bsb, params.accountNumber, avatarJson, params.currentName.trim()]
  );
  await db.query(
    `UPDATE sweep_entries
     SET sweeper_name = $1,
         mobile = COALESCE($2, mobile),
         email = COALESCE($3, email),
         bsb = COALESCE($4, bsb),
         account_number = COALESCE($5, account_number),
         avatar_config = COALESCE($6::jsonb, avatar_config)
     WHERE LOWER(sweeper_name) = LOWER($7)`,
    [nextName, params.mobile, params.email, params.bsb, params.accountNumber, avatarJson, params.currentName.trim()]
  );
}

export async function saveDraftVideo(tournamentSlug: string, tier: string, url: string): Promise<Record<string, string>> {
  if (!hasDatabaseUrl()) throw new Error('Database not connected');
  await ensureSchemaAndSeed();
  const db = getPool();
  const res = await db.query(
    `UPDATE tournaments
     SET draft_videos = jsonb_set(COALESCE(draft_videos, '{}'::jsonb), ARRAY[$2], to_jsonb($3::text))
     WHERE slug = $1
     RETURNING draft_videos`,
    [tournamentSlug, tier, url.trim()]
  );
  return res.rows[0]?.draft_videos || {};
}

export async function saveDraftAllocations(
  tournamentSlug: string,
  allocations: Array<{ sweeperNo: string; tier1: string; tier2: string; tier3: string; tier4: string }>
): Promise<void> {
  if (!hasDatabaseUrl()) {
    throw new Error('Database not connected.');
  }
  await ensureSchemaAndSeed();
  const db = getPool();
  for (const alloc of allocations) {
    await db.query(
      `UPDATE sweep_entries
       SET tier1 = $1, tier2 = $2, tier3 = $3, tier4 = $4
       WHERE tournament_slug = $5 AND sweeper_no = $6`,
      [alloc.tier1, alloc.tier2, alloc.tier3, alloc.tier4, tournamentSlug, parseInt(alloc.sweeperNo, 10)]
    );
  }
}
