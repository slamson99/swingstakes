import { NextResponse } from 'next/server';
import { getDraftVideos, saveDraftVideo } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tournament = searchParams.get('tournament') || 'ausopen';
  try {
    const videos = await getDraftVideos(tournament);
    return NextResponse.json({ videos });
  } catch (err: any) {
    return NextResponse.json({ error: err.message, videos: {} }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }
  try {
    const { tournamentSlug, tier, url } = await request.json();
    if (!tournamentSlug || !tier) {
      return NextResponse.json({ error: 'tournamentSlug and tier required' }, { status: 400 });
    }
    const videos = await saveDraftVideo(tournamentSlug, tier, url || '');
    return NextResponse.json({ videos });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
