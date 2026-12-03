export interface KeywordMatchResult {
  matchPercent: number;
  totalJobKeywords: number;
  matched: string[];
  missing: string[];
}

const EN_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'you', 'will',
  'your', 'have', 'has', 'our', 'who', 'can', 'all', 'not', 'but', 'into',
  'more', 'about', 'work', 'working', 'team', 'role', 'job', 'years', 'year',
  'experience', 'required', 'preferred', 'strong', 'good', 'excellent', 'skills',
  'ability', 'using', 'including', 'across', 'must', 'should', 'within', 'such',
  'as', 'we', 'in', 'on', 'to', 'of', 'a', 'an', 'or', 'by', 'be', 'is', 'at',
]);

const AR_STOP_WORDS = new Set([
  'في', 'من', 'على', 'إلى', 'الى', 'عن', 'مع', 'أو', 'او', 'و', 'ثم', 'أن',
  'ان', 'التي', 'الذي', 'هذا', 'هذه', 'ذلك', 'تلك', 'لدى', 'خبرة', 'سنوات',
  'العمل', 'ضمن', 'فريق', 'مهارات', 'القدرة', 'مطلوب', 'يفضل', 'إجادة', 'اجادة',
  'عالية', 'جيدة', 'ممتازة', 'بشكل', 'كامل', 'جميع', 'خلال', 'حول', 'كما', 'بين',
  'نبحث', 'تبحث', 'شركة', 'مؤسسة', 'فرصة', 'المرشح', 'لرفع', 'معدل', 'استخدام',
  'باستخدام', 'متعددة',
]);

export function normalizeMatchToken(token: string): string {
  return token
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();
}

const KNOWN_COMPOUND_SKILLS = [
  'project management',
  'product management',
  'data analysis',
  'digital marketing',
  'machine learning',
  'customer success',
  'supply chain',
  'power bi',
  'google analytics',
  'ui/ux',
  'node.js',
  'next.js',
  'إدارة المشاريع',
  'تحليل البيانات',
  'التسويق الرقمي',
  'تطوير الأعمال',
  'خدمة العملاء',
  'إدارة المنتجات',
];

/**
 * Extracts high-signal keywords from a Job Description and compares them deterministically
 * against resume text (supports both Arabic & English).
 */
export function matchResumeToJob(
  resumeText: string,
  jobDescription: string
): KeywordMatchResult {
  const cleanJob = jobDescription.trim();
  const cleanResume = resumeText.trim();
  if (!cleanJob) {
    return { matchPercent: 0, totalJobKeywords: 0, matched: [], missing: [] };
  }

  const normResume = normalizeMatchToken(cleanResume);
  const normJob = normalizeMatchToken(cleanJob);

  const candidates = new Map<string, string>(); // normalized -> display

  // 1. Capture recognized compound phrases first & remember their component words
  const coveredSubTokens = new Set<string>();
  for (const phrase of KNOWN_COMPOUND_SKILLS) {
    const normPhrase = normalizeMatchToken(phrase);
    if (normJob.includes(normPhrase)) {
      candidates.set(normPhrase, phrase);
      for (const sub of normPhrase.split(/\s+/)) {
        coveredSubTokens.add(sub);
      }
    }
  }

  // 2. Extract meaningful single tokens (EN >= 2 chars, AR >= 3 chars)
  const rawTokens = cleanJob.match(/[A-Za-z0-9+#.\-/]{2,}|[\u0600-\u06FF]{3,}/g) ?? [];
  const freq = new Map<string, number>();

  for (const tok of rawTokens) {
    const cleanTok = tok.replace(/^[.,\-:/()]+|[.,\-:/()]+$/g, '');
    if (!cleanTok || /^\d+$/.test(cleanTok)) continue;
    const norm = normalizeMatchToken(cleanTok);
    if (norm.length < 2) continue;
    if (EN_STOP_WORDS.has(norm) || AR_STOP_WORDS.has(norm) || coveredSubTokens.has(norm)) continue;
    freq.set(norm, (freq.get(norm) ?? 0) + 1);
    if (!candidates.has(norm)) {
      candidates.set(norm, cleanTok);
    }
  }

  // Prioritize frequent / technical tokens, cap at top 28 keywords
  const sortedNorms = Array.from(candidates.keys())
    .sort((a, b) => (freq.get(b) ?? 3) - (freq.get(a) ?? 3))
    .slice(0, 28);

  const matched: string[] = [];
  const missing: string[] = [];

  for (const norm of sortedNorms) {
    const display = candidates.get(norm) ?? norm;
    if (normResume.includes(norm)) {
      matched.push(display);
    } else {
      missing.push(display);
    }
  }

  const total = sortedNorms.length;
  const matchPercent = total === 0 ? 0 : Math.round((matched.length / total) * 100);

  return {
    matchPercent,
    totalJobKeywords: total,
    matched,
    missing,
  };
}
