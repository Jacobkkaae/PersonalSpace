import { createHash, randomBytes } from 'node:crypto';

import { and, eq, gt, lte, or } from 'drizzle-orm';

import { database } from '../database/client.js';
import { sessions, users } from '../database/schema.js';
import { dummyPasswordHash, hashPassword, verifyPassword } from './password.js';

const dayMs = 24 * 60 * 60 * 1000;
const sessionDurationMs = 30 * dayMs;
const maximumLifetimeMs = 90 * dayMs;
const renewalIntervalMs = dayMs;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function createUser(
  email: string,
  password: string,
): Promise<{ id: string; email: string }> {
  const [user] = await database
    .insert(users)
    .values({
      email: normalizeEmail(email),
      passwordHash: await hashPassword(password),
    })
    .returning({
      id: users.id,
      email: users.email,
    });

  return user;
}

export async function authenticateUser(
  email: string,
  password: string,
): Promise<{ id: string; email: string } | null> {
  const [user] = await database
    .select({
      id: users.id,
      email: users.email,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, normalizeEmail(email)))
    .limit(1);

  const passwordMatches = await verifyPassword(password, user?.passwordHash ?? dummyPasswordHash);
  if (!user || !passwordMatches) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
  };
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + sessionDurationMs);

  await database.transaction(async (transaction) => {
    await transaction
      .delete(sessions)
      .where(
        or(
          lte(sessions.expiresAt, now),
          lte(sessions.createdAt, new Date(now.getTime() - maximumLifetimeMs)),
        ),
      );
    await transaction.insert(sessions).values({
      userId,
      tokenHash: hashSessionToken(token),
      createdAt: now,
      expiresAt,
    });
  });

  return { token, expiresAt };
}

export async function getUserFromSessionToken(token: string) {
  const now = Date.now();
  const [session] = await database
    .select({
      id: sessions.id,
      createdAt: sessions.createdAt,
      expiresAt: sessions.expiresAt,
      user: { id: users.id, email: users.email },
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, hashSessionToken(token)),
        gt(sessions.expiresAt, new Date(now)),
        gt(sessions.createdAt, new Date(now - maximumLifetimeMs)),
      ),
    )
    .limit(1);

  if (!session) return null;

  const currentExpiry = session.expiresAt.getTime();
  const absoluteExpiry = session.createdAt.getTime() + maximumLifetimeMs;
  // Before the cap, the stored expiry also tells us when the session was last renewed.
  const renewalDue = now >= currentExpiry - sessionDurationMs + renewalIntervalMs;
  if (!renewalDue || currentExpiry >= absoluteExpiry) {
    return { user: session.user, renewedUntil: null };
  }

  const renewedUntil = new Date(Math.min(now + sessionDurationMs, absoluteExpiry));
  // Only one of several simultaneous requests should advance the expiry.
  const [updated] = await database
    .update(sessions)
    .set({ expiresAt: renewedUntil })
    .where(and(eq(sessions.id, session.id), eq(sessions.expiresAt, session.expiresAt)))
    .returning({ id: sessions.id });

  return { user: session.user, renewedUntil: updated ? renewedUntil : null };
}

export async function deleteSession(token: string): Promise<void> {
  await database.delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(token)));
}
