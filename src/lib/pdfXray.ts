import type {
  CvDraft,
  DiagnosticStatus,
  UiLang,
  XRayCheck,
  XRayReport,
} from '../types/cv';

export interface RawPdfExtraction {
  fileName: string;
  fileSizeKb: number;
  pageCount: number;
  rawText: string;
  columnInterleaveRatio: number;
  previewDataUrl?: string;
  isDemoBrokenCanva?: boolean;
}

const ARABIC_PRESENTATION_RE = /[\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const PRIVATE_USE_ICON_RE = /[\uE000-\uF8FF\uFFFD]/g;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /(?:\+?\d[\d\s\-()]{7,16}\d)/;
const LINK_RE = /(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in\/|github\.com\/)[A-Za-z0-9_.\-/]+/i;

export const SECTION_GROUPS = [
  {
    key: 'experience',
    re: /\b((?:work|professional|operational|relevant|clinical)?\s*(?:experience|employment|work history|career|practicum)|الخبرات|الخبرة العملية|التاريخ الوظيفي)\b/i,
  },
  {
    key: 'education',
    re: /\b(education|academic|qualifications?|degree|university|التعليم|المؤهل|الشهادات العلمية|الدراسة)\b/i,
  },
  {
    key: 'skills',
    re: /\b((?:core|key|technical)?\s*(?:skills|competencies)|technologies|tools|المهارات|الكفاءات|التقنيات)\b/i,
  },
  {
    key: 'summary',
    re: /\b((?:professional|executive|career)?\s*(?:summary|profile|objective)|about me|الملخص|نبذة|الهدف الوظيفي)\b/i,
  },
];

const TRAILING_DATE_RE =
  /^(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+)?\d{4}(?:\s*[–\-—/]\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+)?(?:\d{4}|Present|Current|Now|الآن|حتى\s+الآن))?$/i;

export class PdfScanError extends Error {
  readonly code: 'PASSWORD_REQUIRED' | 'NETWORK_ENGINE' | 'INVALID_PDF' | 'UNKNOWN';
  constructor(
    code: 'PASSWORD_REQUIRED' | 'NETWORK_ENGINE' | 'INVALID_PDF' | 'UNKNOWN',
    message: string
  ) {
    super(message);
    this.name = 'PdfScanError';
    this.code = code;
  }
}

/**
 * Pure deterministic ATS scoring & diagnostic engine.
 * Evaluates text extractability, Arabic glyph integrity, column ordering, contact parsing,
 * standard section headers, measurable metrics, and symbol pollution.
 */
