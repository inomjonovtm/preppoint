import { useState } from 'react';
import { AudioPlayer, Cross, Dropzone, pickFiles } from '../../controls';
import { AUDIO_ACCEPT, IMAGE_ACCEPT, clipboardImages, mediaUrl, uploadAudio, uploadImage } from '../../media';
import { Button, toast } from '../../ui';
import { tableToText, textToTable } from './model';

/** Savol rasmi (matndan keyin ko'rinadi): sudrab tashlash, tanlash yoki fokusda Ctrl+V. */
export function ImageSlot({ id, onChange, caption }: { id: string | null; onChange: (id: string | null) => void; caption?: string }) {
  const [busy, setBusy] = useState(false);
  const up = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      onChange((await uploadImage(f)).id);
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="figure" onPaste={(e) => {
      const [img] = clipboardImages(e.clipboardData);
      if (img) (e.preventDefault(), void up(img));
    }}>
      {id ? (
        <div className="fig fig-has">
          <img src={mediaUrl(id)} alt="Savol rasmi" />
          {busy && <span className="fig-busy">Yuklanmoqda…</span>}
        </div>
      ) : (
        <Dropzone accept={IMAGE_ACCEPT} onFiles={([f]) => void up(f)} busy={busy} className="fig" label="Savol rasmini qo'shish" onReject={() => toast.error('Faqat rasm: PNG, JPEG, WebP, GIF')}>
          <b>{busy ? 'Yuklanmoqda…' : 'Rasm qo\'shish'}</b>
          <span>tashlang, tanlang yoki Ctrl+V</span>
        </Dropzone>
      )}
      <div className="fig-side">
        <span className="figcap">{caption ?? "Savol rasmi matndan keyin chiqadi. Rasm matn ichida kerak bo'lsa, «Rasm» tugmasi yoki matnga Ctrl+V. O'lchami avtomatik moslanadi (1600 px gacha)."}</span>
        {id && (
          <div className="row gap6">
            <Button kind="well" small onClick={async () => up((await pickFiles(IMAGE_ACCEPT))[0])}>
              Almashtirish
            </Button>
            <Button kind="well" small onClick={() => onChange(null)}>
              Olib tashlash
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Blok audiosi (Listening). */
export function AudioSlot({ id, onChange }: { id: string | null; onChange: (id: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  const up = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      onChange((await uploadAudio(f)).id);
      toast.ok('Audio yuklandi');
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };
  if (id)
    return (
      <div className="audslot">
        <AudioPlayer src={mediaUrl(id)} />
        <div className="row gap6">
          <Button kind="well" small disabled={busy} onClick={async () => up((await pickFiles(AUDIO_ACCEPT))[0])}>
            {busy ? 'Yuklanmoqda…' : 'Almashtirish'}
          </Button>
          <Button kind="well" small onClick={() => onChange(null)}>
            Olib tashlash
          </Button>
        </div>
      </div>
    );
  return (
    <Dropzone accept={AUDIO_ACCEPT} onFiles={([f]) => void up(f)} busy={busy} className="drop-wide" label="Audio yuklash" onReject={() => toast.error('Faqat audio: MP3, M4A, OGG, WebM')}>
      <b>{busy ? 'Yuklanmoqda…' : 'Audio faylni tashlang yoki tanlang'}</b>
      <span>MP3, M4A, OGG yoki WebM · 8 MB gacha</span>
    </Dropzone>
  );
}

/** Ball jadvali: xom ball → shkala. Qatorlar bilan yoki matndan joylab. */
export function ScoreTable({ value, onChange, empty }: { value: { raw: number; scaled: number }[]; onChange: (v: { raw: number; scaled: number }[]) => void; empty?: string }) {
  const [paste, setPaste] = useState<string | null>(null);
  const set = (i: number, k: 'raw' | 'scaled', v: string) => {
    const n = Number(v.replace(',', '.'));
    if (v !== '' && !Number.isFinite(n)) return;
    onChange(value.map((r, j) => (j === i ? { ...r, [k]: v === '' ? 0 : n } : r)));
  };
  return (
    <div className="sct">
      {paste !== null ? (
        <>
          <textarea className="mono" rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'0:200\n10:400\n20:560'} aria-label="Ball jadvali matni" />
          <div className="row gap6">
            <Button
              kind="ink"
              small
              onClick={() => {
                const t = textToTable(paste);
                if (!t) return toast.error('Har qatorda «xom:shkala», masalan 20:560');
                onChange(t);
                setPaste(null);
              }}
            >
              Qo'llash
            </Button>
            <Button kind="well" small onClick={() => setPaste(null)}>
              Bekor
            </Button>
          </div>
        </>
      ) : (
        <>
          {value.length === 0 ? (
            <div className="sct-empty">{empty ?? "Jadval bo'sh"}</div>
          ) : (
            <div className="sct-list">
              <div className="sct-h" aria-hidden="true">
                <span>Xom ball</span>
                <span>Shkala</span>
                <span />
              </div>
              {value.map((r, i) => (
                <div key={i} className="sct-r">
                  <input inputMode="numeric" value={String(r.raw)} aria-label={`${i + 1}-qator xom ball`} onChange={(e) => set(i, 'raw', e.target.value)} />
                  <input inputMode="decimal" value={String(r.scaled)} aria-label={`${i + 1}-qator shkala`} onChange={(e) => set(i, 'scaled', e.target.value)} />
                  <button type="button" className="btn-ic" aria-label={`${i + 1}-qatorni o'chirish`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                    <Cross />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="row gap6 wrap">
            <Button kind="well" small onClick={() => onChange([...value, { raw: (value[value.length - 1]?.raw ?? -1) + 1, scaled: value[value.length - 1]?.scaled ?? 0 }])}>
              Qator qo'shish
            </Button>
            <Button kind="well" small onClick={() => setPaste(tableToText(value))}>
              Matndan joylash
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
