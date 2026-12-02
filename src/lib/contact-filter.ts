/**
 * Hides phone numbers, emails, WhatsApp/Telegram links and similar off-platform
 * contact details from chat messages so deals stay on the platform.
 */
const PATTERNS: RegExp[] = [
  /[\w.+-]+\s*(@|\[at\]|\(at\))\s*[\w-]+\s*(\.|\[dot\]|\(dot\))\s*[a-z]{2,}/gi,
  /(\+?\s*9\s*4|\b0)[\s\-.()]*7[\s\-.()]*\d([\s\-.()]*\d){7}\b/g,
  /\b0[\s\-.]*\d{2}[\s\-.]*\d{3}[\s\-.]*\d{4}\b/g,
  /\b\d{9,12}\b/g,
  /(wa\.me|chat\.whatsapp\.com|t\.me|telegram\.me|m\.me|instagram\.com|facebook\.com|fb\.com)\/?\S*/gi,
];

const KEYWORDS = /\b(whats\s*app|watsapp|whtsapp|viber|telegram|imo|signal|call\s*me|my\s*number)\b/i;

export function filterContactInfo(text: string): { text: string; flagged: boolean } {
  let out = text;
  let flagged = false;
  for (const p of PATTERNS) {
    out = out.replace(p, () => {
      flagged = true;
      return "[hidden]";
    });
  }
  if (KEYWORDS.test(out)) flagged = true;
  return { text: out, flagged };
}