export function analyzeExtractedResume(input: RawPdfExtraction): XRayReport {
  const cleanText = input.rawText.trim();
  const charCount = cleanText.replace(/\s+/g, '').length;
  const words = cleanText ? cleanText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const emailMatch = cleanText.match(EMAIL_RE);
  const phoneMatch = cleanText.match(PHONE_RE);
  const linkMatch = cleanText.match(LINK_RE);

  const checks: XRayCheck[] = [];

  // 1. Text Extractability (25 pts) — catches Canva/Photoshop image-only or outlined PDFs
  const isImageTrap = charCount < 80;
  const textPoints = isImageTrap ? 0 : wordCount >= 140 ? 25 : 14;
  checks.push({
    id: 'extractability',
    status: isImageTrap ? 'fail' : wordCount >= 140 ? 'pass' : 'warn',
    titleAr: 'قابلية قراءة النص (Text Layer)',
    titleEn: 'Selectable Text Layer',
    detailAr: isImageTrap
      ? `تم استخراج ${wordCount} كلمة فقط! الملف مصدّر كصورة أو خطوط مفرّغة (مثل تصدير Canva/Photoshop الخاطئ) — أنظمة الـ ATS تراه فارغاً تماماً.`
      : `تم استخراج ${wordCount} كلمة بنجاح (${charCount} حرف). الملف يحتوي على نص حقيقي قابل للفهرسة.`,
    detailEn: isImageTrap
      ? `Only ${wordCount} words extracted! File appears to be an image or outlined-font PDF — ATS parsers see it nearly blank.`
      : `Extracted ${wordCount} selectable words (${charCount} chars). Real text layer is readable by ATS parsers.`,
    points: textPoints,
    maxPoints: 25,
  });

  // 2. Column / Reading Order Integrity (15 pts)
  const colRatio = input.columnInterleaveRatio;
  let colStatus: DiagnosticStatus = 'pass';
  let colPts = 15;
  if (isImageTrap) {
    colStatus = 'fail';
    colPts = 0;
  } else if (colRatio > 0.25) {
    colStatus = 'fail';
    colPts = 4;
  } else if (colRatio > 0.1) {
    colStatus = 'warn';
    colPts = 9;
  }
  checks.push({
    id: 'layout_columns',
    status: colStatus,
    titleAr: 'تسلسل الأعمدة والقراءة الخطية',
    titleEn: 'Single-Column Reading Order',
    detailAr:
      colStatus === 'pass'
        ? 'ترتيب الأسطر متسلسل من الأعلى للأسفل دون تداخل أعمدة جانبية.'
        : `رصدنا تداخل أعمدة بنسبة ${Math.round(colRatio * 100)}% في نفس السطر الأفقي — الجداول أو الأعمدة المزدوجة قد تخلط التواريخ بالمهارات لدى الروبوت.`,
    detailEn:
      colStatus === 'pass'
        ? 'Lines flow cleanly top-to-bottom without horizontal column interleaving.'
        : `Detected ${Math.round(colRatio * 100)}% multi-column horizontal jumps — sidebars/tables can scramble reading order in legacy ATS.`,
    points: colPts,
    maxPoints: 15,
  });

  // 3. Arabic Glyph & Encoding Integrity (15 pts)
  const presMatches = cleanText.match(ARABIC_PRESENTATION_RE)?.length ?? 0;
  const puaMatches = cleanText.match(PRIVATE_USE_ICON_RE)?.length ?? 0;
  const corruptedRatio = charCount > 0 ? (presMatches + puaMatches) / charCount : 0;
  let encStatus: DiagnosticStatus = 'pass';
  let encPts = 15;
  if (isImageTrap) {
    encStatus = 'warn';
    encPts = 5;
  } else if (corruptedRatio > 0.06 || puaMatches >= 4) {
    encStatus = 'fail';
    encPts = 4;
  } else if (presMatches > 0 || puaMatches > 0) {
    encStatus = 'warn';
    encPts = 10;
  }
  checks.push({
    id: 'encoding_glyphs',
    status: encStatus,
    titleAr: 'سلامة الترميز والخطوط العربية والرموز',
    titleEn: 'Font Encoding & Icon Safety',
    detailAr:
      encStatus === 'pass'
        ? 'الخطوط والترميز قياسية (UTF-8 نظيف) بدون رموز أيقونات تالفة أو حروف معزولة.'
        : `تم رصد ${presMatches + puaMatches} رمزاً تالفاً أو أيقونة خط غير مقروءة (Presentation Forms / PUA) قد تظهر كمربعات عند استيراد النظام.`,
    detailEn:
      encStatus === 'pass'
        ? 'Clean Unicode character stream with no broken ligatures or private-use icon glyphs.'
        : `Found ${presMatches + puaMatches} isolated Arabic presentation glyphs or icon-font artifacts that break keyword matching.`,
    points: encPts,
    maxPoints: 15,
  });

  // 4. Contact Details Parsing (15 pts)
  const contactHits = [emailMatch, phoneMatch, linkMatch].filter(Boolean).length;
  const contactPts = contactHits === 3 ? 15 : contactHits === 2 ? 12 : contactHits === 1 ? 6 : 0;
  checks.push({
    id: 'contact_parsing',
    status: contactHits >= 2 ? 'pass' : contactHits === 1 ? 'warn' : 'fail',
    titleAr: 'استخراج بيانات التواصل (البريد والجوال والرابط)',
    titleEn: 'Contact Info Extractability',
    detailAr:
      contactHits >= 2
        ? `تم التقاط بيانات التواصل بنجاح (${[
            emailMatch ? 'البريد' : null,
            phoneMatch ? 'الهاتف' : null,
            linkMatch ? 'الرابط' : null,
          ]
            .filter(Boolean)
            .join('، ')}).`
        : 'تعذر قراءة البريد الإلكتروني أو رقم الهاتف بشكل واضح في الطبقة النصية (تجنب وضعها داخل صور أو ترويسات PDF معقدة).',
    detailEn:
      contactHits >= 2
        ? `Successfully parsed contact fields (${[
            emailMatch ? 'Email' : null,
            phoneMatch ? 'Phone' : null,
            linkMatch ? 'Link' : null,
          ]
            .filter(Boolean)
            .join(', ')}).`
        : 'Missing extractable email or phone in text layer (avoid placing contact info inside header graphics).',
    points: contactPts,
    maxPoints: 15,
  });

  // 5. Standard ATS Sections (15 pts)
  const foundSections = SECTION_GROUPS.filter((g) => g.re.test(cleanText)).map((g) => g.key);
  const secPts = Math.round((foundSections.length / SECTION_GROUPS.length) * 15);
  checks.push({
    id: 'standard_sections',
    status: foundSections.length >= 3 ? 'pass' : foundSections.length >= 2 ? 'warn' : 'fail',
    titleAr: 'العناوين القياسية للأقسام',
    titleEn: 'Standard ATS Section Headings',
    detailAr:
      foundSections.length >= 3
        ? `عناوين قياسية واضحة (${foundSections.length} من 4 أقسام أساسية).`
        : `تم رصد ${foundSections.length} من 4 عناوين قياسية (يفضّل استخدام عناوين صريحة: الملخص، الخبرات، التعليم، المهارات).`,
    detailEn:
      foundSections.length >= 3
        ? `Recognized ${foundSections.length}/4 core ATS headings clearly.`
        : `Only ${foundSections.length}/4 standard headings detected (use explicit Summary, Experience, Education, Skills titles).`,
    points: secPts,
    maxPoints: 15,
  });

  // 6. Quantified Metrics & Impact (10 pts)
  const metricHits =
    cleanText.match(
      /\b\d+(?:\.\d+)?%|\$\d[\d,]*|\b\d{1,4}\+(?=\s|$|[.,])|\b\d{2,}\+?\s*(?:users|clients|customers|patients|visitors|shifts|projects|orders|hours|years|months|teams|members|tickets|calls|عميل|عملاء|مشروع|مستخدم|موظف|مريض|زائر|نوبة|ساعة|سنة|سنوات|ريال|دولار)/gi
    )?.length ?? 0;
  const metricPts = metricHits >= 3 ? 10 : metricHits >= 1 ? 6 : 0;
  checks.push({
    id: 'impact_metrics',
    status: metricHits >= 3 ? 'pass' : metricHits >= 1 ? 'warn' : 'fail',
    titleAr: 'الأرقام ونتائج الإنجاز القابلة للقياس',
    titleEn: 'Quantified Achievements & Metrics',
    detailAr:
      metricHits >= 3
        ? `ممتاز! تحتوي السيرة على ${metricHits} مؤشرات رقمية تعزز التقييم أمام مدير التوظيف.`
        : `تم رصد ${metricHits} أرقام إنجاز فقط — أضف نسباً مئوية وأرقاماً (مثلاً: رفع المبيعات 25%، إدارة فريق من 6 أشخاص).`,
    detailEn:
      metricHits >= 3
        ? `Strong quantified impact (${metricHits} metrics detected).`
        : `Only ${metricHits} quantified metrics found — add percentages, revenue, or scale numbers.`,
    points: metricPts,
    maxPoints: 10,
  });

  // 7. Page Count Conciseness (5 pts)
  const pageOk = input.pageCount >= 1 && input.pageCount <= 2;
  const pagePts = pageOk ? 5 : 2;
  checks.push({
    id: 'page_count',
    status: pageOk ? 'pass' : 'warn',
    titleAr: 'طول الملف وعدد الصفحات',
    titleEn: 'Page Length & Conciseness',
    detailAr: pageOk
      ? `عدد الصفحات (${input.pageCount}) مثالي للمراجعة السريعة.`
      : `عدد الصفحات (${input.pageCount}) طويل نسبياً — يُنصح باختصار السيرة إلى صفحة أو صفحتين.`,
    detailEn: pageOk
      ? `Page count (${input.pageCount}) is optimal for recruiter scanning.`
      : `${input.pageCount} pages detected — condensing to 1–2 pages improves readability.`,
    points: pagePts,
    maxPoints: 5,
  });

  const score = Math.min(
    100,
    Math.max(
      0,
      checks.reduce((sum, c) => sum + c.points, 0)
    )
  );

  return {
    fileName: input.fileName,
    fileSizeKb: input.fileSizeKb,
    pageCount: input.pageCount,
    wordCount,
    charCount,
    score,
    rawText: cleanText,
    previewDataUrl: input.previewDataUrl,
    isDemoBrokenCanva: input.isDemoBrokenCanva,
    detectedEmail: emailMatch?.[0],
    detectedPhone: phoneMatch?.[0],
    detectedLink: linkMatch?.[0],
    checks,
  };
}

