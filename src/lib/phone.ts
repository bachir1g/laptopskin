// Algerian phone numbers. Mobile operators use the 05x, 06x and 07x ranges.
// Landlines exist but are not accepted for delivery contact.

export function normalizeAlgerianPhone(input: string): string | null {
  if (!input) return null;
  const cleaned = input.replace(/[\s\-.()/]/g, "");
  const local = cleaned.match(/^0([5-7]\d{8})$/);
  if (local) return `+213${local[1]}`;
  const intl = cleaned.match(/^(?:\+213|00213|213)([5-7]\d{8})$/);
  if (intl) return `+213${intl[1]}`;
  return null;
}

export function isValidAlgerianPhone(input: string): boolean {
  return normalizeAlgerianPhone(input) !== null;
}

export function displayPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("213") ? `0${digits.slice(3)}` : digits;
  if (local.length !== 10) return phone;
  return `${local.slice(0, 4)} ${local.slice(4, 6)} ${local.slice(6, 8)} ${local.slice(8)}`;
}

export function lastDigits(phone: string, n = 4): string {
  return phone.replace(/\D/g, "").slice(-n);
}
