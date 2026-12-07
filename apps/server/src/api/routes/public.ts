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
import { legalDoc, metricaId } from '../../services/legal';
import { notFound } from '../../lib/errors';
import { aiStatus } from '../../services/ai/budget';
import { verifyUserToken } from '../../auth/jwt';
import { attachReferrer } from '../../services/referral';
import { cleanPlatform, openTelegramSession } from '../../services/sessions';
import { prisma } from '../../db';

/** Ilova xatosi hisoboti: hajm cheklangan; stack saqlashda qisqartiriladi. */
const clientErrorZ = z.object({
  message: z.string().trim().min(1).max(2000),
  stack: z.string().max(50_000).optional(),
  url: z.string().max(2000).optional(),
});
const STACK_KEEP = 4000;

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
      free: { mocksPerMonth: settings.num('free.mocksPerMonth'), planDays: settings.num('free.planDays'), practicePerDay: settings.num('free.practicePerDay') },
      analytics: { yandexMetrica: metricaId() },
      ai: aiStatus(),
    };
  });

  app.get('/legal/:doc', async (req) => {
    const { doc } = z.object({ doc: z.string().max(20) }).parse(req.params);
    await loadSettings();
    const d = legalDoc(doc);
    if (!d) throw notFound();
    return d;
  });

  /** Mini App'dagi JS xatolari (kirishsiz; IP bo'yicha cheklangan). Token bo'lsa foydalanuvchi ham yoziladi. */
  app.post('/client-error', { bodyLimit: 64 * 1024 }, async (req) => {
    if (!(await hit(`ce:${req.ip}`, 'clientError'))) throw rateLimited();
    const b = clientErrorZ.parse(req.body);
    const h = req.headers.authorization;
    const userId = h?.startsWith('Bearer ') ? verifyUserToken(h.slice(7))?.sub ?? null : null;
    await prisma.event.create({
      data: {
        userId,
        name: 'client_error',
        props: { message: b.message, stack: (b.stack ?? '').slice(0, STACK_KEEP), url: b.url ?? '', ua: String(req.headers['user-agent'] ?? '').slice(0, 300) },
      },
    });
    return { ok: true };
  });

  app.post('/auth/telegram', async (req): Promise<AuthTelegramRes> => {
    // IP bo'yicha cheklov yumshoq: bitta operator NAT'i ortida minglab foydalanuvchi bo'lishi mumkin.
    // Qat'iy cheklov — tekshirilgan Telegram foydalanuvchi id si bo'yicha (pastda).
    if (!(await hit(`authip:${req.ip}`, 'authIp'))) throw rateLimited();
    // platform — Telegram.WebApp.platform (ixtiyoriy, «Qurilmalar»dagi nom uchun; noto'g'ri qiymat kirishni to'xtatmaydi)
    const { initData, platform } = z.object({ initData: z.string().min(1).max(4096), platform: z.unknown().optional() }).parse(req.body);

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
    // taklif havolasi (startapp=ref_<kod>): attachReferrer o'zi faqat yangi hisobni (24 soat, maqsadsiz) bog'laydi
    if (parsed.startParam?.startsWith('ref_')) await attachReferrer(user.id, parsed.startParam).catch((err) => req.log.warn({ err }, 'attach referrer failed'));
    track(user.id, 'session', { startParam: parsed.startParam ?? '' });
    // «Qurilmalar»: shu qurilmaning Telegram sessiyasi qayta ishlatiladi (har ochilishda yangi qator emas)
    const sid = await openTelegramSession(user.id, { platform: cleanPlatform(platform), ua: String(req.headers['user-agent'] ?? ''), ip: req.ip });
    // Bloklangan foydalanuvchi ham token oladi: klient blok ekranini ko'rsatadi, boshqa yo'llar 403 qaytaradi.
    return {
      token: signUserToken(user.id, user.telegramId, { sid }),
      expiresIn: config.JWT_TTL_SEC,
      user: await toMe(user),
      isNew,
      startParam: parsed.startParam ?? null,
      maintenanceBypass: maintenanceExempt(user.telegramId.toString()),
    };
  });
}
