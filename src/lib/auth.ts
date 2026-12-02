import crypto from 'crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'swingstakes_admin';

function getPasscode(): string {
  return process.env.ADMIN_PASSCODE || '5225';
}

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || getPasscode() + '_swingstakes_hmac_key';
}

export function verifyPasscode(input: string): boolean {
  const expected = getPasscode();
  if (!input || input.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(input), Buffer.from(expected));
}

export function createAdminToken(): string {
  const payload = `admin:${Date.now()}`;
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  const lastDot = token.lastIndexOf('.');
  if (lastDot <= 0) return false;
  const payload = token.slice(0, lastDot);
  const sig = token.slice(lastDot + 1);
  const expectedSig = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  if (sig.length !== expectedSig.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