type PdfJsModule = typeof import('pdfjs-dist/legacy/build/pdf.mjs');

let cachedPdfJsPromise: Promise<PdfJsModule> | null = null;
let cachedWorkerUrlPromise: Promise<string | null> | null = null;

async function getPdfJs(): Promise<PdfJsModule> {
  if (!cachedPdfJsPromise) {
    cachedPdfJsPromise = import('pdfjs-dist/legacy/build/pdf.mjs').catch((err) => {
      cachedPdfJsPromise = null;
      throw err;
    });
  }
  return cachedPdfJsPromise;
}

async function getWorkerUrl(): Promise<string | null> {
  if (typeof Worker === 'undefined') return null;
  if (!cachedWorkerUrlPromise) {
    cachedWorkerUrlPromise = import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker&url')
      .then((m) => m.default)
      .catch(() => {
        cachedWorkerUrlPromise = null;
        return null;
      });
  }
  return cachedWorkerUrlPromise;
}

/**
 * Quietly preloads the legacy PDF engine and compiled JS worker after first paint
 * so later scans do not fail or stall on transient network/preview hiccups.
 */
export function warmupPdfEngine(): void {
  void getPdfJs().catch(() => {});
  if (typeof Worker !== 'undefined') {
    void getWorkerUrl().catch(() => {});
  }
}

