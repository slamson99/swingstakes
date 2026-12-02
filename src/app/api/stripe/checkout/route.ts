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
    const { tournamentSlug, sweeperNo, sweeperName, email } = body;

    if (!tournamentSlug || !sweeperNo || !sweeperName) {
      return NextResponse.json({ error: 'Missing sweeper details for checkout.' }, { status: 400 });
    }

    const stripe = getStripe();
    const origin = request.headers.get('origin') || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const currency = (process.env.STRIPE_CURRENCY || 'aud').toLowerCase();
    const amountCents = Number(process.env.SWEEP_ENTRY_FEE_CENTS || 3000);

    const tournamentTitles: Record<string, string> = {
      masters: 'The Masters 2026',
      pga: 'PGA Championship 2026',
      usopen: 'US Open 2026',
      open: 'The Open 2026',
    };

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: email && String(email).includes('@') ? String(email).trim() : undefined,
      line_items: [
        {
          price_data: {
            currency,
            unit_amount: amountCents,
            product_data: {
              name: `Swingstakes Entry — ${tournamentTitles[tournamentSlug] || tournamentSlug}`,
              description: `Sweeper #${sweeperNo}: ${sweeperName}`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        tournamentSlug: String(tournamentSlug),
        sweeperNo: String(sweeperNo),
        sweeperName: String(sweeperName),
      },
      success_url: `${origin}/join?paid=success&sweeper=${encodeURIComponent(sweeperName)}&tournament=${encodeURIComponent(tournamentSlug)}`,
      cancel_url: `${origin}/join?paid=cancelled&tournament=${encodeURIComponent(tournamentSlug)}`,
    });

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (error: any) {
    console.error('[API /stripe/checkout] Error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
