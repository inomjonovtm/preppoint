import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { AdminTtsReq, AdminTtsRes } from '@marra/shared';
import { ApiError } from '../../api';
import { useAuth } from '../../auth';
import { AudioPlayer, Modal, Select } from '../../controls';
import { Button, Spinner } from '../../ui';
import type { Ed } from './types';

/** OpenAI TTS ovozlari (gpt-4o-mini-tts). */
const VOICES = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse'];
const voiceOpts = [{ value: '', label: 'Sozlamadagi', text: 'Sozlamadagi', hint: 'AI sozlamalaridagi ovoz' }, ...VOICES.map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1), text: v }))];

/** Serverdagi parseTranscript bilan bir xil: «A: …», «B: …», «NARRATOR: …» qatorlari; belgisiz qator — oldingi so'zlovchi. */
const SPEAKER_LINE = /^\s*\**\s*([A-Za-z][A-Za-z0-9 ._-]{0,19}?)\s*\**\s*:\s*(.+)$/;
export function transcriptSpeakers(body: string): { speakers: { name: string; lines: number; chars: number }[]; marked: boolean } {
  const map = new Map<string, { lines: number; chars: number }>();
  let speaker = 'NARRATOR';
  let marked = false;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.replace(/^#+\s*/, '').trim();
    if (!line) continue;
    const m = SPEAKER_LINE.exec(line);
    let text = line;
    if (m && m[1].split(/\s+/).length <= 3) {
      speaker = m[1].trim().toUpperCase();
      text = m[2].trim();
      marked = true;
    }
    const cur = map.get(speaker) ?? { lines: 0, chars: 0 };
    map.set(speaker, { lines: cur.lines + 1, chars: cur.chars + text.length });
  }
  return { speakers: [...map.entries()].map(([name, v]) => ({ name, ...v })), marked };
}

type Phase = { kind: 'setup' } | { kind: 'busy' } | { kind: 'done'; res: AdminTtsRes } | { kind: 'error'; title: string; text: string; settings?: boolean };

function explain(e: unknown): Extract<Phase, { kind: 'error' }> {
  if (e instanceof ApiError) {
    if (e.status === 503 || e.code === 'ai_unavailable') return { kind: 'error', title: 'OpenAI kaliti sozlanmagan', text: "Ovoz yaratish uchun Sozlamalar → AI bo'limida «OpenAI API kaliti»ni kiriting. Kalitsiz audio faqat fayl sifatida yuklanadi.", settings: true };
    if (e.status === 413 || e.code === 'audio_too_large') return { kind: 'error', title: 'Audio juda katta', text: "Tayyor audio 8 MB chegarasidan oshdi. Transkriptni ikki blokka bo'ling yoki qisqartiring, so'ng qayta urinib ko'ring." };
    if (e.status === 502 || e.code === 'tts_failed') return { kind: 'error', title: 'OpenAI ovoz yaratmadi', text: `Xizmat javob bermadi yoki so'rovni rad etdi${e.message && !/^Xato \d+$/.test(e.message) ? `: ${e.message}` : ''}. Birozdan keyin qayta urinib ko'ring.` };
    return { kind: 'error', title: 'Ovoz yaratilmadi', text: e.message };
  }
  return { kind: 'error', title: 'Ovoz yaratilmadi', text: e instanceof Error ? e.message : String(e) };
}

const mb = (b: number) => `${(b / 1024 / 1024).toFixed(b < 1024 * 1024 ? 2 : 1)} MB`;

