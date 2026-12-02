import { NextResponse } from 'next/server';
import { getBanterMessages, postBanterMessage, reactBanterMessage } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tournament = searchParams.get('tournament') || 'ausopen';
  try {
    const messages = await getBanterMessages(tournament);
    return NextResponse.json({ messages });
  } catch (err: any) {
    return NextResponse.json({ error: err.message, messages: [] }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { tournamentSlug, authorName, message } = await request.json();
    if (!tournamentSlug || !authorName?.trim() || !message?.trim()) {
      return NextResponse.json({ error: 'Author and message required' }, { status: 400 });
    }
    const created = await postBanterMessage(tournamentSlug, authorName, message);
    return NextResponse.json({ message: created });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, emoji } = await request.json();
    if (!id || !emoji) {
      return NextResponse.json({ error: 'Message ID and emoji required' }, { status: 400 });
    }
    const reactions = await reactBanterMessage(Number(id), String(emoji));
    return NextResponse.json({ reactions });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
