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
    const url = `https://site.api.espn.com/apis/site/v2/sports/golf/leaderboard${leagueParam}`;

    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error('Failed to fetch from ESPN');
    }
    const data = await res.json();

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

    const leaderboard = competitors.map((c: any) => {
      const athlete = c.athlete || {};
      const scores = c.linescores || [];
      const status = c.status || {};
      const isCut = status.type?.description === 'Cut' || status.type?.id === '3';

      const r1 = scores[0]?.value || 0;
      const r2 = scores[1]?.value || 0;
      const r3 = scores[2]?.value || 0;
      const r4 = scores[3]?.value || 0;
      const movement = c.movement || 0;

      const fullLinescores = scores.map((s: any) => {
        let dv = s.displayValue;
        if (!dv && s.value) {
          const diff = s.value - coursePar;
          dv = diff > 0 ? `+${diff}` : diff === 0 ? 'E' : `${diff}`;
        }
        return {
          period: s.period,
          value: s.value,
          displayValue: dv,
          inScore: s.inScore,
          outScore: s.outScore,
        };
      });

      return {
        id: athlete.id,
        name: athlete.displayName,
        headshot: athlete.headshot?.href || '',
        flag: athlete.flag?.href || '',
        country: athlete.flag?.alt || '',
        position: c.status?.position?.displayName || '-',
        movement,
        score: c.score || 'E',
        r1,
        r2,
        r3,
        r4,
        linescores: fullLinescores,
        isCut,
        status: status.type?.description || 'Active',
        statusObj: status,
        thru: status.displayValue || '',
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
