import Fastify from 'fastify';
import type { db } from './db/index.js';

import {
  resolvePublicQr,
  QrResolutionError,
} from './modules/qr-codes/qr-resolution.service.js';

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

  app.get<{ Params: { publicId: string } }>(
    '/public/qr/:publicId',
    async (request, reply) => {
      if (!app.db) {
        return reply.code(503).send({
          error: 'SERVICE_UNAVAILABLE',
        });
      }

      try {
        const result = await resolvePublicQr(app.db, request.params.publicId);

        return reply.code(200).send(result);
      } catch (error) {
        if (error instanceof QrResolutionError) {
          if (error.code === 'QR_NOT_FOUND') {
            return reply.code(404).send({
              error: 'QR_NOT_FOUND',
            });
          }

          return reply.code(410).send({
            error: 'QR_UNAVAILABLE',
          });
        }

        throw error;
      }
    },
  );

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