function classifyPdfError(err: unknown): PdfScanError {
  if (err instanceof PdfScanError) return err;
  const msg = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  const name = err instanceof Error ? err.name : '';
  if (name === 'PasswordException' || /password/i.test(msg)) {
    return new PdfScanError('PASSWORD_REQUIRED', msg);
  }
  if (/failed to fetch|dynamically imported module|loading chunk|networkerror/i.test(msg)) {
    return new PdfScanError('NETWORK_ENGINE', msg);
  }
  if (/invalid pdf|missing pdf|unexpectedresponse|formaterror/i.test(name + ' ' + msg)) {
    return new PdfScanError('INVALID_PDF', msg);
  }
  return new PdfScanError('UNKNOWN', msg);
}

async function openPdfDocument(pdfjsLib: PdfJsModule, bytes: Uint8Array) {
  const workerUrl = await getWorkerUrl();
  if (pdfjsLib.GlobalWorkerOptions && workerUrl) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
  }

  const primaryTask = pdfjsLib.getDocument({
    data: bytes.slice(),
    useSystemFonts: true,
    stopAtErrors: false,
    verbosity: 0,
  });

  try {
    const pdf = await primaryTask.promise;
    return { loadingTask: primaryTask, pdf };
  } catch (primaryErr) {
    void primaryTask.destroy().catch(() => {});
    const classified = classifyPdfError(primaryErr);
    if (classified.code === 'PASSWORD_REQUIRED' || classified.code === 'INVALID_PDF') {
      throw classified;
    }

    // Fallback to in-thread PDF.js worker if isolated Web Worker fails (e.g. CSP or MIME restrictions)
    const workerNs = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs').catch((err) => {
      throw classifyPdfError(err);
    });
    (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = workerNs;

    const fallbackTask = pdfjsLib.getDocument({
      data: bytes.slice(),
      useSystemFonts: true,
      stopAtErrors: false,
      verbosity: 0,
    });
    try {
      const pdf = await fallbackTask.promise;
      return { loadingTask: fallbackTask, pdf };
    } catch (fallbackErr) {
      void fallbackTask.destroy().catch(() => {});
      throw classifyPdfError(fallbackErr);
    }
  }
}

