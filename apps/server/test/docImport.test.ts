import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import sharp from 'sharp';

/** storeMedia bazaga yozmaydi: turini tekshiradi (checkMedia) va sha256 dan ID beradi. */
const stored = vi.hoisted(() => [] as { id: string; mime: string; size: number }[]);
vi.mock('../src/services/media', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../src/services/media')>();
  return {
    ...orig,
    storeMedia: vi.fn(async (mime: string, bytes: Buffer) => {
      const t = orig.checkMedia(mime, bytes);
      const id = 'm' + createHash('sha256').update(bytes).digest('hex').slice(0, 12);
      stored.push({ id, mime: t.mime, size: bytes.length });
      return { id, kind: t.kind, mime: t.mime };
    }),
  };
});

import { parseImportFile } from '../src/services/docImport';
import { latexFromOmmlXml } from '../src/services/omml';

// ---------- yordamchilar ----------

const png = (w: number, h: number, color = '#f5c518') => sharp({ create: { width: w, height: h, channels: 4, background: color } }).png().toBuffer();
/** Shovqinli katta PNG (700 KB dan oshadi — kichraytirilishi kerak). */
async function bigPng(): Promise<Buffer> {
  const w = 1400;
  const h = 1000;
  const raw = randomBytes(w * h * 3);
  return sharp(raw, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
}
const mediaRe = /!\[\]\(media:(m[0-9a-f]{12})\)/g;
const mediaIds = (s: string) => [...s.matchAll(mediaRe)].map((m) => m[1]);

const NS = [
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',
  'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"',
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"',
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"',
  'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"',
].join(' ');
const xesc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r = (t: string, f: { b?: boolean; i?: boolean } = {}) =>
  `<w:r>${f.b || f.i ? `<w:rPr>${f.b ? '<w:b/>' : ''}${f.i ? '<w:i/>' : ''}</w:rPr>` : ''}<w:t xml:space="preserve">${xesc(t)}</w:t></w:r>`;
const p = (...parts: string[]) => `<w:p>${parts.map((x) => (x.startsWith('<') ? x : r(x))).join('')}</w:p>`;
const img = (rid: string) =>
  `<w:r><w:drawing><wp:inline><wp:extent cx="952500" cy="952500"/><wp:docPr id="1" name="Rasm"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="x.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
const mr = (t: string) => `<m:r><m:t>${xesc(t)}</m:t></m:r>`;
const frac = (n: string, d: string) => `<m:oMath><m:f><m:num>${mr(n)}</m:num><m:den>${mr(d)}</m:den></m:f></m:oMath>`;
const tc = (...ps: string[]) => `<w:tc>${ps.length ? ps.join('') : '<w:p/>'}</w:tc>`;
const tr = (...cells: string[]) => `<w:tr>${cells.join('')}</w:tr>`;
const tbl = (...rows: string[]) => `<w:tbl><w:tblPr/>${rows.join('')}</w:tbl>`;
const cellP = (...texts: string[]) => tc(...texts.map((t) => p(t)));

async function docx(body: string, media: Record<string, Buffer> = {}, extra: { numbering?: string; files?: Record<string, string | Buffer> } = {}): Promise<Buffer> {
  const z = new JSZip();
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  const rels = Object.keys(media).map((name, i) => `<Relationship Id="rIdImg${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${name}"/>`);
  if (extra.numbering) rels.push('<Relationship Id="rIdNum" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>');
  z.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>`);
  z.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr/></w:body></w:document>`);
  for (const [name, bytes] of Object.entries(media)) z.file(`word/media/${name}`, bytes);
  if (extra.numbering) z.file('word/numbering.xml', `<?xml version="1.0" encoding="UTF-8"?><w:numbering ${NS}>${extra.numbering}</w:numbering>`);
  for (const [name, v] of Object.entries(extra.files ?? {})) z.file(name, v);
  return z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

async function xlsx(build: (wb: ExcelJS.Workbook, ws: ExcelJS.Worksheet) => Promise<void> | void): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Savollar');
  await build(wb, ws);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

const errOf = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e as { status?: number; message: string };
  }
  throw new Error('xato kutilgan edi');
};

// ---------- OMML → LaTeX ----------

describe('OMML → LaTeX', () => {
  const M = (inner: string) => latexFromOmmlXml(`<m:oMath ${NS}>${inner}</m:oMath>`);
  it('kasr, daraja, indeks, ildiz', () => {
    expect(M(`<m:f><m:num>${mr('a+1')}</m:num><m:den>${mr('b')}</m:den></m:f>`)).toBe('\\frac{a+1}{b}');
    expect(M(`<m:sSup><m:e>${mr('x')}</m:e><m:sup>${mr('2')}</m:sup></m:sSup>`)).toBe('x^{2}');
    expect(M(`<m:sSub><m:e>${mr('a')}</m:e><m:sub>${mr('n')}</m:sub></m:sSub>`)).toBe('a_{n}');
    expect(M(`<m:sSubSup><m:e>${mr('x')}</m:e><m:sub>${mr('1')}</m:sub><m:sup>${mr('2')}</m:sup></m:sSubSup>`)).toBe('x_{1}^{2}');
    expect(M(`<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${mr('x')}</m:e></m:rad>`)).toBe('\\sqrt{x}');
    expect(M(`<m:rad><m:deg>${mr('3')}</m:deg><m:e>${mr('8')}</m:e></m:rad>`)).toBe('\\sqrt[3]{8}');
  });
  it("yig'indi, integral, qavslar, yunon harflari, funksiya, vektor", () => {
    expect(M(`<m:nary><m:naryPr><m:chr m:val="∑"/></m:naryPr><m:sub>${mr('i=1')}</m:sub><m:sup>${mr('n')}</m:sup><m:e>${mr('i')}</m:e></m:nary>`)).toBe('\\sum_{i=1}^{n}{i}');
    expect(M(`<m:nary><m:sub>${mr('0')}</m:sub><m:sup>${mr('1')}</m:sup><m:e>${mr('xdx')}</m:e></m:nary>`)).toBe('\\int_{0}^{1}{xdx}');
    expect(M(`<m:d><m:e>${mr('x+1')}</m:e></m:d>`)).toBe('\\left(x+1\\right)');
    expect(M(`<m:d><m:dPr><m:begChr m:val="|"/><m:endChr m:val="|"/></m:dPr><m:e>${mr('x')}</m:e></m:d>`)).toBe('\\left|x\\right|');
    expect(M(mr('2πr≤α·β'))).toBe('2\\pi r\\le \\alpha \\cdot \\beta');
    expect(M(`<m:func><m:fName>${mr('sin')}</m:fName><m:e>${mr('x')}</m:e></m:func>`)).toBe('\\sin{x}');
    expect(M(`<m:acc><m:accPr><m:chr m:val="⃗"/></m:accPr><m:e>${mr('AB')}</m:e></m:acc>`)).toBe('\\overrightarrow{AB}');
    expect(M(`<m:func><m:fName><m:limLow><m:e>${mr('lim')}</m:e><m:lim>${mr('x→0')}</m:lim></m:limLow></m:fName><m:e>${mr('x')}</m:e></m:func>`)).toBe('\\lim_{x\\to 0}{x}');
  });
  it('tizim (eqArr) va matritsa', () => {
    expect(M(`<m:d><m:dPr><m:begChr m:val="{"/><m:endChr m:val=""/></m:dPr><m:e><m:eqArr><m:e>${mr('x+y=1')}</m:e><m:e>${mr('x-y=2')}</m:e></m:eqArr></m:e></m:d>`)).toBe(
      '\\left\\{\\begin{aligned}x+y=1\\\\x-y=2\\end{aligned}\\right.',
    );
    expect(M(`<m:m><m:mr><m:e>${mr('1')}</m:e><m:e>${mr('2')}</m:e></m:mr><m:mr><m:e>${mr('3')}</m:e><m:e>${mr('4')}</m:e></m:mr></m:m>`)).toBe('\\begin{matrix}1&2\\\\3&4\\end{matrix}');
  });
});

// ---------- XLSX ----------

describe('Excel (.xlsx)', () => {
  it("sarlavha, boy matn, rasm (savol va variant katagida), tur aniqlash, katta rasm kichraytiriladi", async () => {
    const small = await png(40, 40);
    const big = await bigPng();
    expect(big.length).toBeGreaterThan(700 * 1024);
    const buf = await xlsx(async (wb, ws) => {
      ws.addRow(['Turi', 'Savol', 'A', 'B', 'C', 'D', 'Javob', 'Izoh', 'Mavzu']);
      ws.addRow(['', { richText: [{ text: 'Hisoblang: ' }, { text: 'muhim', font: { bold: true } }, { text: ' va ' }, { text: 'kursiv', font: { italic: true } }, { text: ' $\\frac{1}{2}+\\frac{1}{3}$' }] }, '1', '$\\frac{5}{6}$', '3', '4', 'b', 'Umumiy maxraj', 'Kasrlar']);
      ws.addRow(['', 'Qaysi biri kvadrat?', 'Doira', '', 'Uchburchak', '', 'B', '', '']);
      ws.addRow(['', 'Yer yumaloq.', '', '', '', '', 'True', '', '']);
      ws.addRow(['', 'Juft sonlar?', '2', '3', '4', '5', 'A, C', '', '']);
      ws.addRow(['', 'Poytaxt?', '', '', '', '', 'Toshkent', '', '']);
      ws.addRow(['single', 'Katta rasm:', 'x', 'y', '', '', 'A', '', '']);
      const id1 = wb.addImage({ buffer: small as never, extension: 'png' });
      ws.addImage(id1, { tl: { col: 3, row: 2 }, ext: { width: 40, height: 40 } }); // D3 — B varianti
      const id2 = wb.addImage({ buffer: big as never, extension: 'png' });
      ws.addImage(id2, { tl: { col: 1, row: 6 }, ext: { width: 100, height: 100 } }); // B7 — savol
    });
    stored.length = 0;
    const res = await parseImportFile('savollar.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buf);
    expect(res.rows).toHaveLength(6);
    const [q1, q2, q3, q4, q5, q6] = res.rows;
    expect(q1).toEqual({ type: 'single', prompt: 'Hisoblang: **muhim** va *kursiv* $\\frac{1}{2}+\\frac{1}{3}$', options: ['1', '$\\frac{5}{6}$', '3', '4'], correct: 'B', explanation: 'Umumiy maxraj', topic: 'Kasrlar' });
    expect(q2.type).toBe('single');
    expect(q2.options).toHaveLength(3);
    expect(q2.options[0]).toBe('Doira');
    expect(mediaIds(q2.options[1])).toHaveLength(1);
    expect(q2.options[1]).toMatch(/^!\[\]\(media:m[0-9a-f]{12}\)$/);
    expect(q2.options[2]).toBe('Uchburchak');
    expect(q3).toMatchObject({ type: 'tfng', correct: 'true', options: [] });
    expect(q4).toMatchObject({ type: 'multi', correct: 'A,C' });
    expect(q5).toMatchObject({ type: 'short', correct: 'Toshkent' });
    expect(q6.prompt).toMatch(/^Katta rasm:\n!\[\]\(media:m[0-9a-f]{12}\)$/);
    expect(res.images).toBe(2);
    const bigStored = stored.find((s) => s.id === mediaIds(q6.prompt)[0])!;
    expect(bigStored.mime).toBe('image/jpeg');
    expect(bigStored.size).toBeLessThanOrEqual(700 * 1024);
    expect(res.warnings).toEqual([]);
  });

  it('inglizcha sarlavhalar, 2-qatordagi sarlavha va ustunsiz rasm haqida ogohlantirish', async () => {
    const small = await png(10, 10);
    const buf = await xlsx((wb, ws) => {
      ws.addRow(['Matematika testi']);
      ws.addRow(['Question', 'A', 'B', 'Answer', 'Explanation', 'Type']);
      ws.addRow(['2+2?', '4', '5', 'A', '', '']);
      const id = wb.addImage({ buffer: small as never, extension: 'png' });
      ws.addImage(id, { tl: { col: 8, row: 2 }, ext: { width: 10, height: 10 } }); // I3 — hech qaysi ustun emas
    });
    const res = await parseImportFile('x.xlsx', '', buf);
    expect(res.rows).toEqual([{ type: 'single', prompt: '2+2?', options: ['4', '5'], correct: 'A', explanation: '', topic: '' }]);
    expect(res.warnings).toEqual(["3-qator: rasm savol, variant yoki izoh ustunida emas — e'tiborsiz qoldirildi"]);
  });

  it('sarlavhasiz varaq — 400', async () => {
    const buf = await xlsx((_wb, ws) => {
      ws.addRow(['nima', 'bu']);
    });
    const e = await errOf(parseImportFile('x.xlsx', '', buf));
    expect(e.status).toBe(400);
    expect(e.message).toMatch(/sarlavha/i);
  });

  it("500 dan ortiq savol — 400", async () => {
    const buf = await xlsx((_wb, ws) => {
      ws.addRow(['Savol', 'Javob']);
      for (let i = 0; i < 501; i++) ws.addRow([`S${i}`, 'x']);
    });
    const e = await errOf(parseImportFile('x.xlsx', '', buf));
    expect(e.status).toBe(400);
    expect(e.message).toMatch(/500/);
  });
});

// ---------- DOCX: jadval ----------

describe('Word (.docx) — jadval', () => {
  it("jadval: qalin matn, OMML kasr, rasm (savol va variant), ichki jadval, EMF ogohlantirishi", async () => {
    const a = await png(30, 30, '#ff0000');
    const b = await png(31, 31, '#00ff00');
    const emf = Buffer.concat([Buffer.from([1, 0, 0, 0]), Buffer.alloc(80)]);
    const inner = tbl(tr(cellP('x'), cellP('y')), tr(cellP('1'), cellP('2|3')));
    const body =
      p('Kirish matni') +
      tbl(
        tr(cellP('№'), cellP('Savol'), cellP('A'), cellP('B'), cellP('C'), cellP('Javob'), cellP('Izoh')),
        tr(cellP('1'), tc(p(r('Toping: '), r('qalin', { b: true }), r(' '), frac('1', '2')), p(img('rIdImg1'))), cellP('1'), cellP('2'), cellP('3'), cellP('B'), tc(p(r('Chunki ', { i: true }), r('shunday')))),
        tr(cellP('2'), tc(p('Jadvalga qarang:'), inner), cellP('Doira'), tc(p(img('rIdImg2'))), cellP(''), cellP('b'), cellP('')),
        tr(cellP('3'), tc(p('Formula rasmi:'), p(img('rIdImg3'))), cellP('ha'), cellP("yo'q"), cellP(''), cellP('A'), cellP('')),
        tr(cellP(''), cellP(''), cellP(''), cellP(''), cellP(''), cellP(''), cellP('')),
      );
    stored.length = 0;
    const res = await parseImportFile('test.docx', '', await docx(body, { 'image1.png': a, 'image2.png': b, 'image3.emf': emf }));
    expect(res.rows).toHaveLength(3);
    const [q1, q2, q3] = res.rows;
    expect(q1.type).toBe('single');
    expect(q1.prompt).toMatch(/^Toping: \*\*qalin\*\* \$\\frac\{1\}\{2\}\$\n!\[\]\(media:m[0-9a-f]{12}\)$/);
    expect(q1.options).toEqual(['1', '2', '3']);
    expect(q1.correct).toBe('B');
    expect(q1.explanation).toBe('*Chunki* shunday');
    expect(q2.prompt).toBe('Jadvalga qarang:\n| x | y |\n| --- | --- |\n| 1 | 2\\|3 |');
    expect(q2.options[0]).toBe('Doira');
    expect(q2.options[1]).toMatch(/^!\[\]\(media:m[0-9a-f]{12}\)$/);
    expect(q2.correct).toBe('B');
    expect(q3.prompt).toBe('Formula rasmi:');
    expect(res.warnings).toEqual(["3-qator: rasm formati qo'llanmaydi (EMF)"]);
    expect(res.images).toBe(2);
  });
});

// ---------- DOCX: raqamlangan matn ----------

describe('Word (.docx) — raqamlangan matn', () => {
  it('savollar, variantlar (alohida va bir qatorda), Javob/Izoh/Mavzu/Turi, jadval, rasm variant', async () => {
    const a = await png(20, 20, '#123456');
    const body = [
      p(r('Matematika', { b: true }), r(' testi')),
      p(''),
      p('1. Hisoblang: ', `<m:oMath><m:sSup><m:e>${mr('x')}</m:e><m:sup>${mr('2')}</m:sup></m:sSup></m:oMath>`, r(' bunda', { b: true })),
      p('qo\'shimcha qator'),
      tbl(tr(cellP('a'), cellP('b')), tr(cellP('1'), cellP('2'))),
      p('A) 1'),
      p('B) ', `<m:oMath>${mr('α')}</m:oMath>`),
      p('C. 3'),
      p('d) 4'),
      p('Javob: b'),
      p('Izoh: birinchi qator'),
      p('ikkinchi qator'),
      p('Mavzu: Kasrlar'),
      p('2) Yer yumaloq.'),
      p("To'g'ri javob - True"),
      p('3. Rasmlardan tanlang'),
      p('A) bir\tB) ikki\tC) ', img('rIdImg1')),
      p('Javob: A, C'),
      p('4. Poytaxt?'),
      p('Turi: short'),
      p('Javob: Toshkent | Tashkent'),
      p('5. Quyidagilardan qaysilari to\'g\'ri?'),
      p('1) birinchi fikr'),
      p('2) ikkinchi fikr'),
      p('A) faqat 1'),
      p('B) faqat 2'),
      p('6. Javobsiz savol'),
      p('A) x'),
      p('B) y'),
    ].join('');
    const res = await parseImportFile('t.docx', '', await docx(body, { 'image1.png': a }));
    expect(res.rows).toHaveLength(6);
    const [q1, q2, q3, q4, q5, q6] = res.rows;
    expect(q1).toEqual({
      type: 'single',
      prompt: "Hisoblang: $x^{2}$ **bunda**\nqo'shimcha qator\n| a | b |\n| --- | --- |\n| 1 | 2 |",
      options: ['1', '$\\alpha$', '3', '4'],
      correct: 'B',
      explanation: 'birinchi qator\nikkinchi qator',
      topic: 'Kasrlar',
    });
    expect(q2).toEqual({ type: 'tfng', prompt: 'Yer yumaloq.', options: [], correct: 'true', explanation: '', topic: '' });
    expect(q3.type).toBe('multi');
    expect(q3.correct).toBe('A,C');
    expect(q3.options.slice(0, 2)).toEqual(['bir', 'ikki']);
    expect(q3.options[2]).toMatch(/^!\[\]\(media:m[0-9a-f]{12}\)$/);
    expect(q4).toMatchObject({ type: 'short', correct: 'Toshkent | Tashkent' });
    expect(q5.prompt).toBe("Quyidagilardan qaysilari to'g'ri?\n1) birinchi fikr\n2) ikkinchi fikr");
    expect(q5.options).toEqual(['faqat 1', 'faqat 2']);
    expect(q6.correct).toBe('');
    expect(res.warnings).toEqual(['5-savol: javob ko\'rsatilmagan', '6-savol: javob ko\'rsatilmagan']);
  });

  it('Word avtomatik raqamlashi (numbering.xml): 1. 2. va A) B)', async () => {
    const numbering =
      '<w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl></w:abstractNum>' +
      '<w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="upperLetter"/><w:lvlText w:val="%1)"/></w:lvl></w:abstractNum>' +
      '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>' +
      '<w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>' +
      '<w:num w:numId="3"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>';
    const np = (numId: number, text: string) => `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${numId}"/></w:numPr></w:pPr>${r(text)}</w:p>`;
    const body = [np(1, 'Birinchi?'), np(2, 'ha'), np(2, "yo'q"), p('Javob: A'), np(1, 'Ikkinchi?'), np(3, 'x'), np(3, 'y'), np(3, 'z'), p('Javob: C')].join('');
    const res = await parseImportFile('n.docx', '', await docx(body, {}, { numbering }));
    expect(res.rows.map((q) => [q.prompt, q.options, q.correct])).toEqual([
      ['Birinchi?', ['ha', "yo'q"], 'A'],
      ['Ikkinchi?', ['x', 'y', 'z'], 'C'],
    ]);
    expect(res.warnings).toEqual([]);
  });

  it("savol topilmasa — 400", async () => {
    const e = await errOf(parseImportFile('t.docx', '', await docx(p('Shunchaki matn'))));
    expect(e.status).toBe(400);
    expect(e.message).toMatch(/savol topilmadi/i);
  });
});

