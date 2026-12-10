const MARATHI_DIGITS_MAP: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

/**
 * Normalizes any entered phone / WhatsApp number (10-digit Indian mobile,
 * +91 / 91 prefixed, leading 0 prefixed, spaces/dashes, slash-separated,
 * or Marathi/Devanagari digits ०-९) into international digits suitable for wa.me/<number>.
 */
export function normalizeWhatsAppNumber(raw?: string | null): string {
  if (!raw) return '';
  const ascii = String(raw).replace(/[०-९]/g, (ch) => MARATHI_DIGITS_MAP[ch] ?? ch);
  // If multiple numbers are separated by "/" or ",", pick the first one
  const primary = ascii.split(/[\/,;]+/)[0] || '';
  let digits = primary.replace(/\D/g, '');
  if (!digits) return '';

  // Strip international 00 prefix (e.g. 0091...)
  if (digits.startsWith('00') && digits.length > 10) {
    digits = digits.slice(2);
  }

  // Handle 11-digit Indian number with leading 0 (e.g. 09823011223 -> 919823011223)
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `91${digits}`;
  }

  // Valid E.164 phone length (10 to 15 digits; India normalized is 12 digits)
  if (digits.length < 11 || digits.length > 15) {
    return '';
  }

  return digits;
}

export function formatWhatsAppDisplay(normalized: string): string {
  if (!normalized) return '';
  if (normalized.startsWith('91') && normalized.length === 12) {
    return `+91 ${normalized.slice(2)}`;
  }
  return `+${normalized}`;
}

/**
 * Builds a WhatsApp Click-to-Chat URL that opens directly on the target number's chat wall
 * with the pre-filled message when a valid phone number is provided.
 */
export function buildWhatsAppUrl(rawPhone: string | undefined | null, text: string): string {
  const phone = normalizeWhatsAppNumber(rawPhone);
  const encoded = encodeURIComponent(text);
  if (phone) {
    return `https://wa.me/${phone}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}
