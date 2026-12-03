import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getH2HBetById, markH2HPaid, markPaidByStripe, recordTransaction } from '@/lib/db';

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secretKey || !webhookSecret) {
    return NextResponse.json({ error: 'Stripe webhook not configured' }, { status: 500 });
  }

  const stripe = new Stripe(secretKey);
  const sig = request.headers.get('stripe-signature');
  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const rawBody = await request.text();
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err: any) {
    console.error('[Stripe Webhook] Signature verification failed:', err.message);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const { type, h2hBetId, h2hRole, tournamentSlug, sweeperNo, sweeperNos } = session.metadata || {};

    if (type === 'h2h' && h2hBetId && (h2hRole === 'proposer' || h2hRole === 'target')) {
      const piId = typeof session.payment_intent === 'string' ? session.payment_intent : undefined;
      const bet = await getH2HBetById(Number(h2hBetId));
      if (h2hRole === 'target' && bet?.proposerPaymentIntent) {
        try {
          await stripe.paymentIntents.capture(bet.proposerPaymentIntent);
        } catch (capErr: any) {
          console.warn(`[Stripe Webhook] Capture note for H2H #${h2hBetId}:`, capErr.message);
        }
      }
      await markH2HPaid(Number(h2hBetId), h2hRole, piId);
      if (bet) {
        const who = h2hRole === 'proposer' ? bet.proposerName : bet.targetName;
        await recordTransaction({
          userName: who,
          tournamentSlug: tournamentSlug || bet.tournamentSlug,
          type: h2hRole === 'proposer' ? 'h2h_hold' : 'h2h_capture',
          description: `H2H ${bet.proposerPick} vs ${bet.targetPick} (${h2hRole === 'proposer' ? 'Hold Placed' : 'Accepted & Locked'})`,
          amountCents: bet.chargeCents,
          status: h2hRole === 'proposer' ? 'held' : 'paid',
          stripeRef: session.id,
        });
      }
      console.log(`[Stripe Webhook] Marked H2H Bet #${h2hBetId} (${h2hRole}) as PAID.`);
      return NextResponse.json({ received: true });
    }

    let parsedNos: string[] = [];
    if (sweeperNos) {
      try {
        parsedNos = JSON.parse(sweeperNos);
      } catch {
        parsedNos = [];
      }
    }

    if (tournamentSlug && (parsedNos.length > 0 || sweeperNo)) {
      await markPaidByStripe({
        tournamentSlug,
        sweeperNo,
        sweeperNos: parsedNos,
        sessionId: session.id,
        paymentIntent: typeof session.payment_intent === 'string' ? session.payment_intent : undefined,
      });
      const names = (session.metadata?.sweeperName || '').split(',').map(s => s.trim()).filter(Boolean);
      for (const n of names) {
        await recordTransaction({
          userName: n,
          tournamentSlug,
          type: session.metadata?.bundleCount === '4' ? 'season_pass' : 'entry',
          description: `Swingstakes Entry (${session.metadata?.bundleCount || 1}x Event${session.metadata?.includeSidePot === 'true' ? ' + Side-Pot' : ''})`,
          amountCents: Math.round((session.amount_total || 3200) / Math.max(1, names.length)),
          status: 'paid',
          stripeRef: session.id,
        });
      }
      console.log(`[Stripe Webhook] Marked sweepers ${parsedNos.join(',') || sweeperNo} (${tournamentSlug}) as PAID.`);
    }
  }

  return NextResponse.json({ received: true });
}
