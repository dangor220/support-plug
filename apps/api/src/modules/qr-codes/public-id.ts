import { randomBytes } from 'node:crypto';

export function generatePublicId(): string {
  return randomBytes(32).toString('base64url');
}
