import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

export type SessionRole = 'admin' | 'student';

export interface SessionPayload {
  sub: string; // user/student numeric ID as string
  role: SessionRole;
  name: string;
  identifier: string; // username for admin, studentId for student
}

const SESSION_COOKIE = 'att_session';

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET || 'dev-only-insecure-secret-change-me-in-production';
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.sub !== 'string' ||
      (payload.role !== 'admin' && payload.role !== 'student') ||
      typeof payload.name !== 'string' ||
      typeof payload.identifier !== 'string'
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      role: payload.role,
      name: payload.name,
      identifier: payload.identifier,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await createSessionToken(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireAdmin(): Promise<SessionPayload | null> {
  const session = await getSession();
  if (!session || session.role !== 'admin') return null;
  return session;
}

export async function requireStudent(): Promise<SessionPayload | null> {
  const session = await getSession();
  if (!session || session.role !== 'student') return null;
  return session;
}
