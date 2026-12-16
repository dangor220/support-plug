import { config } from 'dotenv';
import { z } from 'zod';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(currentDir, '../../../../');

config({
  path: resolve(projectRoot, '.env'),
});

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().int().positive().default(3001),
  HOST: z.string().default('0.0.0.0'),
  GUEST_MAGIC_LINK_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  GUEST_PENDING_SUBMISSION_TTL_SECONDS: z.coerce.number().int().positive().default(1800),
});

export const env = envSchema.parse(process.env);