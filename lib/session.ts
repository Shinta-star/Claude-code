import { getIronSession, SessionOptions } from 'iron-session';
import { cookies } from 'next/headers';

export type SessionData = {
  userId?: number;
  username?: string;
  displayName?: string;
};

const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET || 'meishi-scanner-secret-key-32chars!!',
  cookieName: 'meishi_session',
  cookieOptions: { secure: process.env.NODE_ENV === 'production', httpOnly: true },
};

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}
