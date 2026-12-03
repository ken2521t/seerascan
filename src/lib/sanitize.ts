const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

/** Escapes arbitrary user-provided strings for safe insertion into HTML text or attributes. */
export function escapeHtml(input: string | number | undefined | null): string {
  if (input === undefined || input === null) return '';
  return String(input).replace(/[&<>"'`]/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

/** Validates an external URL (http/https only) to prevent javascript:/data: injection in links. */
export function sanitizeExternalUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

/** Validates safe raster image data URIs or https image URLs (rejects unsafe SVG/script URIs). */
export function sanitizeImageSrc(src: string | undefined | null): string {
  if (!src) return '';
  const trimmed = src.trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return sanitizeExternalUrl(trimmed);
}

/** Strips non-digit characters for WhatsApp wa.me links. */
export function sanitizePhoneDigits(phone: string | undefined | null): string {
  if (!phone) return '';
  return phone.replace(/[^\d]/g, '');
}

/** Safe JSON embedding inside a `<script type="application/json">` tag without closing-tag breakouts. */
export function safeJsonForScriptTag(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
