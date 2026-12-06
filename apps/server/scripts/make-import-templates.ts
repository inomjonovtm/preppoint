/**
 * Admin paneli uchun import namunalari:
 *   apps/admin/public/templates/marra-import.xlsx — jadval (Turi | Savol | A..D | Javob | Izoh | Mavzu)
 *   apps/admin/public/templates/marra-import.docx — raqamlangan matn («1. …», «A) …», «Javob: …»)
 * Har birida 3 ta savol: formula, rasmli variantlar, True/False/Not Given.
 *
 *   npx tsx scripts/make-import-templates.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import sharp from 'sharp';

const OUT = fileURLToPath(new URL('../../admin/public/templates/', import.meta.url));
const DATE = new Date('2026-12-01T00:00:00Z');
const INK = '#1d1d1b';
const YELLOW = '#f5c518';
const CREAM = '#fbf6e9';

// ---------- rasmlar (sharp bilan chiziladi) ----------

const shape = (inner: string) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" fill="${CREAM}"/>${inner}</svg>`))
    .png()
    .toBuffer();
async function shapes() {
  return {
    square: await shape(`<rect x="25" y="25" width="70" height="70" fill="${YELLOW}" stroke="${INK}" stroke-width="4"/>`),
    circle: await shape(`<circle cx="60" cy="60" r="38" fill="${YELLOW}" stroke="${INK}" stroke-width="4"/>`),
    triangle: await shape(`<polygon points="60,20 100,96 20,96" fill="${YELLOW}" stroke="${INK}" stroke-width="4"/>`),
  };
}

// ---------- Excel ----------

async function makeXlsx(img: Awaited<ReturnType<typeof shapes>>): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'PrepPoint';
  wb.created = DATE;
  wb.modified = DATE;
  const ws = wb.addWorksheet('Savollar', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'Turi', width: 10 },
    { header: 'Savol', width: 46 },
    { header: 'A', width: 16 },
    { header: 'B', width: 16 },
    { header: 'C', width: 16 },
    { header: 'D', width: 16 },
    { header: 'Javob', width: 9 },
    { header: 'Izoh', width: 40 },
    { header: 'Mavzu', width: 16 },
  ];
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: 'FF1D1D1B' } };
  head.eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5C518' } };
  });

  ws.addRow(['single', 'Hisoblang: $\\frac{1}{2}+\\frac{1}{3}$', '$\\frac{2}{5}$', '$\\frac{5}{6}$', '$\\frac{1}{6}$', '$\\frac{2}{6}$', 'B', 'Umumiy maxraj 6: $\\frac{3}{6}+\\frac{2}{6}=\\frac{5}{6}$', '']);
  ws.addRow([
    'single',
    { richText: [{ text: 'Qaysi rasmda ' }, { text: 'kvadrat', font: { bold: true } }, { text: ' tasvirlangan?' }] },
    '',
    '',
    '',
    '',
    'A',
    "Kvadratning to'rt tomoni teng, burchaklari to'g'ri.",
    '',
  ]);
  ws.addRow(['tfng', 'Quyosh Yer atrofida aylanadi.', '', '', '', '', 'False', 'Aslida Yer Quyosh atrofida aylanadi.', '']);
  ws.getRow(3).height = 66;
  for (const r of [2, 3, 4]) ws.getRow(r).alignment = { vertical: 'top', wrapText: true };
  const put = (buf: Buffer, col: number) => ws.addImage(wb.addImage({ buffer: buf as never, extension: 'png' }), { tl: { col, row: 2 }, ext: { width: 80, height: 80 } });
  put(img.square, 2); // C3 → A variant
  put(img.circle, 3); // D3 → B variant
  put(img.triangle, 4); // E3 → C variant

  const help = wb.addWorksheet("Yo'riqnoma");
  help.getColumn(1).width = 110;
  [
    "Faqat birinchi varaq («Savollar») o'qiladi. Birinchi qator — sarlavha.",
    'Ustunlar: Turi | Savol | A | B | C | D (E, F ham mumkin) | Javob | Izoh | Mavzu. Inglizcha ham bo\'ladi: type, question, answer, explanation, topic.',
    "Turi: single (bitta javob), multi (bir nechta: «A, C»), tfng (True / False / Not Given), ynng (Yes / No / Not Given), short (qisqa javob; bir necha to'g'ri variant «|» bilan).",
    "Turi bo'sh bo'lsa: variantlar bor — single (javobda bir nechta harf bo'lsa multi); variantsiz «True/False/Not Given» — tfng; aks holda short.",
    'Formulalar: $...$ (qator ichida) yoki $$...$$ (alohida qatorda), LaTeX ko\'rinishida: $\\frac{1}{2}$, $x^{2}$, $\\sqrt{3}$.',
    "Qalin / kursiv: katak ichida matnning bir qismini qalin yoki kursiv qiling — saqlanadi.",
    "Rasm: rasmni kerakli katakka joylang (savol, variant yoki izoh). Variant katagidagi rasm — rasmli javob varianti bo'ladi.",
    "Mavzu: fan mavzusining aniq nomi (admin panelidagi kabi) yoki bo'sh qoldiring.",
    'Cheklovlar: bir faylda 500 tagacha savol va 300 tagacha rasm; fayl 12 MB gacha.',
  ].forEach((t) => (help.addRow([t]).alignment = { wrapText: true }));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

// ---------- Word ----------

const NS = [
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',
  'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"',
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"',
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"',
  'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"',
].join(' ');
const x = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const run = (t: string, f: { b?: boolean; i?: boolean; size?: number } = {}) => {
  const pr = `${f.b ? '<w:b/>' : ''}${f.i ? '<w:i/>' : ''}${f.size ? `<w:sz w:val="${f.size}"/>` : ''}`;
  return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
};
const para = (...parts: string[]) => `<w:p>${parts.join('')}</w:p>`;
const mr = (t: string) => `<m:r><m:t>${x(t)}</m:t></m:r>`;
const mf = (n: string, d: string) => `<m:f><m:num>${mr(n)}</m:num><m:den>${mr(d)}</m:den></m:f>`;
const math = (...parts: string[]) => `<m:oMath>${parts.join('')}</m:oMath>`;
let picId = 0;
function picture(rid: string, px: number): string {
  const emu = px * 9525;
  const id = ++picId;
  return (
    `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${emu}" cy="${emu}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>` +
    `<wp:docPr id="${id}" name="Rasm ${id}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
    `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>` +
    `<pic:nvPicPr><pic:cNvPr id="${id}" name="rasm${id}.png"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu}" cy="${emu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
    `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
  );
}

async function makeDocx(img: Awaited<ReturnType<typeof shapes>>): Promise<Buffer> {
  const body = [
    para(run("PrepPoint — savollarni import qilish namunasi", { b: true, size: 32 })),
    para(run("Har bir savol raqam bilan boshlanadi («1.» yoki «1)»). Variantlar alohida qatorda: «A) …», «B) …» (A. va a) ham bo'ladi)."), run('', {})),
    para(run("Keyin «Javob: B» (bir nechta bo'lsa «Javob: A, C»), ixtiyoriy «Izoh: …», «Mavzu: …» va «Turi: …» — single, multi, tfng, ynng, short.")),
    para(run("Formulalarni Word tenglamasi (Qo'shish → Tenglama) yoki $…$ ko'rinishida yozing. Rasmni savol yoki variant ichiga qo'ying — variantdagi rasm rasmli javob bo'ladi.")),
    para(run("Jadval ko'rinishi ham qabul qilinadi: sarlavha qatori «Savol | A | B | C | D | Javob | Izoh | Mavzu». Bu yo'riqnoma (birinchi savoldan oldingi matn) import qilinmaydi.", { i: true })),
    para(''),
    para(run('1. Hisoblang: '), math(mf('1', '2'), mr('+'), mf('1', '3'))),
    para(run('A) '), math(mf('2', '5'))),
    para(run('B) '), math(mf('5', '6'))),
    para(run('C) '), math(mf('1', '6'))),
    para(run('D) '), math(mf('2', '6'))),
    para(run('Javob: B')),
    para(run('Izoh: umumiy maxraj 6: '), math(mf('3', '6'), mr('+'), mf('2', '6'), mr('='), mf('5', '6'))),
    para(''),
    para(run('2. Qaysi rasmda '), run('kvadrat', { b: true }), run(' tasvirlangan?')),
    para(run('A) '), picture('rIdImg1', 80)),
    para(run('B) '), picture('rIdImg2', 80)),
    para(run('C) '), picture('rIdImg3', 80)),
    para(run('Javob: A')),
    para(run("Izoh: kvadratning to'rt tomoni teng, burchaklari to'g'ri.")),
    para(''),
    para(run('3. Quyosh Yer atrofida aylanadi.')),
    para(run('Turi: tfng')),
    para(run('Javob: False')),
    para(run('Izoh: aslida Yer Quyosh atrofida aylanadi.')),
  ].join('');

  const z = new JSZip();
  const add = (name: string, data: string | Buffer) => z.file(name, data, { date: DATE });
  add(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
  );
  add(
    '_rels/.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  );
  add(
    'word/_rels/document.xml.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      ['square', 'circle', 'triangle'].map((n, i) => `<Relationship Id="rIdImg${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${n}.png"/>`).join('') +
      '</Relationships>',
  );
  add(
    'word/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="24"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`,
  );
  add(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  );
  add('word/media/square.png', img.square);
  add('word/media/circle.png', img.circle);
  add('word/media/triangle.png', img.triangle);
  return z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

// ---------- ishga tushirish ----------

async function main() {
  // Tekshiruv uchun parser; baza ishlatilmaydi (rasm saqlash soxta), shuning uchun .env shart emas.
  process.env.DATABASE_URL ??= 'postgresql://unused:unused@localhost:1/unused';
  process.env.JWT_SECRET ??= 'templates-only-secret';
  process.env.ADMIN_JWT_SECRET ??= 'templates-only-admin-secret';
  const { parseImportFile } = await import('../src/services/docImport');
  mkdirSync(OUT, { recursive: true });
  const img = await shapes();
  const files: [string, Buffer][] = [
    ['marra-import.xlsx', await makeXlsx(img)],
    ['marra-import.docx', await makeDocx(img)],
  ];
  for (const [name, buf] of files) {
    // O'zimizning parser bilan tekshiramiz (rasmlar bazaga yozilmaydi).
    const res = await parseImportFile(name, '', buf, async (_mime, bytes) => ({ id: `t${bytes.length}` }));
    if (res.rows.length !== 3 || res.warnings.length || res.images !== 3) throw new Error(`${name}: kutilmagan natija ${JSON.stringify(res)}`);
    writeFileSync(OUT + name, buf);
    console.log(`${name}: ${buf.length} bayt, ${res.rows.length} savol, ${res.images} rasm`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
