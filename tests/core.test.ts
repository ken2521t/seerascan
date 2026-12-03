import { webcrypto } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { toBase64Url, verifyLicenseToken } from '../src/lib/cryptoLicense';
import {
  compileMarkdownResume,
  compilePlainTextResume,
  compileWebResumeHtml,
  compileWordDocHtml,
} from '../src/lib/cvHtmlExport';
import { createBlankCvDraft, createDefaultCvDraft } from '../src/lib/cvStorage';
import {
  detectCareerTrack,
  getBulletStrengthHint,
  getSuggestedSkillsForDraft,
} from '../src/lib/cvSuggestions';
import { evaluateCvDraftForExport } from '../src/lib/cvVerification';
import { matchResumeToJob } from '../src/lib/keywordMatcher';
import {
  analyzeExtractedResume,
  parseResumeTextToDraft,
  PdfScanError,
  scanPdfFile,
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

  it('recognizes extended executive headings, 40+ metrics, and scans real binary PDFs', async () => {
    const cvLines = [
      'MAHMOUD OSAMA SHEHADEH',
      'Sales, Customer Service & Operations Professional',
      'Amman, Jordan | Phone: 0789231061 | Email: shehadehm338@gmail.com',
      'PROFESSIONAL SUMMARY',
      'Adaptable professional with practical experience spanning customer service and industrial quality.',
      'PROFESSIONAL & OPERATIONAL EXPERIENCE',
      'Quality Assurance & Shift Operations Practicum — Specialty Hospitals | 2022 – 2026',
      '• Completed 40+ intensive rotating shifts for hundreds of patients and increased safety compliance by 30%.',
      'CORE SKILLS & COMPETENCIES',
      'Client Communication • Quality Control • SOPs • Flutter • Data Entry',
      'EDUCATION',
      'Bachelor of Science in Nursing — Isra University, Amman | 2023 – 2026',
    ];

    let stream = 'BT\n/F1 11 Tf\n50 760 Td\n15 TL\n';
    for (let i = 0; i < cvLines.length; i++) {
      const esc = cvLines[i]
        .replace(/[^\x20-\x7E]/g, '-')
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');
      stream += `${i === 0 ? '' : 'T* '}(${esc}) Tj\n`;
    }
    stream += 'ET\n';

    const objs = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
      `4 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}endstream\nendobj\n`,
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    ];
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (const o of objs) {
      offsets.push(Buffer.byteLength(pdf, 'utf8'));
      pdf += o;
    }
    const xrefPos = Buffer.byteLength(pdf, 'utf8');
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objs.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

    const bytes = Uint8Array.from(Buffer.from(pdf, 'binary'));
    const file = {
      name: 'mahmoud-real-test.pdf',
      type: 'application/pdf',
      size: bytes.byteLength,
      arrayBuffer: async () => bytes.buffer.slice(0),
    } as unknown as File;

    const report = await scanPdfFile(file);
    expect(report.detectedEmail).toBe('shehadehm338@gmail.com');
    expect(report.checks.find((c) => c.id === 'standard_sections')?.points).toBe(15);
    expect(report.checks.find((c) => c.id === 'impact_metrics')?.points).toBeGreaterThanOrEqual(6);

    const parsed = parseResumeTextToDraft(report, 'en');
    expect(parsed.fullName).toBe('MAHMOUD OSAMA SHEHADEH');
    expect(parsed.skills?.length).toBeGreaterThanOrEqual(4);

    await expect(
      scanPdfFile({ name: 'bad.pdf', type: 'application/pdf', size: 0, arrayBuffer: async () => new ArrayBuffer(0) } as File)
    ).rejects.toBeInstanceOf(PdfScanError);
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

describe('Web & Word Resume Export Customization & XSS Hardening', () => {
  it('escapes HTML tags, strips unsafe links, and honors custom color/order across HTML & Word exports', () => {
    const draft = createDefaultCvDraft('en');
    draft.fullName = '<script>alert(1)</script>Omar';
    draft.linkedinOrPortfolio = 'javascript:alert(1)';
    draft.style = {
      accentColor: '#047857',
      fontPreset: 'editorial',
      density: 'compact',
      headerAlign: 'center',
      sectionOrder: ['skills', 'experience', 'education', 'summary', 'certifications', 'languages'],
      hiddenSections: ['languages'],
    };
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBe('');

    const html = compileWebResumeHtml(draft, true);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('javascript:alert(1)');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;Omar');
    expect(html).toContain('--accent: #047857');
    expect(html).not.toContain('>Languages<');

    const doc = compileWordDocHtml(draft, true);
    expect(doc).not.toContain('<script>alert(1)</script>');
    expect(doc).toContain('#047857');

    const md = compileMarkdownResume(draft);
    expect(md).toContain('# <script>alert(1)</script>Omar');
    expect(md).not.toContain('## Languages');

    const txt = compilePlainTextResume(draft);
    expect(txt).toContain('CORE SKILLS');
  });
});

describe('From-Scratch Builder, Career Suggestions & Pre-Export Verification', () => {
  it('flags blank resumes as needing fixes and scores complete drafts high', () => {
    const blank = createBlankCvDraft('ar');
    expect(blank.fullName).toBe('');
    const blankReport = evaluateCvDraftForExport(blank);
    expect(blankReport.readyToExport).toBe(false);
    expect(blankReport.blockerCount).toBeGreaterThanOrEqual(4);
    expect(blankReport.grade).toBe('NEEDS_WORK');

    const complete = createDefaultCvDraft('en');
    const goodReport = evaluateCvDraftForExport(complete);
    expect(goodReport.readyToExport).toBe(true);
    expect(goodReport.blockerCount).toBe(0);
    expect(goodReport.score).toBeGreaterThanOrEqual(85);
    expect(['A', 'A+']).toContain(goodReport.grade);
  });

  it('detects career track suggestions and filters duplicate skills', () => {
    const nursingDraft = createBlankCvDraft('en');
    nursingDraft.headline = 'Registered Nurse & Clinical Quality Specialist';
    nursingDraft.skills = ['Patient Intake & Triage'];

    const track = detectCareerTrack(nursingDraft);
    expect(track).toBe('healthcare');

    const suggested = getSuggestedSkillsForDraft(nursingDraft, track, 'en');
    expect(suggested.length).toBeGreaterThanOrEqual(4);
    expect(suggested).not.toContain('Patient Intake & Triage');

    expect(getBulletStrengthHint('Helped customers daily at desk.', 'en')).not.toBeNull();
    expect(getBulletStrengthHint('Assisted 50+ patients daily with 98% satisfaction.', 'en')).toBeNull();
  });
});
