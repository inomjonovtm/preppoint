import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * React effekt qaytargan qiymatni «tozalash» funksiyasi deb chaqiradi. `useEffect(() => el.scrollIntoView())` kabi
 * qisqa yozuv Chrome 158'da Promise qaytaradi va sahifadan chiqishda «a is not a function» bilan ilova yiqiladi
 * (2026-12-07, /ustoz). Qisqa yozuvga faqat aniq xavfsiz holatlar ruxsat: setState, backButton (tozalash qaytaradi)
 * va oldindan tayyorlangan tozalash funksiyasi.
 */
const SRC = join(__dirname, '..', 'src');
const SAFE = /^(set[A-Z]\w*\(|backButton\(|\(\) =>|end,)/;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}

describe('effektlar faqat tozalash funksiyasini qaytaradi', () => {
  it("qisqa `useEffect(() => ifoda)` faqat xavfsiz ifodalar bilan", () => {
    const bad: string[] = [];
    for (const f of files(SRC)) {
      readFileSync(f, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          const m = line.match(/use(?:Layout)?Effect\(\(\) => (?!\{)(.*)/);
          if (m && !SAFE.test(m[1].trim())) bad.push(`${f.slice(SRC.length + 1)}:${i + 1}: ${line.trim()}`);
        });
    }
    expect(bad).toEqual([]);
  });
});
