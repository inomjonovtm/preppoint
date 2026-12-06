import type { FastifyInstance } from 'fastify';

/**
 * Admin: savol shikoyatlari (/reports), test tahlili (/tests/:id/analysis), AI generator (/ai/generate).
 * Shartnoma: packages/shared/src/admin.ts («Sifat» bo'limi).
 */
export async function adminQualityRoutes(_app: FastifyInstance): Promise<void> {}
