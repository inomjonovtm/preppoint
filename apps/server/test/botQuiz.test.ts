import { describe, expect, it } from 'vitest';
import { answerLabel, decodeCb, encodeCb, formatDuration, initialState, isBotTest, reduce, weakTopics, type Cb, type QuizState } from '../src/services/botQuiz';

/** Botda test: callback_data kodlash, holat mashinasi va natija yordamchilari (bazasiz). */

const CUID = 'cmabc1234567890xyzqwerty1'; // 25 belgi, Prisma cuid() bilan bir xil uzunlik

describe('callback_data', () => {
  const samples: Cb[] = [
    { op: 'qa', att: CUID, i: 12, k: 3 },
    { op: 'qm', att: CUID, i: 0, k: 9 },
    { op: 'qc', att: CUID, i: 4 },
    { op: 'qs', att: CUID, i: 199 },
    { op: 'qf', att: CUID },
    { op: 'qy', att: CUID },
    { op: 'qn', att: CUID },
    { op: 'qr', att: CUID },
    { op: 'qe', att: CUID, p: 7 },
    { op: 'tm' },
    { op: 'tg', id: CUID, p: 2 },
    { op: 'tx', id: 'milliy', p: 0 },
    { op: 'tb', id: CUID, p: 1 },
    { op: 'ti', id: CUID },
    { op: 'ts', id: CUID, item: CUID },
    // takrorlash va shikoyat
    { op: 'rv' },
    { op: 'rx' },
    { op: 'rq' },
    { op: 'ra', id: CUID, k: 2 },
    { op: 'rm', id: CUID, k: 0 },
    { op: 'rc', id: CUID },
    { op: 'rp', id: CUID },
    { op: 'rr', id: CUID, k: 3 },
    // menyu va bog'lanish
    { op: 'mn' },
    { op: 'sh' },
    { op: 'sl' },
    { op: 'sx' },
    { op: 'st', k: 4 },
    { op: 'sr', id: CUID },
    { op: 'sc', id: CUID },
  ];

  it('har bir tur kodlanib qaytadi va 64 baytdan oshmaydi', () => {
    for (const s of samples) {
      const data = encodeCb(s);
      expect(Buffer.byteLength(data)).toBeLessThanOrEqual(64);
      expect(decodeCb(data)).toEqual(s);
    }
  });

  it("40 belgili id bilan ham sig'adi; undan uzuni yoki noto'g'ri belgi — xato", () => {
    const long = 'x'.repeat(40);
    expect(Buffer.byteLength(encodeCb({ op: 'ts', id: 'y'.repeat(20), item: 'z'.repeat(40) }))).toBeLessThanOrEqual(64);
    expect(Buffer.byteLength(encodeCb({ op: 'qa', att: long, i: 9999, k: 9 }))).toBeLessThanOrEqual(64);
    expect(() => encodeCb({ op: 'qf', att: 'x'.repeat(41) })).toThrow();
    expect(() => encodeCb({ op: 'qf', att: 'a:b' })).toThrow();
    expect(() => encodeCb({ op: 'qa', att: CUID, i: -1, k: 0 })).toThrow();
  });

  it("begona yoki buzilgan ma'lumot — null (boshqa ishlovchilarga o'tadi)", () => {
    for (const bad of [undefined, '', 'pay:123', 'qa', `qa:${CUID}:x:1`, `qa:${CUID}:1`, `qf:${CUID}:extra`, 'tm:1', `ti:${CUID}:a:b`, 'x'.repeat(65), 'rv:1', `ra:${CUID}`, `rr:${CUID}:x`, `rp:${CUID}:1`]) expect(decodeCb(bad)).toBeNull();
  });
});

