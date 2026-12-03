import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createH2HBet, declineH2HBet, getH2HBetById, getH2HBets, recordTransaction } from '@/lib/db';

export const dynamic = 'force-dynamic';

export function computeH2HChargeCents(stakeDollars: number): { stakeCents: number; chargeCents: number } {
  const stakeCents = Math.max(500, Math.round(stakeDollars * 100));
  // Round up to whole dollar covering Stripe (1.75% + $0.30) + ~5% commissioner cut
  const chargeCents = Math.ceil((stakeCents * 1.07 + 30) / 100) * 100;
  return { stakeCents, chargeCents };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tournament = searchParams.get('tournament') || 'ausopen';
  try {
    const bets = await getH2HBets(tournament);
    return NextResponse.json({ bets });
  } catch (err: any) {
    return NextResponse.json({ error: err.message, bets: [] }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tournamentSlug, proposerName, targetName, betType, proposerPick, targetPick, stakeDollars, scoreGap, maxAllowedGap, hasCut } = body;

    if (!tournamentSlug || !proposerName || !targetName || !proposerPick || !targetPick) {
      return NextResponse.json({ error: 'All H2H fields are required' }, { status: 400 });
    }
    if (proposerName.toLowerCase() === targetName.toLowerCase()) {
      return NextResponse.json({ error: 'You cannot challenge yourself!' }, { status: 400 });
    }
    if (hasCut) {
      return NextResponse.json({ error: 'Cannot propose an H2H bet on a golfer who has missed the cut.' }, { status: 400 });
    }
    if (typeof scoreGap === 'number' && typeof maxAllowedGap === 'number' && scoreGap > maxAllowedGap) {
      return NextResponse.json(
        { error: `Gap of ${scoreGap} strokes exceeds the reasonable swing limit (${maxAllowedGap} strokes) for this stage.` },
        { status: 400 }
      );
    }

    const { stakeCents, chargeCents } = computeH2HChargeCents(Number(stakeDollars) || 20);
    const bet = await createH2HBet({
      tournamentSlug,
      proposerName,
      targetName,
      betType: betType === 'golfer' ? 'golfer' : 'team',
      proposerPick,
      targetPick,
      stakeCents,
      chargeCents,
    });

    return NextResponse.json({ bet });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { h2hId, action } = await request.json();
    if (!h2hId) return NextResponse.json({ error: 'h2hId required' }, { status: 400 });
    if (action === 'decline' || action === 'cancel') {
      const bet = await getH2HBetById(Number(h2hId));
      if (bet?.proposerPaymentIntent && process.env.STRIPE_SECRET_KEY) {
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        try {
          await stripe.paymentIntents.cancel(bet.proposerPaymentIntent);
        } catch {
          // If already captured, issue full refund instead
          await stripe.refunds.create({ payment_intent: bet.proposerPaymentIntent }).catch(() => {});
        }
      }
      await declineH2HBet(Number(h2hId));
      if (bet) {
        await recordTransaction({
          userName: bet.proposerName,
          tournamentSlug: bet.tournamentSlug,
          type: 'h2h_release',
          description: `H2H Hold Released (${bet.proposerPick} vs ${bet.targetPick}) — $0 Charged`,
          amountCents: bet.chargeCents,
          status: 'released',
          stripeRef: bet.proposerPaymentIntent || '',
        });
      }
      return NextResponse.json({ success: true, released: true });
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
