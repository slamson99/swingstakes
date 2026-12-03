import { NextResponse } from 'next/server';
import {
  deleteSweeperEntry,
  getSweepersByTournament,
  registerSweeperEntry,
  updateSweeperEntry,
} from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';
import { formatAEST } from '@/lib/time';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const context = searchParams.get('tournament') || 'open';

    const { sweepers, source } = await getSweepersByTournament(context);

    return NextResponse.json({
      sweepers,
      source,
      lastSynced: formatAEST(new Date()),
    });
  } catch (error: any) {
    console.error('[API /sweepers] GET error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Public User Registration / Avatar Update (Join Sweep)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tournamentSlug, name, mobile, email, predictedScore, avatarConfig } = body;

    if (!tournamentSlug || !name || !String(name).trim()) {
      return NextResponse.json({ error: 'Name and tournament are required.' }, { status: 400 });
    }

    const sweeper = await registerSweeperEntry({
      tournamentSlug: String(tournamentSlug),
      name: String(name),
      mobile: String(mobile || ''),
      email: String(email || ''),
      predictedScore: String(predictedScore || ''),
      avatarConfig: avatarConfig || null,
    });

    return NextResponse.json({ success: true, sweeper });
  } catch (error: any) {
    console.error('[API /sweepers] POST error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Admin Update (Edit User, Tiers, Paid Status)
export async function PATCH(request: Request) {
  try {
    const isAdmin = await isAdminAuthenticated();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized. Admin login required.' }, { status: 403 });
    }

    const body = await request.json();
    const { tournamentSlug, sweeperId, name, mobile, email, bsb, accountNumber, tier1, tier2, tier3, tier4, paid } = body;

    if (!tournamentSlug || !sweeperId) {
      return NextResponse.json({ error: 'Missing tournamentSlug or sweeperId' }, { status: 400 });
    }

    await updateSweeperEntry({
      tournamentSlug: String(tournamentSlug),
      sweeperNo: String(sweeperId),
      name,
      mobile,
      email,
      bsb,
      accountNumber,
      tier1,
      tier2,
      tier3,
      tier4,
      paid,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[API /sweepers] PATCH error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Admin Delete Sweeper Entry
export async function DELETE(request: Request) {
  try {
    const isAdmin = await isAdminAuthenticated();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized. Admin login required.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const tournamentSlug = searchParams.get('tournament');
    const sweeperId = searchParams.get('sweeperId');

    if (!tournamentSlug || !sweeperId) {
      return NextResponse.json({ error: 'Missing tournament or sweeperId' }, { status: 400 });
    }

    await deleteSweeperEntry(tournamentSlug, sweeperId);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
