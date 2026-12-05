/** Taxminiy ball jadvallari (admin keyin tahrirlaydi). */
/** SAT bo'limi uchun taxminiy jadval: 200 + 600·(raw/max)^0.9, 10 ga yaxlitlangan. Admin tahrirlaydi. */
export function satTable(max: number): { raw: number; scaled: number }[] {
  return Array.from({ length: max + 1 }, (_, raw) => ({ raw, scaled: Math.round((200 + 600 * Math.pow(raw / max, 0.9)) / 10) * 10 }));
}

/** IELTS Reading/Listening (40 savol) uchun keng tarqalgan taxminiy band jadvali; boshqa sonlarga proporsional. */
export function ieltsTable(max: number): { raw: number; scaled: number }[] {
  const base: [number, number][] = [[0, 0], [1, 1], [2, 1.5], [4, 2.5], [6, 3], [8, 3.5], [10, 4], [13, 4.5], [15, 5], [19, 5.5], [23, 6], [27, 6.5], [30, 7], [33, 7.5], [35, 8], [37, 8.5], [39, 9]];
  const seen = new Map<number, number>();
  for (const [r, b] of base) seen.set(Math.round((r / 40) * max), b);
  return [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([raw, scaled]) => ({ raw, scaled }));
}
