import Fastify from 'fastify';
import type { db } from './db/index.js';

type BuildAppOptions = {
  database?: typeof db;
  closeDatabase?: () => Promise<void>;
};

declare module 'fastify' {
  interface FastifyInstance {
    db: typeof db | null;
  }
}

export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({
    logger: true,
  });

  app.decorate('db', options.database ?? null);

  if (options.closeDatabase) {
    app.addHook('onClose', async () => {
      await options.closeDatabase?.();
    });
  }

  app.get('/health', async () => {
    return {
      status: 'ok',
    };
  });

  return app;
}
