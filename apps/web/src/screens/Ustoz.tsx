/**
 * AI ustoz bo'limi (minimal v2 maketi «v2 · AI ustoz»): bo'limning o'zi — ovozli Ustoz Nur (Nuqta, mikrofon),
 * pastda faqat AI tahlillar. Tayyor savollar to'plami yo'q. Matnli suhbat — /ustoz/chat.
 */
import { UstozChat } from './ustoz/UstozChat';

export function Ustoz() {
  return <UstozChat embedded />;
}
