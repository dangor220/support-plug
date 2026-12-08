import { env } from './config/env.js';
import { db, closeDb } from './db/index.js';
import { buildApp } from './app.js';

const app = buildApp({
  database: db,
  closeDatabase: closeDb,
});

const start = async (): Promise<void> => {
  try {
    await db.execute('SELECT 1');

    app.log.info('Database connection established');

    await app.listen({
      port: env.PORT,
      host: env.HOST,
    });
  } catch (error) {
    app.log.error(error);
    await app.close();
    process.exit(1);
  }
};

const shutdown = async (signal: string): Promise<void> => {
  app.log.info(`Received ${signal}. Shutting down...`);

  try {
    await app.close();
    process.exit(0);
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

await start();