/**
 * Scans a user-selected PDF strictly inside the browser using polyfilled legacy pdfjs-dist,
 * rendering Page 1 preview safely and inspecting text layer coordinates.
 */
export async function scanPdfFile(file: File): Promise<XRayReport> {
  if (file.size === 0) {
    throw new PdfScanError('INVALID_PDF', 'Empty 0-byte PDF file.');
  }

  let pdfjsLib: PdfJsModule;
  try {
    pdfjsLib = await getPdfJs();
  } catch (err) {
    throw classifyPdfError(err);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const { loadingTask, pdf } = await openPdfDocument(pdfjsLib, bytes);

  let previewDataUrl: string | undefined;
  const pageTexts: string[] = [];
  let totalItems = 0;
  let horizontalJumps = 0;

  try {
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      if (p === 1 && typeof document !== 'undefined') {
        try {
          const viewport = page.getViewport({ scale: 1.35 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
            previewDataUrl = canvas.toDataURL('image/png');
          }
        } catch {
          // Never fail text-layer extraction if Page 1 visual rasterization hits a custom shading/font quirk
        }
      }

      const textContent = await page.getTextContent();
      const lines: string[] = [];
      let currentLine = '';
      let prevY: number | null = null;
      let prevX: number | null = null;

      for (const rawItem of textContent.items) {
        if (!('str' in rawItem)) continue;
        const str = rawItem.str;
        const trimmed = str.trim();
        const hasEol = 'hasEOL' in rawItem && Boolean(rawItem.hasEOL);
        if (!trimmed) {
          if (hasEol && currentLine.trim()) {
            lines.push(currentLine.trim());
            currentLine = '';
            prevY = null;
            prevX = null;
          }
          continue;
        }
        const x = rawItem.transform[4];
        const y = rawItem.transform[5];
        totalItems += 1;

        const sameLine = prevY !== null && Math.abs(y - prevY) < 3;
        if (sameLine && prevX !== null) {
          const dx = x - prevX;
          const isBackwardJump = dx < -190;
          const isNonDateForwardSplit = dx > 190 && !TRAILING_DATE_RE.test(trimmed);
          if (isBackwardJump || isNonDateForwardSplit) {
            horizontalJumps += 1;
          }
        }

        if (prevY !== null && Math.abs(y - prevY) > 3.5) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = str;
        } else {
          currentLine += (currentLine ? ' ' : '') + str;
        }
        if (hasEol) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = '';
          prevY = null;
          prevX = null;
        } else {
          prevY = y;
          prevX = x;
        }
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      pageTexts.push(lines.join('\n'));
    }
  } finally {
    void loadingTask.destroy().catch(() => {});
  }

  return analyzeExtractedResume({
    fileName: file.name,
    fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
    pageCount: pdf.numPages,
    rawText: pageTexts.join('\n\n'),
    columnInterleaveRatio: totalItems > 0 ? horizontalJumps / totalItems : 0,
    previewDataUrl,
  });
}

