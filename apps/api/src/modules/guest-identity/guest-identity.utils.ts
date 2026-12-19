import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';

const emailSchema = z.string().trim().email().max(320);

/**
 * Normalizes an email address for guest identity lookup.
 */
export function normalizeEmail(email: string): string {
  return emailSchema.parse(email).toLowerCase();
}

/**
 * Generates a cryptographically secure opaque token.
 * The raw token must only be sent to the user, never stored in the database.
 */
export function generateAuthToken(): string {
  return randomBytes(32).toString('base64url');
}

/**
 * Returns the SHA-256 hash of an authentication token.
 * Only this hash should be persisted.
 */
export function hashAuthToken(token: string): string {
  return createHash('sha256')
    .update(token, 'utf8')
    .digest('hex');
}
