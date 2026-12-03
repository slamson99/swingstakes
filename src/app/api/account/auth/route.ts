import { NextResponse } from 'next/server';
import { findOrCreateUserAccount } from '@/lib/db';
import { createOtpChallenge, createUserToken, USER_COOKIE_NAME, verifyOtpChallenge } from '@/lib/user-auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, identifier, challengeToken, code } = body;

    if (action === 'request-otp') {
      if (!identifier || !String(identifier).trim()) {
        return NextResponse.json({ error: 'Enter your Name, Mobile, or Email' }, { status: 400 });
      }
      const { code: otpCode, challengeToken: token } = createOtpChallenge(String(identifier));
      return NextResponse.json({
        success: true,
        challengeToken: token,
        demoCode: otpCode, // Shown in-app when SMS/email provider isn't wired
      });
    }

    if (action === 'verify-otp') {
      if (!challengeToken || !code) {
        return NextResponse.json({ error: 'Enter the 6-digit verification code' }, { status: 400 });
      }
      const verifiedIdentifier = verifyOtpChallenge(String(challengeToken), String(code));
      if (!verifiedIdentifier) {
        return NextResponse.json({ error: 'Invalid or expired code' }, { status: 403 });
      }
      const account = await findOrCreateUserAccount(verifiedIdentifier);
      const token = createUserToken(account.name);
      const res = NextResponse.json({ authenticated: true, user: account });
      res.cookies.set(USER_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 90,
      });
      return res;
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete(USER_COOKIE_NAME);
  return res;
}