function drawSpecimenCanvas(kind: 'broken' | 'clean', lang: UiLang): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 560, 760);

  if (kind === 'broken') {
    // Visual representation of a heavily styled 2-column Canva PDF with graphics
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 185, 760);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(92, 92, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('SARAH AHMED', 34, 168);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.fillText('GRAPHIC DESIGNER', 32, 190);
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(28, 225, 130, 8);
    ctx.fillRect(28, 250, 95, 8);
    ctx.fillRect(28, 275, 115, 8);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(lang === 'ar' ? 'ملف Canva بتصميم عمودين وأيقونات' : 'Styled Canva 2-Column PDF', 215, 70);
    ctx.fillStyle = '#64748b';
    ctx.font = '13px sans-serif';
    ctx.fillText('• Designed 40+ brand kits & social campaigns', 215, 120);
    ctx.fillText('• Adobe Photoshop / Illustrator / Figma', 215, 148);
    ctx.fillStyle = '#e2e8f0';
    for (let y = 190; y < 650; y += 34) {
      ctx.fillRect(215, y, 290, 14);
    }
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Omar Al-Mansoor', 44, 70);
    ctx.fillStyle = '#475569';
    ctx.font = '13px sans-serif';
    ctx.fillText('omar@example.com  |  +966 50 123 4567  |  linkedin.com/in/omar', 44, 96);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(44, 115, 472, 2);
    ctx.fillStyle = '#1d4ed8';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('SUMMARY', 44, 148);
    ctx.fillText('EXPERIENCE', 44, 240);
    ctx.fillText('SKILLS & EDUCATION', 44, 460);
    ctx.fillStyle = '#334155';
    ctx.font = '12px sans-serif';
    ctx.fillText('Senior Product & Operations Specialist with 6+ years driving 34% efficiency...', 44, 174);
    ctx.fillText('• Led cross-functional launch increasing retention by 28% across 140k users', 44, 272);
    ctx.fillText('• Automated reporting pipelines saving $45,000 annually', 44, 298);
    ctx.fillStyle = '#e2e8f0';
    for (let y = 330; y < 420; y += 26) ctx.fillRect(44, y, 450, 10);
    for (let y = 490; y < 660; y += 26) ctx.fillRect(44, y, 450, 10);
  }
  return canvas.toDataURL('image/png');
}

export function runBrokenCanvaDemo(lang: UiLang): XRayReport {
  return analyzeExtractedResume({
    fileName: 'Canva-Portfolio-CV-Final.pdf',
    fileSizeKb: 2450,
    pageCount: 2,
    columnInterleaveRatio: 0.42,
    isDemoBrokenCanva: true,
    previewDataUrl: drawSpecimenCanvas('broken', lang),
    rawText:
      'SARAH \uE012 \uE014 AHMED GRAPHIC DESIGNER EXPERIENCE \uFBFE\uFEAD\uFECC\uFEE0\uFE8D Skills Photoshop \uFFFD Figma 2022 \uE019 Present Designed posters social media\n' +
      'Contact Info inside header image',
  });
}

