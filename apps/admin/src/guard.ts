import type { NavigateFunction } from 'react-router-dom';
import { confirmDialog } from './controls';

/** Saqlanmagan o'zgarishlar bo'lsa, ilova ichidagi o'tishdan oldin so'raladi (muharrir o'rnatadi). */
export const leave: { dirty: () => boolean } = { dirty: () => false };

export async function canLeave(): Promise<boolean> {
  if (!leave.dirty()) return true;
  const ok = await confirmDialog({
    title: "Saqlanmagan o'zgarishlar bor",
    text: "Sahifadan chiqsangiz, oxirgi saqlashdan keyingi o'zgarishlar yo'qoladi.",
    ok: 'Saqlamasdan chiqish',
    cancel: 'Qolish',
    danger: true,
  });
  if (ok) leave.dirty = () => false;
  return ok;
}

export async function leaveTo(nav: NavigateFunction, to: string) {
  if (await canLeave()) nav(to);
}
