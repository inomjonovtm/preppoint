import type { FastifyInstance } from 'fastify';
import { publicRoutes } from './public';
import { webAuthRoutes } from './webAuth';
import { payRoutes } from './pay';
import { meRoutes } from './me';
import { premiumRoutes } from './premium';
import { adminRoutes as admin } from './admin';
import { goalRoutes } from './goals';
import { mediaRoutes, testRoutes } from './tests';
import { learnRoutes } from './learn';
import { supportRoutes } from './support';
import { centerRoutes } from './centers';
import { speakingRoutes } from './speaking';
import { sessionRoutes } from './sessions';
import { drillRoutes } from './drills';

type RouteModule = (app: FastifyInstance) => Promise<void>;

/** Kirishsiz yo'llar: sozlamalar, Telegram orqali kirish, brauzerda kirish (bot orqali), to'lov tizimlari webhook'lari. */
export const openRoutes: RouteModule[] = [publicRoutes, webAuthRoutes, payRoutes, mediaRoutes];
/** Foydalanuvchi tokeni talab qilinadigan yo'llar. */
export const userRoutes: RouteModule[] = [meRoutes, premiumRoutes, goalRoutes, testRoutes, learnRoutes, supportRoutes, centerRoutes, speakingRoutes, sessionRoutes, drillRoutes];
/** `/api/admin` — admin panel. */
export const adminRoutes: RouteModule | null = admin;
