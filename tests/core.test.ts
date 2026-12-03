import { webcrypto } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { toBase64Url, verifyLicenseToken } from '../src/lib/cryptoLicense';
import { compileWebResumeHtml } from '../src/lib/cvHtmlExport';
import { createDefaultCvDraft } from '../src/lib/cvStorage';
import { matchResumeToJob } from '../src/lib/keywordMatcher';
import {
  analyzeExtractedResume,
  parseResumeTextToDraft,
} from '../src/lib/pdfXray';
import { sanitizeExternalUrl } from '../src/lib/sanitize';

describe('ATS PDF X-Ray Deterministic Analyzer', () => {
  it('flags image-only or Canva-broken PDFs with low score and specific diagnostics', () => {
    const report = analyzeExtractedResume({
      fileName: 'canva-broken.pdf',
      fileSizeKb: 1800,
      pageCount: 2,
      rawText: 'SARAH \uE012 \uFBFE\uFEAD\uFECC\uFEE0\uFE8D',
      columnInterleaveRatio: 0.45,
    });
    expect(report.score).toBeLessThan(35);
    expect(report.checks.find((c) => c.id === 'extractability')?.status).toBe('fail');
    expect(report.checks.find((c) => c.id === 'layout_columns')?.status).toBe('fail');
  });

  it('scores clean ATS single-column resume text high and parses contact info', () => {
    const cleanText = [
      'Omar Al-Mansoor',
      'omar@example.com | +966 50 123 4567 | linkedin.com/in/omar',
      'SUMMARY',
      'Senior Operations Manager with 6 years driving 34% growth and $45,000 savings.',
      'EXPERIENCE',
      'Led 9-person engineering team across 120,000 users improving conversion by 28%.',
      'EDUCATION',
      'B.Sc. Industrial Engineering, 2019',
      'SKILLS',
      'SQL, Power BI, Product Strategy, Data Analysis',
    ].join('\n');

    const report = analyzeExtractedResume({
      fileName: 'omar-ats.pdf',
      fileSizeKb: 140,
      pageCount: 1,
      rawText: cleanText,
      columnInterleaveRatio: 0,
    });
    expect(report.score).toBeGreaterThanOrEqual(85);
    expect(report.detectedEmail).toBe('omar@example.com');
    expect(report.detectedLink).toContain('linkedin.com/in/omar');

    const parsed = parseResumeTextToDraft(report, 'en');
    expect(parsed.fullName).toBe('Omar Al-Mansoor');
    expect(parsed.email).toBe('omar@example.com');
  });
});

describe('Bilingual Job Keyword Matcher', () => {
  it('detects matched and missing keywords across Arabic and English text', () => {
    const resume = 'خبرة في تحليل البيانات باستخدام SQL وإدارة المشاريع وتطوير الأعمال';
    const job = 'مطلوب خبرة في تحليل البيانات SQL و Power BI و Python وإدارة المشاريع';
    const res = matchResumeToJob(resume, job);

    expect(res.matched.some((k) => k.toLowerCase() === 'sql')).toBe(true);
    expect(res.missing.some((k) => k.toLowerCase() === 'python')).toBe(true);
    expect(res.matchPercent).toBeGreaterThan(20);
    expect(res.matchPercent).toBeLessThan(100);
  });
});

describe('ECDSA P-256 License Verification (SS1)', () => {
  it('verifies valid SS1 tokens and rejects tampered payloads', async () => {
    const kp = await webcrypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: 'P-256' },
      true,
      ['sign', 'verify']
    );
    const pubJwk = await webcrypto.subtle.exportKey('jwk', kp.publicKey);
    const payload = {
      id: 'lic_ss_1',
      plan: 'PRO' as const,
      holder: 'Layla Hassan',
      issuedAt: '2026-12-03T13:00:00Z',
    };
    const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
    const sigBuf = await webcrypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      kp.privateKey,
      new TextEncoder().encode(`SS1.${payloadB64}`)
    );
    const token = `SS1.${payloadB64}.${toBase64Url(new Uint8Array(sigBuf))}`;

    const ok = await verifyLicenseToken(token, pubJwk);
    expect(ok.valid).toBe(true);
    if (ok.valid) expect(ok.payload.holder).toBe('Layla Hassan');

    const tampered = `SS1.${toBase64Url(new TextEncoder().encode(JSON.stringify({ ...payload, plan: 'COACH' })))}.${token.split('.')[2]}`;
    const bad = await verifyLicenseToken(tampered, pubJwk);
    expect(bad.valid).toBe(false);
  });
});

describe('Web Resume Export XSS Hardening', () => {
  it('escapes HTML tags and strips unsafe javascript: links', () => {
    const draft = createDefaultCvDraft('en');
    draft.fullName = '<script>alert(1)</script>Omar';
    draft.linkedinOrPortfolio = 'javascript:alert(1)';
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBe('');

    const html = compileWebResumeHtml(draft, true);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('javascript:alert(1)');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;Omar');
  });
});
