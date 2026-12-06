import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import ExcelJS from 'exceljs';
import sharp from 'sharp';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { signAdminToken } from '../../src/auth/jwt';
import { api, makeTest, resetDb, legacyMilliy } from './helpers';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await legacyMilliy();
  await prisma.adminUser.deleteMany();
  await prisma.auditLog.deleteMany();
});

async function admin(role: 'owner' | 'content' | 'support') {
  const a = await prisma.adminUser.create({ data: { email: `${role}@marra.test`, name: role, role, passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
  return { authorization: `Bearer ${signAdminToken(a.id, role)}` };
}

async function sampleXlsx(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Savollar');
  ws.addRow(['Savol', 'A', 'B', 'Javob']);
  ws.addRow(['Qaysi rang sariq?', '', 'Qizil', 'A']);
  const png = await sharp({ create: { width: 24, height: 24, channels: 3, background: '#f5c518' } }).png().toBuffer();
  ws.addImage(wb.addImage({ buffer: png as never, extension: 'png' }), { tl: { col: 1, row: 1 }, ext: { width: 24, height: 24 } });
  return Buffer.from(await wb.xlsx.writeBuffer());
}

describe('POST /api/admin/import/parse', () => {
  it('xlsx → qatorlar, rasm bazaga saqlanadi, audit yoziladi', async () => {
    const h = await admin('content');
    const data = (await sampleXlsx()).toString('base64');
    const r = await api(app, 'POST', '/api/admin/import/parse', h, { filename: 'savollar.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', data });
    expect(r.status).toBe(200);
    expect(r.body.images).toBe(1);
    expect(r.body.warnings).toEqual([]);
    expect(r.body.rows).toHaveLength(1);
    const row = r.body.rows[0];
    expect(row).toMatchObject({ type: 'single', prompt: 'Qaysi rang sariq?', correct: 'A' });
    const id = /^!\[\]\(media:([A-Za-z0-9_-]+)\)$/.exec(row.options[0])?.[1];
    expect(id).toBeTruthy();
    expect(await prisma.media.findUnique({ where: { id: id! }, select: { kind: true, mime: true } })).toEqual({ kind: 'image', mime: 'image/png' });
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'parse', entity: 'import' } });
    expect(log.entityId).toBeNull();
    expect(log.data).toEqual({ filename: 'savollar.xlsx', rows: 1, images: 1 });

    // Qayta yuklansa — o'sha media (sha256 bo'yicha takrorlanmaydi).
    const again = await api(app, 'POST', '/api/admin/import/parse', h, { filename: 'savollar.xlsx', mime: '', data });
    expect(again.body.rows[0].options[0]).toBe(row.options[0]);
    expect(await prisma.media.count()).toBe(1);

    // Natija o'zgarishsiz POST /import ga beriladi.
    const t = await makeTest({ exam: 'milliy', subject: 'matematika', kind: 'practice', n: 1 });
    const imp = await api(app, 'POST', '/api/admin/import', h, { sectionId: t.sections[0].id, rows: r.body.rows });
    expect(imp.body).toEqual({ created: 1, errors: [] });
    const q = await prisma.question.findFirstOrThrow({ where: { sectionId: t.sections[0].id, prompt: 'Qaysi rang sariq?' } });
    expect(q.correct).toBe('a');
    expect(q.options).toEqual([row.options[0], 'Qizil']);
  });

  it("noto'g'ri fayl — o'zbekcha 400; content.write ruxsatisiz — 403", async () => {
    const bad = await api(app, 'POST', '/api/admin/import/parse', await admin('content'), { filename: 'savollar.txt', mime: 'text/plain', data: Buffer.from('salom').toString('base64') });
    expect(bad.status).toBe(400);
    expect(bad.body.message).toBe('Faqat Word (.docx) yoki Excel (.xlsx) fayl yuklang');
    const denied = await api(app, 'POST', '/api/admin/import/parse', await admin('support'), { filename: 'a.xlsx', mime: '', data: 'AAAA' });
    expect(denied.status).toBe(403);
  });
});