describe('holat mashinasi', () => {
  const s0 = (n = 3, answered: number[] = []): QuizState => initialState('att1', 'test1', n, answered);

  it('boshlanish: birinchi javobsiz savol', () => {
    expect(s0().idx).toBe(0);
    expect(s0(3, [0, 1]).idx).toBe(2);
    const all = s0(2, [0, 1]);
    expect(all.phase).toBe('end');
  });

  it('javob → keyingi savol; oxirgisi → yakunlash', () => {
    let s = s0();
    let r = reduce(s, { type: 'answer', i: 0 });
    expect(r.effect).toEqual({ t: 'show', i: 1 });
    s = r.state;
    r = reduce(s, { type: 'answer', i: 1 });
    s = r.state;
    r = reduce(s, { type: 'answer', i: 2 });
    expect(r.effect).toEqual({ t: 'submit' });
    expect(r.state.done).toEqual([0, 1, 2]);
  });

  it("eski xabardagi tugma yoki ikki marta bosish — stale, holat o'zgarmaydi", () => {
    const s = reduce(s0(), { type: 'answer', i: 0 }).state;
    const again = reduce(s, { type: 'answer', i: 0 });
    expect(again.effect).toEqual({ t: 'stale' });
    expect(again.state).toBe(s);
    expect(reduce(s, { type: 'skip', i: 2 }).effect).toEqual({ t: 'stale' });
    expect(reduce(s, { type: 'toggle', i: 0, letter: 'a' }).effect).toEqual({ t: 'stale' });
  });

  it("o'tkazib yuborilganlar: oxirida «javobsizlar bor», qaytish faqat ularga", () => {
    let s = s0(4);
    s = reduce(s, { type: 'skip', i: 0 }).state;
    s = reduce(s, { type: 'answer', i: 1 }).state;
    s = reduce(s, { type: 'skip', i: 2 }).state;
    const end = reduce(s, { type: 'answer', i: 3 });
    expect(end.effect).toEqual({ t: 'end', left: 2 });
    s = end.state;
    expect(s.phase).toBe('end');
    // «end» holatida savol tugmalari ishlamaydi
    expect(reduce(s, { type: 'answer', i: 3 }).effect).toEqual({ t: 'stale' });
    const back = reduce(s, { type: 'continue' });
    expect(back.effect).toEqual({ t: 'show', i: 0 });
    s = reduce(back.state, { type: 'answer', i: 0 }).state;
    expect(s.idx).toBe(2);
    const last = reduce(s, { type: 'skip', i: 2 });
    expect(last.effect).toEqual({ t: 'end', left: 1 });
  });

  it("yakunlash: javobsiz bo'lsa tasdiq so'raladi, davom etish — joriy savolga", () => {
    let s = s0(3);
    s = reduce(s, { type: 'answer', i: 0 }).state;
    const f = reduce(s, { type: 'finish' });
    expect(f.effect).toEqual({ t: 'confirm', left: 2 });
    expect(reduce(f.state, { type: 'continue' }).effect).toEqual({ t: 'resume', i: 1 });
    // tasdiq so'ralgan paytda ham joriy savolga javob berish mumkin
    expect(reduce(f.state, { type: 'answer', i: 1 }).effect).toEqual({ t: 'show', i: 2 });
    expect(reduce(f.state, { type: 'confirmFinish' }).effect).toEqual({ t: 'submit' });
  });

  it('hamma javob berilgan bo\'lsa — yakunlash darhol', () => {
    let s = s0(1);
    s = { ...s, done: [0] };
    expect(reduce(s, { type: 'finish' }).effect).toEqual({ t: 'submit' });
  });

  it('multi: belgilash/olib tashlash tartiblangan', () => {
    let s = s0(2);
    s = reduce(s, { type: 'toggle', i: 0, letter: 'c' }).state;
    s = reduce(s, { type: 'toggle', i: 0, letter: 'a' }).state;
    expect(s.multi).toEqual(['a', 'c']);
    const r = reduce(s, { type: 'toggle', i: 0, letter: 'c' });
    expect(r.effect).toEqual({ t: 'redraw' });
    expect(r.state.multi).toEqual(['a']);
    // keyingi savolga o'tganda tozalanadi
    expect(reduce(r.state, { type: 'answer', i: 0 }).state.multi).toEqual([]);
  });
});

describe('yordamchilar', () => {
  it('botga mos test: faqat daraja/mashq va qo\'llab-quvvatlanadigan savollar', () => {
    const t = (kind: string, ...types: string[]) => ({ kind, sections: [{ questions: types.map((type) => ({ type })) }] });
    expect(isBotTest(t('practice', 'single', 'multi', 'tfng', 'ynng', 'short'))).toBe(true);
    expect(isBotTest(t('diagnostic', 'single'))).toBe(true);
    expect(isBotTest(t('mock', 'single'))).toBe(false);
    expect(isBotTest(t('practice', 'single', 'writing'))).toBe(false);
    expect(isBotTest(t('practice', 'matching'))).toBe(false);
    expect(isBotTest(t('practice'))).toBe(false);
  });

  it('zaif mavzular: 70% dan past, eng zaifi birinchi, ko\'pi bilan 3', () => {
    const w = weakTopics([
      { topicId: 'a', title: 'A', correct: 3, total: 3 },
      { topicId: 'b', title: 'B', correct: 1, total: 3 },
      { topicId: 'c', title: 'C', correct: 0, total: 2 },
      { topicId: 'd', title: 'D', correct: 2, total: 4 },
      { topicId: 'e', title: 'E', correct: 1, total: 4 },
    ]);
    expect(w.map((x) => x.topicId)).toEqual(['c', 'e', 'b']);
  });

  it('vaqt va javob yozuvi', () => {
    expect(formatDuration(45_000)).toBe('45 s');
    expect(formatDuration(725_000)).toBe('12 daq 05 s');
    expect(formatDuration(3_720_000)).toBe('1 soat 2 daq');
    expect(answerLabel('single', 'b')).toBe('B');
    expect(answerLabel('multi', ['a', 'c'])).toBe('A, C');
    expect(answerLabel('tfng', 'not_given')).toBe('Not given');
    expect(answerLabel('short', ['colour', 'color'])).toBe('colour / color');
    expect(answerLabel('single', null)).toBe('');
  });
});
