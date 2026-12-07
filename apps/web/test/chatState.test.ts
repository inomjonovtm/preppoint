import { describe, expect, it } from 'vitest';
import type { TutorChatMessage } from '@marra/shared';
import { TMP_USER, applyEvent, beginTurn, openQuiz, type ChatList } from '../src/screens/ustoz/chatState';

const at = '2026-12-07T10:00:00.000Z';
const msg = (id: string, over: Partial<TutorChatMessage> = {}): TutorChatMessage => ({ id, role: 'assistant', kind: 'text', text: id, at, ...over });
const quiz = (id: string, answered = false): TutorChatMessage =>
  msg(id, { kind: 'quiz', text: '', quiz: { question: { id: 'q', n: 1, type: 'single', prompt: 'p', options: ['a', 'b'], imageUrl: null, points: 1 }, examCode: 'sat', subject: 'Math', topic: null, result: answered ? { given: 'a', correct: true, right: 'a', explanation: '' } : null } });
const start: ChatList = { msgs: [msg('old')], turnStart: 1, left: 30 };

describe('chat oqimi', () => {
  it("matn → karta → matn, keyin done saqlanganlar bilan almashtiradi", () => {
    let s = beginTurn(start, 'test ber', at);
    expect(s.msgs.map((m) => m.id)).toEqual(['old', TMP_USER]);
    s = applyEvent(s, { type: 'user', message: msg('u1', { role: 'user', text: 'test ber' }) }, at);
    s = applyEvent(s, { type: 'delta', text: 'Mana ' }, at);
    s = applyEvent(s, { type: 'delta', text: 'savol:' }, at);
    s = applyEvent(s, { type: 'item', message: quiz('c1') }, at);
    s = applyEvent(s, { type: 'delta', text: 'Omad' }, at);
    expect(s.msgs.map((m) => [m.kind, m.text])).toEqual([['text', 'old'], ['text', 'test ber'], ['text', 'Mana savol:'], ['quiz', ''], ['text', 'Omad']]);
    s = applyEvent(s, { type: 'done', messages: [msg('a1', { text: 'Mana savol:' }), quiz('c1'), msg('a2', { text: 'Omad' })], left: 29 });
    expect(s.msgs.map((m) => m.id)).toEqual(['old', 'u1', 'a1', 'c1', 'a2']);
    expect(s.left).toBe(29);
  });

  it("xato, javob chiqmagan: vaqtinchalik xabar olib tashlanadi", () => {
    const s = applyEvent(beginTurn(start, 'salom', at), { type: 'error', code: 'ai_failed', message: 'x' });
    expect(s.msgs.map((m) => m.id)).toEqual(['old']);
  });

  it("xato: server saqlab, keyin o'chirgan matnli xabar ham olib tashlanadi; kartadagi javob qoladi", () => {
    let s = beginTurn(start, 'salom', at);
    s = applyEvent(s, { type: 'user', message: msg('u9', { role: 'user', text: 'salom' }) });
    s = applyEvent(s, { type: 'error', code: 'ai_failed', message: 'x' });
    expect(s.msgs.map((m) => m.id)).toEqual(['old']);
    let a = beginTurn({ msgs: [msg('old'), quiz('c1', true)], turnStart: 2, left: 5 }, null, at);
    a = applyEvent(a, { type: 'user', message: msg('ans', { role: 'user', kind: 'answer', text: 'Javobim: A' }) });
    a = applyEvent(a, { type: 'error', code: 'ai_failed', message: 'x' });
    expect(a.msgs.map((m) => m.id)).toEqual(['old', 'c1', 'ans']);
  });

  it("kartadagi javob: karta joyida yangilanadi, javob pufagi qo'shiladi", () => {
    let s: ChatList = { msgs: [msg('old'), quiz('c1')], turnStart: 2, left: 5 };
    s = beginTurn(s, null, at);
    s = applyEvent(s, { type: 'user', message: msg('u2', { role: 'user', kind: 'answer', text: 'Javobim: A' }) });
    s = applyEvent(s, { type: 'card', message: quiz('c1', true) });
    expect(s.msgs[1].quiz?.result?.correct).toBe(true);
    s = applyEvent(s, { type: 'delta', text: "To'g'ri!" }, at);
    s = applyEvent(s, { type: 'done', messages: [msg('a3', { text: "To'g'ri!" })], left: 5 });
    expect(s.msgs.map((m) => m.id)).toEqual(['old', 'c1', 'u2', 'a3']);
  });

  it('oxirgi javobsiz karta', () => {
    expect(openQuiz([quiz('c1'), msg('t')])?.id).toBe('c1');
    expect(openQuiz([quiz('c1', true), msg('t')])).toBeNull();
    expect(openQuiz([msg('t')])).toBeNull();
  });
});
