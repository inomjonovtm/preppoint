/**
 * «Nimadan boshlaymiz?» — javoblar varag'idagidek A/B/C qatorlar. Tanlanganda doiracha qalam bilan to'ladi, so'ng savol
 * ustozga yuboriladi. Matnlar o'quvchining holatiga qarab (xatolar bormi, qaysi imtihon).
 */
import { useEffect, useRef, useState } from 'react';
import type { ExamCode } from '@marra/shared';
import { Bubble } from '../../components/bubble';
import { haptic } from '../../telegram';
import './starters.css';

export interface Starter {
  /** Ustozga yuboriladigan to'liq savol. */
  q: string;
  title: string;
  sub: string;
}

export function starters(exam: ExamCode, examName: string, mistakes: number): Starter[] {
  const writing = exam === 'ielts' || exam === 'cefr' || exam === 'milliy';
  return [
    { q: 'Menga bitta savol ber, shu yerda yechaman', title: 'Bitta savol ber', sub: 'Shu yerda yechasiz, ustoz tekshirib izohlaydi' },
    mistakes > 0
      ? { q: "Xatolarimdan birini olib, qadamma-qadam tushuntirib ber", title: 'Xatoimni tushuntir', sub: `Xatolar daftarida ${mistakes} ta savol bor` }
      : writing
        ? { q: 'Writing uchun qisqa reja va namunaviy kirish qismini tuzib ber', title: 'Writing rejasi', sub: 'Kirish, asosiy qism va xulosa tartibi' }
        : { q: "Eng ko'p xato qiladigan mavzuim bo'yicha qisqa dars ber", title: 'Zaif mavzuimni tushuntir', sub: 'Natijalaringizga qarab tanlaydi' },
    { q: `${examName} bo'yicha bugun nimaga ko'proq e'tibor beray?`, title: 'Bugun nimadan boshlay?', sub: 'Rejangiz va natijalaringiz asosida' },
  ];
}

const LETTERS = ['A', 'B', 'C', 'D'];

export function Starters({ items, onPick, disabled = false }: { items: Starter[]; onPick: (q: string) => void; disabled?: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  const t = useRef(0);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const pick = (i: number) => {
    if (disabled || picked !== null) return;
    haptic('select');
    setPicked(i);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // doiracha to'lib bo'lgach yuboriladi
    t.current = window.setTimeout(() => {
      setPicked(null);
      onPick(items[i].q);
    }, reduce ? 0 : 320);
  };
  return (
    <div className="ai-st">
      {items.map((s, i) => (
        <button key={s.title} type="button" className={`ai-st-row${picked === i ? ' on' : ''}`} disabled={disabled} onClick={() => pick(i)}>
          <Bubble on={picked === i} fill size={26}>
            {LETTERS[i]}
          </Bubble>
          <span className="ai-st-t">
            <b>{s.title}</b>
            <small>{s.sub}</small>
          </span>
        </button>
      ))}
    </div>
  );
}
