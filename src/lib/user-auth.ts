import crypto from 'crypto';
import { cookies } from 'next/headers';

export const USER_COOKIE_NAME = 'swingstakes_user';

function getSecret(): string {
  return (process.env.ADMIN_SESSION_SECRET || 'swingstakes_user_hmac_key') + '_user';
}

export function createUserToken(userName: string): string {
  const payload = Buffer.from(JSON.stringify({ name: userName, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyUserToken(token: string | undefined): string | null {
  if (!token) return null;
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed.name || null;
  } catch {
    return null;
  }
}

export async function getAuthenticatedUserName(): Promise<string | null> {
  const store = await cookies();
  return verifyUserToken(store.get(USER_COOKIE_NAME)?.value);
}

export function createOtpChallenge(identifier: string): { code: string; challengeToken: string } {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const exp = Date.now() + 10 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ identifier: identifier.trim(), code, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  return { code, challengeToken: `${payload}.${sig}` };
}

export function verifyOtpChallenge(challengeToken: string, inputCode: string): string | null {
  const dot = challengeToken.lastIndexOf('.');
  if (dot <= 0) return null;
  const payload = challengeToken.slice(0, dot);
  const sig = challengeToken.slice(dot + 1);
  const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (Date.now() > parsed.exp) return null;
    if (String(parsed.code) !== String(inputCode).trim()) return null;
    return parsed.identifier;
  } catch {
    return null;
  }
}