export function TtsModal({ ed, sk, onClose, run }: { ed: Ed; sk: string | null; onClose: () => void; run: (sk: string, body: AdminTtsReq) => Promise<AdminTtsRes> }) {
  const { can } = useAuth();
  const s = ed.t.sections.find((x) => x._k === sk);
  const body = s?.passage?.body ?? '';
  const parsed = useMemo(() => transcriptSpeakers(body), [body]);
  const [voices, setVoices] = useState<Record<string, string>>({});
  const [instructions, setInstructions] = useState('');
  const [phase, setPhase] = useState<Phase>({ kind: 'setup' });
  useEffect(() => {
    if (sk) setPhase({ kind: 'setup' });
  }, [sk]);
  if (!sk || !s) return null;
  const busy = phase.kind === 'busy';
  const empty = !body.trim();
  const chars = parsed.speakers.reduce((a, x) => a + x.chars, 0);

  const go = async () => {
    setPhase({ kind: 'busy' });
    const picked = Object.fromEntries(Object.entries(voices).filter(([, v]) => v));
    try {
      const res = await run(sk, { ...(Object.keys(picked).length ? { voices: picked } : {}), ...(instructions.trim() ? { instructions: instructions.trim() } : {}) });
      setPhase({ kind: 'done', res });
    } catch (e) {
      setPhase(explain(e));
    }
  };

  const footer =
    phase.kind === 'done' ? (
      <>
        <Button kind="well" onClick={() => setPhase({ kind: 'setup' })}>
          Qayta yaratish
        </Button>
        <Button kind="ink" onClick={onClose} data-autofocus>
          Tayyor
        </Button>
      </>
    ) : (
      <>
        <span className="small mut grow">{ed.dirty && !busy ? "Avval testdagi o'zgarishlar saqlanadi." : busy ? 'Yopmang — natija shu oynada chiqadi.' : ''}</span>
        <Button kind="well" onClick={onClose} disabled={busy}>
          Bekor qilish
        </Button>
        <Button kind="ink" onClick={() => void go()} disabled={busy || empty}>
          {phase.kind === 'error' ? 'Qayta urinish' : s.audioMediaId ? 'Audioni qayta yaratish' : 'Ovoz yaratish'}
        </Button>
      </>
    );

  return (
    <Modal open onClose={() => !busy && onClose()} title="Ovoz yaratish (TTS)" size="md" footer={footer}>
      <div className="stack14">
        <p className="modal-text">
          «{s.title}» transkriptidan OpenAI audio yasaydi va blok audiosi qilib qo'yadi{s.audioMediaId ? ' (hozirgisi almashtiriladi)' : ''}. Transkript o'quvchiga ko'rinmaydi.
        </p>
        {empty ? (
          <div className="tts-empty">
            <b>Transkript bo'sh</b>
            <span>Blokning «Transkript» maydoniga matnni so'zlovchi belgilari bilan yozing: «A: Hello…», «B: Hi…», «NARRATOR: You will hear…».</span>
          </div>
        ) : phase.kind === 'busy' ? (
          <div className="tts-busy">
            <Spinner inline />
            <b>Ovoz yaratilmoqda…</b>
            <span>{parsed.speakers.length} so'zlovchi, taxminan {Math.max(1, Math.round(chars / 900))} daqiqalik matn. Bir-ikki daqiqa olishi mumkin.</span>
          </div>
        ) : phase.kind === 'done' ? (
          <div className="stack12">
            <div className="tts-ok">
              <b>Audio tayyor va blokka qo'yildi</b>
              <span>
                {mb(phase.res.bytes)} · {phase.res.segments} bo'lak · {phase.res.speakers.join(', ')}
              </span>
            </div>
            <AudioPlayer src={phase.res.url} />
            {phase.res.warnings.length > 0 && (
              <div className="tts-warn" role="note">
                <b>Eslatmalar</b>
                <ul>
                  {phase.res.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <>
            {phase.kind === 'error' && (
              <div className="tts-err" role="alert">
                <b>{phase.title}</b>
                <span>{phase.text}</span>
                {phase.settings && can('settings.manage') && (
                  <Link to="/settings" className="btn btn-well btn-sm" onClick={onClose}>
                    Sozlamalarni ochish
                  </Link>
                )}
              </div>
            )}
            {!parsed.marked && <div className="tts-warn">So'zlovchi belgilari (A: / B: / NARRATOR:) topilmadi — butun matn bitta ovoz bilan o'qiladi.</div>}
            <div className="tts-sp">
              <div className="tts-sp-h" aria-hidden="true">
                <span>So'zlovchi</span>
                <span>Ovoz</span>
              </div>
              {parsed.speakers.map((sp) => (
                <div key={sp.name} className="tts-sp-r">
                  <div>
                    <b>{sp.name}</b>
                    <span className="small mut">
                      {sp.lines} qator · {sp.chars} belgi
                    </span>
                  </div>
                  <Select size="sm" value={voices[sp.name] ?? ''} onChange={(v) => setVoices({ ...voices, [sp.name]: v })} options={voiceOpts} aria-label={`${sp.name}: ovoz`} popWidth={220} />
                </div>
              ))}
            </div>
            <label className="field">
              <span className="field-l">Ohang bo'yicha ko'rsatma (ixtiyoriy)</span>
              <textarea rows={2} maxLength={1000} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Standart: tabiiy, o'rtacha tezlikda, imtihon yozuvidek aniq talaffuz" />
            </label>
          </>
        )}
      </div>
    </Modal>
  );
}
