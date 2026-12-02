import { NextResponse } from 'next/server';
import { saveDraftAllocations } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/auth';

export async function POST(request: Request) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const { tournamentSlug, allocations } = await request.json();
    if (!tournamentSlug || !Array.isArray(allocations)) {
      return NextResponse.json({ error: 'Invalid draft payload' }, { status: 400 });
    }
    await saveDraftAllocations(tournamentSlug, allocations);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
