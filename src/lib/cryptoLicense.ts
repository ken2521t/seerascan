import type { LicensePayload, LicenseRecord, LicenseTier } from '../types/cv';
import { LICENSE_PUBLIC_JWK } from './publicKey';

const STORAGE_KEY = 'ss_pro_license_v1';

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(input: string): Uint8Array<ArrayBuffer> {
  const padded =
    input.replace(/-/g, '+').replace(/_/g, '/') +
    '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Verifies an ECDSA P-256 signed SeeraScan license token (`SS1.<payload>.<sig>`).
 */
export async function verifyLicenseToken(
  rawToken: string,
  publicJwk: JsonWebKey = LICENSE_PUBLIC_JWK
): Promise<{ valid: true; payload: LicensePayload } | { valid: false; reason: string }> {
  const trimmed = rawToken.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3 || parts[0] !== 'SS1') {
    return { valid: false, reason: 'invalid_format' };
  }

  const [, payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) {
    return { valid: false, reason: 'invalid_format' };
  }

  try {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) {
      return { valid: false, reason: 'crypto_unavailable' };
    }

    const key = await subtle.importKey(
      'jwk',
      publicJwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );

    const encoded = new TextEncoder().encode(`SS1.${payloadB64}`);
    const dataBuf = new ArrayBuffer(encoded.length);
    const dataBytes = new Uint8Array(dataBuf);
    dataBytes.set(encoded);
    const sigBytes = fromBase64Url(sigB64);

    const ok = await subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      sigBytes,
      dataBytes
    );

    if (!ok) {
      return { valid: false, reason: 'bad_signature' };
    }

    const payloadJson = new TextDecoder().decode(fromBase64Url(payloadB64));
    const payload = JSON.parse(payloadJson) as LicensePayload;
    if (
      !payload ||
      (payload.plan !== 'PRO' && payload.plan !== 'COACH') ||
      !payload.holder
    ) {
      return { valid: false, reason: 'invalid_payload' };
    }

    return { valid: true, payload };
  } catch {
    return { valid: false, reason: 'verification_error' };
  }
}

export async function loadSavedLicense(): Promise<LicenseRecord | null> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LicenseRecord;
    if (!parsed?.token) return null;
    const verified = await verifyLicenseToken(parsed.token);
    if (!verified.valid) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return {
      token: parsed.token,
      payload: verified.payload,
      activatedAt: parsed.activatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function activateLicenseToken(
  token: string
): Promise<{ ok: true; record: LicenseRecord } | { ok: false; reason: string }> {
  const result = await verifyLicenseToken(token);
  if (!result.valid) {
    return { ok: false, reason: result.reason };
  }
  const record: LicenseRecord = {
    token: token.trim(),
    payload: result.payload,
    activatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Allow session activation if storage is disabled
  }
  return { ok: true, record };
}

export function clearSavedLicense(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getEffectiveTier(record: LicenseRecord | null): LicenseTier {
  if (!record) return 'FREE';
  return record.payload.plan;
}

export const FREE_LIMITS = {
  maxSavedCvs: 1,
  freeTemplates: ['swiss', 'nordic'] as const,
  freeKeywordCap: 5,
};
