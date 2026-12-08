import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(currentDir, '../../../../');

const envPath = resolve(projectRoot, '.env.test');
const result = config({ path: envPath });

if (result.error) {
  throw new Error('Integration test environment file .env.test is required');
}

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL is required');
}

let databaseUrl: URL;

try {
  databaseUrl = new URL(testDatabaseUrl);
} catch {
  throw new Error('TEST_DATABASE_URL must be a valid URL');
}

if (databaseUrl.protocol !== 'postgresql:') {
  throw new Error('TEST_DATABASE_URL must use PostgreSQL');
}

const databaseName = decodeURIComponent(
  databaseUrl.pathname.replace(/^\/+/, ''),
);

if (databaseName !== 'supportplug_test') {
  throw new Error(
    'Integration tests can only run against supportplug_test',
  );
}

process.env.DATABASE_URL = testDatabaseUrl;
