import { NextResponse } from 'next/server';
import Stripe from 'stripe';

function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error('STRIPE_SECRET_KEY is not configured in environment variables.');
  }
  return new Stripe(key);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tournamentSlug, sweeperNo, sweeperName, sweeperNos, sweeperNames, email, bundleCount, includeSidePot, h2hBetId, h2hRole, h2hAmountCents, h2hDescription } = body;

    const stripe = getStripe();
    const origin = request.headers.get('origin') || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const currency = (process.env.STRIPE_CURRENCY || 'aud').toLowerCase();

    // H2H Bet Checkout Path
    if (h2hBetId && h2hRole && h2hAmountCents) {
      const isProposerHold = h2hRole === 'proposer';
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer_email: email && String(email).includes('@') ? String(email).trim() : undefined,
        ...(isProposerHold ? { payment_intent_data: { capture_method: 'manual' } } : {}),
        line_items: [
          {
            price_data: {
              currency,
              unit_amount: Number(h2hAmountCents),
              product_data: {
                name: isProposerHold ? `Swingstakes H2H Hold Bet #${h2hBetId}` : `Swingstakes H2H Bet #${h2hBetId}`,
                description: isProposerHold
                  ? `${h2hDescription || 'H2H Matchup'} • HOLD ONLY (Charged only if opponent accepts)`
                  : h2hDescription || 'Head-to-Head Matchup',
              },
            },
            quantity: 1,
          },
        ],
        metadata: {
          type: 'h2h',
          h2hBetId: String(h2hBetId),
          h2hRole: String(h2hRole),
          tournamentSlug: String(tournamentSlug || 'ausopen'),
        },
        success_url: `${origin}/?tab=banter&h2h=paid`,
        cancel_url: `${origin}/?tab=banter&h2h=cancelled`,
      });
      return NextResponse.json({ url: session.url, sessionId: session.id });
    }

    const nos: string[] = Array.isArray(sweeperNos) && sweeperNos.length > 0
      ? sweeperNos.map(String)
      : sweeperNo
        ? [String(sweeperNo)]
        : [];

    const names: string[] = Array.isArray(sweeperNames) && sweeperNames.length > 0
      ? sweeperNames.map(String)
      : sweeperName
        ? [String(sweeperName)]
        : nos.map(n => `Sweeper #${n}`);

    if (!tournamentSlug || nos.length === 0) {
      return NextResponse.json({ error: 'Select at least one sweeper for checkout.' }, { status: 400 });
    }

    const tournamentsCount = [1, 2, 4].includes(Number(bundleCount)) ? Number(bundleCount) : 1;
    // $32 AUD per tournament ($30 prize pool + $2 Stripe & platform buffer)
    const unitAmountCents = Number(process.env.SWEEP_ENTRY_FEE_CENTS || 3200) * tournamentsCount;

    const tournamentTitles: Record<string, string> = {
      masters: 'The Masters 2026',
      pga: 'PGA Championship 2026',
      usopen: 'US Open 2026',
      open: 'The Open 2026',
      ausopen: 'Australian Open 2026',
    };

    const labelNames = names.join(', ');
    const passLabel =
      tournamentsCount === 4
        ? '2027 All 4 Majors Season Pass'
        : tournamentsCount === 2
          ? '2-Tournament Bundle'
          : tournamentTitles[tournamentSlug] || tournamentSlug;

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
      {
        price_data: {
          currency,
          unit_amount: unitAmountCents,
          product_data: {
            name: `Swingstakes — ${passLabel}`,
            description: `Sweepers (${nos.length}): ${labelNames} • Includes Stripe processing`,
          },
        },
        quantity: nos.length,
      },
    ];

    if (includeSidePot) {
      lineItems.push({
        price_data: {
          currency,
          unit_amount: 500 * tournamentsCount,
          product_data: {
            name: `Daily Low Round Side-Pot Add-On`,
            description: `Optional +$5/event daily prize pool (${labelNames})`,
          },
        },
        quantity: nos.length,
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: email && String(email).includes('@') ? String(email).trim() : undefined,
      line_items: lineItems,
      metadata: {
        tournamentSlug: String(tournamentSlug),
        sweeperNos: JSON.stringify(nos),
        sweeperNo: nos[0],
        sweeperName: labelNames,
        bundleCount: String(tournamentsCount),
        includeSidePot: includeSidePot ? 'true' : 'false',
      },
      success_url: `${origin}/join?paid=success&sweeper=${encodeURIComponent(labelNames)}&tournament=${encodeURIComponent(tournamentSlug)}`,
      cancel_url: `${origin}/join?paid=cancelled&tournament=${encodeURIComponent(tournamentSlug)}`,
    });

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (error: any) {
    console.error('[API /stripe/checkout] Error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