// ---------- namunalar (apps/admin/public/templates) ----------

describe('Import namunalari', () => {
  const dir = fileURLToPath(new URL('../../admin/public/templates/', import.meta.url));
  for (const name of ['marra-import.xlsx', 'marra-import.docx']) {
    it(`${name}: 3 savol — formula, rasmli variantlar, TFNG`, async () => {
      const res = await parseImportFile(name, '', readFileSync(dir + name));
      expect(res.warnings).toEqual([]);
      expect(res.images).toBe(3);
      const [q1, q2, q3] = res.rows;
      expect(res.rows).toHaveLength(3);
      expect(q1).toMatchObject({ type: 'single', correct: 'B', options: ['$\\frac{2}{5}$', '$\\frac{5}{6}$', '$\\frac{1}{6}$', '$\\frac{2}{6}$'] });
      expect(q1.prompt).toBe('Hisoblang: $\\frac{1}{2}+\\frac{1}{3}$');
      expect(q2.prompt).toBe('Qaysi rasmda **kvadrat** tasvirlangan?');
      expect(q2.options.every((o) => /^!\[\]\(media:m[0-9a-f]{12}\)$/.test(o))).toBe(true);
      expect(q2).toMatchObject({ type: 'single', correct: 'A' });
      expect(q3).toMatchObject({ type: 'tfng', prompt: 'Quyosh Yer atrofida aylanadi.', options: [], correct: 'false' });
    });
  }
});

