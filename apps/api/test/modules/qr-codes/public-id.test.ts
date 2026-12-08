import { describe, expect, it } from 'vitest';

import { generatePublicId } from '../../../src/modules/qr-codes/public-id.js';

describe('generatePublicId', () => {
  it('should generate a 43-character URL-safe identifier', () => {
    const publicId = generatePublicId();

    expect(publicId).toHaveLength(43);
    expect(publicId).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('should generate unique identifiers', () => {
    const identifiers = new Set(
      Array.from({ length: 1_000 }, () => generatePublicId()),
    );

    expect(identifiers.size).toBe(1_000);
  });
});
