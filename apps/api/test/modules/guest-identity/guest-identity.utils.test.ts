import { describe, expect, it } from 'vitest';

import {
  generateAuthToken,
  hashAuthToken,
  normalizeEmail,
} from '../../../src/modules/guest-identity/guest-identity.utils.js';

describe('Guest identity utilities', () => {
  describe('normalizeEmail', () => {
    it('should trim whitespace and convert email to lowercase', () => {
      expect(normalizeEmail('  John.Doe@Example.COM  ')).toBe(
        'john.doe@example.com',
      );
    });

    it('should reject invalid email addresses', () => {
      expect(() => normalizeEmail('invalid-email')).toThrow();
    });

    it('should reject email addresses longer than 320 characters', () => {
      const email = `${'a'.repeat(310)}@example.com`;

      expect(() => normalizeEmail(email)).toThrow();
    });
  });

  describe('generateAuthToken', () => {
    it('should generate a non-empty URL-safe token', () => {
      const token = generateAuthToken();

      expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(token.length).toBeGreaterThanOrEqual(40);
    });

    it('should generate unique tokens', () => {
      expect(generateAuthToken()).not.toBe(generateAuthToken());
    });
  });

  describe('hashAuthToken', () => {
    it('should return a SHA-256 hexadecimal hash', () => {
      const hash = hashAuthToken('test-token');

      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });

    it('should return the same hash for the same token', () => {
      expect(hashAuthToken('test-token')).toBe(
        hashAuthToken('test-token'),
      );
    });

    it('should return different hashes for different tokens', () => {
      expect(hashAuthToken('token-one')).not.toBe(
        hashAuthToken('token-two'),
      );
    });
  });
});
