import { cookies } from 'next/headers';
import crypto from 'crypto';

const SECRET = process.env.SESSION_SECRET || 'cohorta-dev-secret-change-me';
const COOKIE_NAME = 'cohorta_session';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function sign(userId) {
  return crypto.createHmac('sha256', SECRET).update(userId).digest('hex');
}

export function createSessionToken(userId) {
  return `${userId}.${sign(userId)}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [userId, sig] = token.split('.');
  if (!userId || !sig) return null;
  const expected = sign(userId);
  if (sig.length !== expected.length) return null;
  const ok = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  return ok ? userId : null;
}

// Read the current user id from the request cookie jar.
// Safe to call from Server Components, layouts, and Route Handlers.
export function getCurrentUserId() {
  const store = cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  return verifySessionToken(raw);
}

// Only callable from Route Handlers / Server Actions (where cookies() is mutable).
export function setSessionCookie(userId) {
  cookies().set(COOKIE_NAME, createSessionToken(userId), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export function clearSessionCookie() {
  cookies().delete(COOKIE_NAME);
}
