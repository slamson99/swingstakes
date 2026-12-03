import { NextResponse } from 'next/server';
import { formatAEST } from '@/lib/time';
import { getTournamentConfig } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tournament = searchParams.get('tournament') || 'ausopen';

  try {
    const config = await getTournamentConfig(tournament);
    const leagueParam = config.espnLeague ? `?league=${encodeURIComponent(config.espnLeague)}` : '';
    const primaryUrl = `https://site.api.espn.com/apis/site/v2/sports/golf/leaderboard${leagueParam}`;
    const backupUrl = config.espnLeague
      ? `https://site.api.espn.com/apis/site/v2/sports/golf/${encodeURIComponent(config.espnLeague)}/scoreboard`
      : `https://site.api.espn.com/apis/site/v2/sports/golf/scoreboard`;

    let data: any = null;
    for (const url of [primaryUrl, backupUrl]) {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json?.events?.length > 0) {
            data = json;
            break;
          }
        }
      } catch {
        // Try next backup endpoint
      }
    }

    if (!data || !data.events || data.events.length === 0) {
      return NextResponse.json({ error: 'No active events found' }, { status: 404 });
    }

    const event =
      (config.espnEventId
        ? data.events.find((e: any) => String(e.id) === String(config.espnEventId))
        : null) || data.events[0];

    const tournamentName = event.name;
    const competitors = event.competitions?.[0]?.competitors || [];
    const course = event.courses?.[0];
    const coursePar =
      course?.shotsToPar ||
      course?.par ||
      (tournamentName.toLowerCase().includes('pga championship') ? 70 : 72);

    const toStr = (v: any, fallback = ''): string => {
      if (v == null) return fallback;
      if (typeof v === 'object') {
        if (v.displayValue != null) return String(v.displayValue);
        if (v.value != null) return String(v.value);
        return fallback;
      }
      return String(v);
    };

    const toNum = (v: any, fallback = 0): number => {
      if (v == null) return fallback;
      if (typeof v === 'object') {
        const n = Number(v.value ?? v.displayValue);
        return isNaN(n) ? fallback : n;
      }
      const n = Number(v);
      return isNaN(n) ? fallback : n;
    };

    const leaderboard = competitors.map((c: any) => {
      const athlete = c.athlete || {};
      const scores = c.linescores || [];
      const status = c.status || {};
      const isCut = status.type?.description === 'Cut' || status.type?.id === '3';

      const r1 = toNum(scores[0]?.value, 0);
      const r2 = toNum(scores[1]?.value, 0);
      const r3 = toNum(scores[2]?.value, 0);
      const r4 = toNum(scores[3]?.value, 0);
      const movement = toNum(c.movement, 0);

      const fullLinescores = scores.map((s: any) => {
        const valNum = toNum(s.value, 0);
        let dv = toStr(s.displayValue, '');
        if (!dv && valNum) {
          const diff = valNum - coursePar;
          dv = diff > 0 ? `+${diff}` : diff === 0 ? 'E' : `${diff}`;
        }
        return {
          period: toNum(s.period, 1),
          value: valNum,
          displayValue: dv,
          inScore: toStr(s.inScore, '-'),
          outScore: toStr(s.outScore, '-'),
        };
      });

      return {
        id: toStr(athlete.id, String(Math.random())),
        name: toStr(athlete.displayName, 'Unknown'),
        headshot: athlete.headshot?.href || '',
        flag: athlete.flag?.href || '',
        country: toStr(athlete.flag?.alt, ''),
        position: toStr(c.status?.position?.displayName, '-'),
        movement,
        score: toStr(c.score, 'E'),
        r1,
        r2,
        r3,
        r4,
        linescores: fullLinescores,
        isCut,
        status: toStr(status.type?.description, 'Active'),
        statusObj: status,
        thru: toStr(status.displayValue, ''),
      };
    });

    const eventStatus = event.status?.type?.id || '1';
    const eventStatusName = event.status?.type?.name || 'STATUS_SCHEDULED';
    const isFinal = eventStatus === '3' || eventStatusName === 'STATUS_FINAL';

    return NextResponse.json({
      tournamentName,
      courseName: course?.name || config.courseName,
      courseLocation: config.courseLocation,
      courseType: config.courseType,
      coursePar,
      courseLat: config.courseLat,
      courseLon: config.courseLon,
      leaderboard,
      isFinal,
      lastSynced: formatAEST(new Date()),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
