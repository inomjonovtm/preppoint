import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AppConfig, AuthTelegramRes } from '@marra/shared';
import { APP_NAME, MIN_AGE } from '@marra/shared';
import { config } from '../../config';
import { InitDataError, parseDevInitData, validateInitData, type ParsedInitData } from '../../auth/initData';
import { signUserToken } from '../../auth/jwt';
import { rateLimited, unauthorized } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
import { findOrCreateTelegramUser, syncBanCache, toMe } from '../../services/users';
import { track } from '../../services/events';
import { botToken, botUsername, loadSettings, maintenanceExempt, miniAppShortName, settings } from '../../services/settings';
import { enabledProviders, planUzs } from '../../services/payments';
import { planStars } from '../../services/subscription';
import { legalDoc } from '../../services/legal';
import { notFound } from '../../lib/errors';

/** Kirishsiz yo'llar: ilova sozlamalari va Telegram orqali kirish. */
export async function publicRoutes(app: FastifyInstance) {
  app.get('/config', async (): Promise<AppConfig> => {
    await loadSettings();
    return {
      appName: APP_NAME,
      botUsername: botUsername(),
      miniAppShortName: miniAppShortName(),
      minAge: MIN_AGE,
      supportUsername: settings.str('app.supportUsername') || config.SUPPORT_USERNAME || null,
      maintenance: settings.bool('app.maintenance') ? settings.str('app.maintenanceText') || 'Texnik ishlar' : null,
      plansUzs: { pro: { monthly: planUzs('monthly'), yearly: planUzs('yearly') } },
      plansStars: { pro: { monthly: planStars('monthly'), yearly: planStars('yearly') } },
      payMethods: enabledProviders(),
      free: { mocksPerMonth: settings.num('free.mocksPerMonth'), planDays: settings.num('free.planDays') },
    };
  });

  app.get('/legal/:doc', async (req) => {
    const { doc } = z.object({ doc: z.string().max(20) }).parse(req.params);
    await loadSettings();
    const d = legalDoc(doc);
    if (!d) throw notFound();
    return d;
  });

  app.post('/auth/telegram', async (req): Promise<AuthTelegramRes> => {
    // IP bo'yicha cheklov yumshoq: bitta operator NAT'i ortida minglab foydalanuvchi bo'lishi mumkin.
    // Qat'iy cheklov — tekshirilgan Telegram foydalanuvchi id si bo'yicha (pastda).
    if (!(await hit(`authip:${req.ip}`, 'authIp'))) throw rateLimited();
    const { initData } = z.object({ initData: z.string().min(1).max(4096) }).parse(req.body);

    let parsed: ParsedInitData;
    const dev = config.DEV_AUTH && initData.startsWith('dev:') ? parseDevInitData(initData) : null;
    if (dev) parsed = dev;
    else {
      try {
        parsed = validateInitData(initData, botToken(), config.INIT_DATA_MAX_AGE_SEC);
      } catch (e) {
        throw unauthorized(e instanceof InitDataError ? e.message : "initData noto'g'ri");
      }
    }
    if (!(await hit(`tg:${parsed.user.id}`, 'auth'))) throw rateLimited();

    const { user, isNew } = await findOrCreateTelegramUser(parsed.user);
    if (user.isBanned) await syncBanCache(user.id, true);
    if (isNew) track(user.id, 'signup', { via: 'app' });
    track(user.id, 'session', { startParam: parsed.startParam ?? '' });
    // Bloklangan foydalanuvchi ham token oladi: klient blok ekranini ko'rsatadi, boshqa yo'llar 403 qaytaradi.
    return {
      token: signUserToken(user.id, user.telegramId),
      expiresIn: config.JWT_TTL_SEC,
      user: await toMe(user),
      isNew,
      startParam: parsed.startParam ?? null,
      maintenanceBypass: maintenanceExempt(user.telegramId.toString()),
    };
  });
}
