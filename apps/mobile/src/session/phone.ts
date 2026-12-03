/** US phone entry on the number pad (M0 market). The server normalizes to E.164. */

export const US_PHONE_DIGITS = 10;

export function appendPhoneDigit(current: string, digit: string): string {
  return current.length >= US_PHONE_DIGITS ? current : current + digit;
}

/** Progressive display: "312" → "(312)", "3125550" → "(312) 555-0", full → "(312) 555-0100". */
export function formatUsPhone(digits: string): string {
  const area = digits.slice(0, 3);
  const prefix = digits.slice(3, 6);
  const line = digits.slice(6, 10);
  if (digits.length <= 3) return area.length === 3 ? `(${area})` : area;
  if (digits.length <= 6) return `(${area}) ${prefix}`;
  return `(${area}) ${prefix}-${line}`;
}
