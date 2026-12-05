/** Minimal JSON logger (Fastify o'zining pino loggeridan foydalanadi). */
type Level = 'debug' | 'info' | 'warn' | 'error';
const order: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const min = order[(process.env.LOG_LEVEL as Level) ?? 'info'] ?? 20;

function write(level: Level, obj: Record<string, unknown> | string, msg?: string) {
  if (order[level] < min) return;
  const base: Record<string, unknown> = typeof obj === 'string' ? { msg: obj } : { ...obj, msg };
  if (base.err instanceof Error) base.err = { message: base.err.message, stack: base.err.stack };
  const line = JSON.stringify({ level, time: new Date().toISOString(), ...base });
  (level === 'error' ? console.error : console.log)(line);
}

export const log = {
  debug: (o: Record<string, unknown> | string, m?: string) => write('debug', o, m),
  info: (o: Record<string, unknown> | string, m?: string) => write('info', o, m),
  warn: (o: Record<string, unknown> | string, m?: string) => write('warn', o, m),
  error: (o: Record<string, unknown> | string, m?: string) => write('error', o, m),
};