// ---------- xavfsizlik ----------

describe('Xavfsizlik va cheklovlar', () => {
  it("noto'g'ri kengaytma, eski format, zip emas — 400", async () => {
    expect((await errOf(parseImportFile('a.pdf', 'application/pdf', Buffer.from('%PDF-1.4')))).status).toBe(400);
    expect((await errOf(parseImportFile('a.doc', '', Buffer.from('xxxx')))).message).toMatch(/\.docx/);
    const e = await errOf(parseImportFile('a.docx', '', Buffer.from('bu zip emas, oddiy matn')));
    expect(e.status).toBe(400);
    expect(e.message).toMatch(/buzilgan|emas/);
    // .xlsx deb nomlangan Word fayli
    expect((await errOf(parseImportFile('a.xlsx', '', await docx(p('1. S'))))).status).toBe(400);
  });

  it('60 MB dan katta ochiladigan arxiv (zip-bomba) — 400', async () => {
    const z = new JSZip();
    z.file('[Content_Types].xml', '<Types/>');
    z.file('word/document.xml', '<w:document/>');
    z.file('word/media/zero.bin', Buffer.alloc(61 * 1024 * 1024));
    const buf = await z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } });
    expect(buf.length).toBeLessThan(1024 * 1024);
    const e = await errOf(parseImportFile('bomb.docx', '', buf));
    expect(e.status).toBe(400);
    expect(e.message).toMatch(/60 MB/);
  });

  it("sarlavhada hajmi yolg'on ko'rsatilgan zip ham o'qish paytida to'xtatiladi", async () => {
    const z = new JSZip();
    const xml = `<w:document ${NS}><w:body>${' '.repeat(61 * 1024 * 1024)}</w:body></w:document>`;
    z.file('word/document.xml', xml);
    const buf = await z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    // Lokal va markaziy sarlavhadagi «ochilgan hajm» maydonini 100 baytga o'zgartiramiz.
    let patched = 0;
    for (let i = 0; i + 4 <= buf.length; i++) {
      const sig = buf.readUInt32LE(i);
      if (sig === 0x04034b50) buf.writeUInt32LE(100, i + 22), patched++;
      else if (sig === 0x02014b50) buf.writeUInt32LE(100, i + 24), patched++;
    }
    expect(patched).toBeGreaterThanOrEqual(2);
    const e = await errOf(parseImportFile('lie.docx', '', buf));
    expect(e.status).toBe(400);
    expect(e.message).toMatch(/60 MB/);
  });

  it('DOCTYPE / ENTITY bor XML — 400', async () => {
    const z = new JSZip();
    z.file('word/document.xml', `<?xml version="1.0"?><!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><w:document ${NS}><w:body><w:p><w:r><w:t>1. &e;</w:t></w:r></w:p></w:body></w:document>`);
    const e = await errOf(parseImportFile('x.docx', '', await z.generateAsync({ type: 'nodebuffer' })));
    expect(e.status).toBe(400);
    expect(e.message).toMatch(/DOCTYPE/);
  });

  it("joylashtirilgan obyekt (OLE) o'tkazib yuboriladi va ogohlantiriladi", async () => {
    const body = p('1. Formula: ', '<w:r><w:object><v:shape xmlns:v="urn:schemas-microsoft-com:vml"/></w:object></w:r>') + p('Javob: 5');
    const res = await parseImportFile('o.docx', '', await docx(body));
    expect(res.rows[0]).toMatchObject({ type: 'short', prompt: 'Formula:', correct: '5' });
    expect(res.warnings).toEqual(["1-savol: joylashtirilgan obyekt (masalan, eski formula muharriri) o'tkazib yuborildi — rasm yoki Word formulasi sifatida qo'ying"]);
  });
});