export function runCleanAtsDemo(lang: UiLang): XRayReport {
  return analyzeExtractedResume({
    fileName: 'Omar-AlMansoor-ATS-Executive.pdf',
    fileSizeKb: 142,
    pageCount: 1,
    columnInterleaveRatio: 0,
    previewDataUrl: drawSpecimenCanvas('clean', lang),
    rawText: [
      'Omar Al-Mansoor',
      'Senior Product & Operations Manager',
      'omar@example.com | +966 50 123 4567 | linkedin.com/in/omar-mansoor | Riyadh, Saudi Arabia',
      '',
      'SUMMARY',
      'Results-driven Product & Operations Specialist with 6+ years of experience scaling SaaS and fintech workflows across MENA. Increased onboarding conversion by 34%, reduced operational overhead by $45,000 annually, and led cross-functional delivery across engineering and customer success teams.',
      '',
      'EXPERIENCE',
      'Lead Product Operations Manager — Horizon Tech | 2023 – Present',
      '• Launched automated onboarding workflow reducing customer turnaround time by 42% across 120,000 active users.',
      '• Directed a 9-person cross-functional team to deliver 18 quarterly product releases with 99.9% uptime and zero critical escalations.',
      '',
      'Operations Analyst — Gulf Commerce Group | 2020 – 2023',
      '• Built SQL and Power BI executive dashboards cutting weekly reporting effort by 65% and lifting net margin by 11%.',
      '',
      'EDUCATION',
      'B.Sc. in Industrial Engineering & Management — King Fahd University, 2019',
      '',
      'SKILLS',
      'Product Management, SQL, Power BI, Data Analysis, Agile, Jira, Financial Modeling, Stakeholder Alignment, Arabic, English',
    ].join('\n'),
  });
}

/**
 * Extracts structured fields and sections from raw PDF text so a user can repair
 * a broken resume cleanly inside the Executive CV Studio.
 */
