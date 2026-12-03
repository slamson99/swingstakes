import { NextResponse } from 'next/server';
import { findOrCreateUserAccount, getUserTransactions, updateUserAccount } from '@/lib/db';
import { createUserToken, getAuthenticatedUserName, USER_COOKIE_NAME } from '@/lib/user-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const userName = await getAuthenticatedUserName();
  if (!userName) {
    return NextResponse.json({ authenticated: false, user: null, transactions: [] });
  }
  try {
    const [user, transactions] = await Promise.all([
      findOrCreateUserAccount(userName),
      getUserTransactions(userName),
    ]);
    return NextResponse.json({ authenticated: true, user, transactions });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const userName = await getAuthenticatedUserName();
  if (!userName) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }
  try {
    const body = await request.json();
    await updateUserAccount({
      currentName: userName,
      name: body.name,
      mobile: body.mobile,
      email: body.email,
      bsb: body.bsb,
      accountNumber: body.accountNumber,
      avatarConfig: body.avatarConfig,
    });
    const nextName = (body.name || userName).trim();
    const user = await findOrCreateUserAccount(nextName);
    const res = NextResponse.json({ success: true, user });
    if (nextName !== userName) {
      res.cookies.set(USER_COOKIE_NAME, createUserToken(nextName), {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 90,
      });
    }
    return res;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
