import type { FastifyInstance } from 'fastify';
import { publicRoutes } from './public';
import { payRoutes } from './pay';
import { meRoutes } from './me';
import { premiumRoutes } from './premium';
import { goalRoutes } from './goals';
import { mediaRoutes, testRoutes } from './tests';

type RouteModule = (app: FastifyInstance) => Promise<void>;

/** Kirishsiz yo'llar: sozlamalar, Telegram orqali kirish, to'lov tizimlari webhook'lari. */
export const openRoutes: RouteModule[] = [publicRoutes, payRoutes, mediaRoutes];
/** Foydalanuvchi tokeni talab qilinadigan yo'llar. */
export const userRoutes: RouteModule[] = [meRoutes, premiumRoutes, goalRoutes, testRoutes];
/** `/api/admin` — Task 13 da ulanadi. */
export const adminRoutes: RouteModule | null = null;