export function parseResumeTextToDraft(
  report: XRayReport,
  fallbackLang: UiLang
): Partial<CvDraft> {
  const cleanedLines = report.rawText
    .split(/\r?\n/)
    .map((l) => l.replace(PRIVATE_USE_ICON_RE, '').replace(ARABIC_PRESENTATION_RE, '').trim())
    .filter(Boolean);

  const hasArabic = /[\u0600-\u06FF]{4,}/.test(report.rawText);
  const detectedLang: UiLang = hasArabic ? 'ar' : report.rawText.trim().length > 20 ? 'en' : fallbackLang;

  const firstNonEmail = cleanedLines.find((l) => !EMAIL_RE.test(l) && l.length <= 60);
  const fullName = firstNonEmail || (detectedLang === 'ar' ? 'الاسم الكامل' : 'Full Name');

  const summaryIdx = cleanedLines.findIndex(
    (l) =>
      l.length <= 50 &&
      /^(?:(?:professional|executive|career)\s+)?(?:summary|profile|objective|about me)|^(?:الملخص(?:\s+المهني)?|نبذة(?:\s+عن)?)/i.test(
        l
      )
  );
  const expIdx = cleanedLines.findIndex(
    (l) =>
      l.length <= 55 &&
      /^(?:(?:work|professional|operational|relevant|clinical)(?:\s*&\s*(?:work|professional|operational))?\s+)?(?:experience|employment|work history)|^(?:الخبرات(?:\s+العملية)?|الخبرة\s+العملية|التاريخ\s+الوظيفي)/i.test(
        l
      )
  );
  const eduIdx = cleanedLines.findIndex(
    (l) =>
      l.length <= 50 &&
      /^(?:academic\s+)?(?:education|qualifications?)(?:\s*&\s*(?:training|certifications?))?|^(?:التعليم(?:\s+والمؤهلات)?|المؤهل(?:ات)?(?:\s+العلمية)?)/i.test(
        l
      )
  );
  const skillsIdx = cleanedLines.findIndex(
    (l) =>
      l.length <= 50 &&
      /^(?:(?:core|key|technical)\s+)?(?:skills|competencies)(?:\s*&\s*(?:competencies|tools|technologies))?|^(?:المهارات(?:\s+والكفاءات)?|الكفاءات)/i.test(
        l
      )
  );

  const nextSectionAfter = (start: number) => {
    const indices = [summaryIdx, expIdx, eduIdx, skillsIdx].filter((i) => i > start);
    return indices.length ? Math.min(...indices) : cleanedLines.length;
  };

  let summary = '';
  if (summaryIdx >= 0) {
    summary = cleanedLines.slice(summaryIdx + 1, nextSectionAfter(summaryIdx)).join(' ').slice(0, 480);
  } else {
    summary = cleanedLines
      .slice(1, 4)
      .filter((l) => !EMAIL_RE.test(l) && !PHONE_RE.test(l))
      .join(' ')
      .slice(0, 320);
  }

  let skills: string[] = [];
  if (skillsIdx >= 0) {
    const skillChunk = cleanedLines.slice(skillsIdx + 1, nextSectionAfter(skillsIdx)).join(', ');
    const parsedSkills = skillChunk
      .split(/[,،•·|]+|\s+[-–]\s+/)
      .map((s) => s.replace(/^[^:]{2,28}:\s*/, '').trim())
      .filter((s) => s.length >= 2 && s.length <= 45);
    if (parsedSkills.length > 0) skills = [...new Set(parsedSkills)].slice(0, 14);
  }

  let experiences: CvDraft['experiences'] = [];
  if (expIdx >= 0) {
    const expLines = cleanedLines.slice(expIdx + 1, nextSectionAfter(expIdx));
    if (expLines.length > 0) {
      const bullets = expLines
        .filter((l) => l.startsWith('•') || l.startsWith('-'))
        .map((l) => l.replace(/^[•\-]\s*/, '').trim());
      experiences = [
        {
          id: `exp_imp_${Date.now().toString(36)}`,
          role: expLines[0]?.replace(/[•\-]/g, '').trim() || (detectedLang === 'ar' ? 'المسمى الوظيفي' : 'Role'),
          company: '',
          location: '',
          period: '',
          bullets: bullets.length > 0 ? bullets : expLines.slice(1, 5),
        },
      ];
    }
  } else {
    experiences = [
      {
        id: `exp_imp_${Date.now().toString(36)}`,
        role: detectedLang === 'ar' ? 'المسمى الوظيفي السابق' : 'Previous Role Title',
        company: detectedLang === 'ar' ? 'اسم الشركة' : 'Company Name',
        location: '',
        period: '2022 – Present',
        bullets: [
          detectedLang === 'ar'
            ? 'أضف أبرز إنجازاتك بالأرقام والنسب المئوية هنا.'
            : 'Add your quantified achievements and impact metrics here.',
        ],
      },
    ];
  }

  let education: CvDraft['education'] = [];
  if (eduIdx >= 0) {
    const eduLines = cleanedLines.slice(eduIdx + 1, nextSectionAfter(eduIdx));
    if (eduLines[0]) {
      education = [
        {
          id: `edu_imp_${Date.now().toString(36)}`,
          degree: eduLines[0],
          institution: eduLines[1] || '',
          year: '',
        },
      ];
    }
  } else {
    education = [
      {
        id: `edu_imp_${Date.now().toString(36)}`,
        degree: detectedLang === 'ar' ? 'المؤهل العلمي' : 'Degree / Major',
        institution: detectedLang === 'ar' ? 'الجامعة أو المعهد' : 'University / Institute',
        year: '',
      },
    ];
  }

  const patch: Partial<CvDraft> = {
    lang: detectedLang,
    fullName,
    headline:
      cleanedLines[1] &&
      !EMAIL_RE.test(cleanedLines[1]) &&
      !PHONE_RE.test(cleanedLines[1]) &&
      cleanedLines[1].length <= 65 &&
      summaryIdx !== 1
        ? cleanedLines[1]
        : detectedLang === 'ar'
          ? 'أخصائي / المسمى الوظيفي'
          : 'Specialist / Target Title',
    email: report.detectedEmail || '',
    phone: report.detectedPhone || '',
    location: '',
    linkedinOrPortfolio: report.detectedLink || '',
    summary:
      summary ||
      (detectedLang === 'ar'
        ? 'ملخص مهني يبرز الخبرات الأساسية والإنجازات الرقمية.'
        : 'Concise professional summary highlighting core expertise and measurable impact.'),
    skills,
    experiences,
    education,
    certifications: [],
  };

  return patch;
}
