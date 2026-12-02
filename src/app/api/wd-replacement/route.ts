import { NextResponse } from 'next/server';
import { getPool, getSweepersByTournament, getTournamentConfig, hasDatabaseUrl, ensureSchemaAndSeed } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tournament = searchParams.get('tournament') || 'ausopen';

  try {
    const config = await getTournamentConfig(tournament);
    const leagueParam = config.espnLeague ? `?league=${encodeURIComponent(config.espnLeague)}` : '';
    const espnUrl = `https://site.api.espn.com/apis/site/v2/sports/golf/leaderboard${leagueParam}`;

    const [espnRes, { sweepers }] = await Promise.all([
      fetch(espnUrl, { cache: 'no-store' }),
      getSweepersByTournament(tournament),
    ]);

    const espnData = await espnRes.json();
    const event =
      (config.espnEventId
        ? espnData.events?.find((e: any) => String(e.id) === String(config.espnEventId))
        : null) || espnData.events?.[0];

    const competitors: any[] = event?.competitions?.[0]?.competitors || [];
    const teeOffIso: string = event?.date || '';
    const teeOffMs = teeOffIso ? new Date(teeOffIso).getTime() : 0;
    const isWithinOneHour = teeOffMs > 0 && Date.now() >= teeOffMs - 60 * 60 * 1000;

    // Active non-WD golfers
    const activeField = competitors
      .filter((c) => {
        const desc = String(c.status?.type?.description || '').toLowerCase();
        const name = String(c.status?.type?.name || '').toLowerCase();
        return !desc.includes('withdraw') && desc !== 'wd' && !name.includes('withdraw');
      })
      .map((c, idx) => ({
        name: String(c.athlete?.displayName || ''),
        rank: idx + 1,
      }))
      .filter((x) => x.name);

    const activeNamesSet = new Set(activeField.map((f) => f.name.toLowerCase()));

    // All currently owned golfer names
    const ownedSet = new Set<string>();
    for (const s of sweepers) {
      [s.tier1, s.tier2, s.tier3, s.tier4].forEach((p) => {
        if (p && p.trim()) ownedSet.add(p.trim().toLowerCase());
      });
    }

    const availableBackups = activeField
      .filter((f) => !ownedSet.has(f.name.toLowerCase()))
      .map((f) => f.name);

    const top3Backups = availableBackups.slice(0, 3);

    // Find drafted golfers who are WD or no longer in active field (only if field is loaded)
    const affected: Array<{
      sweeperId: string;
      sweeperName: string;
      mobile: string;
      tierKey: 'tier1' | 'tier2' | 'tier3' | 'tier4';
      withdrawnGolfer: string;
      top3Backups: string[];
    }> = [];

    if (activeField.length > 0) {
      for (const s of sweepers) {
        (['tier1', 'tier2', 'tier3', 'tier4'] as const).forEach((tk) => {
          const gName = (s[tk] || '').trim();
          if (gName && !activeNamesSet.has(gName.toLowerCase())) {
            affected.push({
              sweeperId: s.id,
              sweeperName: s.name,
              mobile: s.mobile || '',
              tierKey: tk,
              withdrawnGolfer: gName,
              top3Backups,
            });
          }
        });
      }
    }

    return NextResponse.json({
      affected,
      top3Backups,
      availableBackups,
      teeOffIso,
      isWithinOneHour,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ error: 'Database not connected' }, { status: 500 });
  }
  await ensureSchemaAndSeed();
  const db = getPool();

  try {
    const body = await request.json();
    const { tournamentSlug, sweeperId, tierKey, newGolfer, action } = body;

    if (!tournamentSlug) {
      return NextResponse.json({ error: 'tournamentSlug required' }, { status: 400 });
    }

    if (action === 'auto-assign') {
      // Fetch current affected & auto-assign top available golfer sequentially
      const origin = request.headers.get('origin') || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
      const checkRes = await fetch(`${origin}/api/wd-replacement?tournament=${encodeURIComponent(tournamentSlug)}`, { cache: 'no-store' });
      const checkData = await checkRes.json();
      const affected = checkData.affected || [];
      const backups: string[] = [...(checkData.availableBackups || [])];
      const assigned: Array<{ sweeperName: string; from: string; to: string }> = [];

      for (const item of affected) {
        const replacement = backups.shift();
        if (!replacement) break;
        await db.query(
          `UPDATE sweep_entries SET ${item.tierKey} = $1 WHERE tournament_slug = $2 AND sweeper_no = $3`,
          [replacement, tournamentSlug, parseInt(item.sweeperId, 10)]
        );
        assigned.push({ sweeperName: item.sweeperName, from: item.withdrawnGolfer, to: replacement });
      }

      return NextResponse.json({ success: true, assigned });
    }

    if (!sweeperId || !['tier1', 'tier2', 'tier3', 'tier4'].includes(tierKey) || !newGolfer) {
      return NextResponse.json({ error: 'Invalid replacement parameters' }, { status: 400 });
    }

    await db.query(
      `UPDATE sweep_entries SET ${tierKey} = $1 WHERE tournament_slug = $2 AND sweeper_no = $3`,
      [String(newGolfer).trim(), tournamentSlug, parseInt(sweeperId, 10)]
    );

    return NextResponse.json({ success: true, newGolfer });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
