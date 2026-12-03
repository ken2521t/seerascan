import { analyzeExtractedResume, SECTION_GROUPS } from './pdfXray';
import { DEFAULT_SECTION_ORDER, resolveCvStyle } from './cvStorage';
import type {
  CvDraft,
  DraftAuditCheck,
  DraftVerificationReport,
} from '../types/cv';

const EMAIL_VALID_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Serializes a CvDraft into clean linear ATS text following the user's chosen section order
 * and visibility settings, so deterministic X-Ray checks audit the exact output structure.
 */
export function serializeDraftToAtsText(draft: CvDraft): string {
  const style = resolveCvStyle(draft);
  const hidden = new Set(style.hiddenSections);
  const isAr = draft.lang === 'ar';

  const parts: string[] = [];
  if (draft.fullName.trim()) parts.push(draft.fullName.trim());
  if (draft.headline.trim()) parts.push(draft.headline.trim());

  const contactBits = [
    draft.email.trim(),
    draft.phone.trim(),
    draft.location.trim(),
    draft.linkedinOrPortfolio.trim(),
  ].filter(Boolean);
  if (contactBits.length > 0) parts.push(contactBits.join(' | '));

  const order = style.sectionOrder?.length ? style.sectionOrder : DEFAULT_SECTION_ORDER;

  for (const key of order) {
    if (hidden.has(key)) continue;

    if (key === 'summary' && draft.summary.trim()) {
      parts.push('', isAr ? 'الملخص المهني' : 'PROFESSIONAL SUMMARY', draft.summary.trim());
    } else if (key === 'experience' && draft.experiences.some((e) => e.role.trim() || e.bullets.some((b) => b.trim()))) {
      parts.push('', isAr ? 'الخبرات العملية' : 'PROFESSIONAL EXPERIENCE');
      for (const exp of draft.experiences) {
        const header = [exp.role.trim(), exp.company.trim()].filter(Boolean).join(' — ');
        const meta = [exp.period.trim(), exp.location.trim()].filter(Boolean).join(' • ');
        if (header || meta) parts.push(`${header}${meta ? ` | ${meta}` : ''}`.trim());
        for (const b of exp.bullets) {
          if (b.trim()) parts.push(`• ${b.trim()}`);
        }
      }
    } else if (key === 'skills' && draft.skills.some((s) => s.trim())) {
      parts.push(
        '',
        isAr ? 'المهارات والكفاءات' : 'CORE SKILLS & COMPETENCIES',
        draft.skills.filter((s) => s.trim()).join(', ')
      );
    } else if (key === 'education' && draft.education.some((ed) => ed.degree.trim() || ed.institution.trim())) {
      parts.push('', isAr ? 'التعليم والمؤهلات' : 'EDUCATION');
      for (const ed of draft.education) {
        const line = [ed.degree.trim(), ed.institution.trim()].filter(Boolean).join(' — ');
        if (line) parts.push(`${line}${ed.year.trim() ? ` | ${ed.year.trim()}` : ''}`);
      }
    } else if (key === 'certifications' && draft.certifications.some((c) => c.trim())) {
      parts.push('', isAr ? 'الشهادات الاحترافية' : 'CERTIFICATIONS');
      for (const c of draft.certifications) {
        if (c.trim()) parts.push(`• ${c.trim()}`);
      }
    } else if (key === 'languages' && draft.languages.some((l) => l.trim())) {
      parts.push(
        '',
        isAr ? 'اللغات' : 'LANGUAGES',
        draft.languages.filter((l) => l.trim()).join(', ')
      );
    }
  }

  return parts.join('\n').trim();
}

/**
 * Runs complete pre-export verification & grading on a resume draft:
 * evaluates identity, contact formatting, summary strength, quantified bullets,
 * skill count, section coverage, and underlying ATS parse score.
 */
export function evaluateCvDraftForExport(draft: CvDraft): DraftVerificationReport {
  const rawAtsText = serializeDraftToAtsText(draft);
  const style = resolveCvStyle(draft);
  const wordCount = rawAtsText ? rawAtsText.split(/\s+/).filter(Boolean).length : 0;

  const atsReport = analyzeExtractedResume({
    fileName: `${draft.fullName || 'resume'}.pdf`,
    fileSizeKb: Math.max(10, Math.round(rawAtsText.length / 80)),
    pageCount: wordCount > 680 ? 2 : 1,
    rawText: rawAtsText,
    columnInterleaveRatio: 0,
  });

  const checks: DraftAuditCheck[] = [];

  // 1. Identity & Title
  const cleanName = draft.fullName.trim();
  const isPlaceholderName = !cleanName || cleanName === 'الاسم الكامل' || cleanName === 'Full Name';
  const hasHeadline = draft.headline.trim().length >= 3;
  checks.push({
    id: 'identity',
    status: !isPlaceholderName && hasHeadline ? 'pass' : !isPlaceholderName ? 'warn' : 'fail',
    titleAr: 'الاسم الكامل والمسمى الوظيفي',
    titleEn: 'Full Name & Target Title',
    detailAr: !isPlaceholderName && hasHeadline
      ? 'الاسم والمسمى الوظيفي مكتملان وواضحان أعلى السيرة.'
      : isPlaceholderName
        ? 'يرجى إدخال اسمك الكامل في تبويب البيانات قبل التصدير.'
        : 'أضف المسمى الوظيفي المستهدف أسفل اسمك لتحسين الترتيب في نتائج البحث.',
    detailEn: !isPlaceholderName && hasHeadline
      ? 'Name and target job headline are clearly formatted at the top.'
      : isPlaceholderName
        ? 'Enter your full name in the Profile tab before exporting.'
        : 'Add a clear target job title beneath your name.',
    fixTab: 'info',
  });

  // 2. Contact Channels
  const validEmail = EMAIL_VALID_RE.test(draft.email.trim());
  const validPhone = draft.phone.replace(/\D/g, '').length >= 7;
  checks.push({
    id: 'contact',
    status: validEmail && validPhone ? 'pass' : validEmail || validPhone ? 'warn' : 'fail',
    titleAr: 'بيانات التواصل (البريد والهاتف)',
    titleEn: 'Contact Reachability (Email & Phone)',
    detailAr: validEmail && validPhone
      ? 'البريد الإلكتروني ورقم الهاتف بصيغة صحيحة ومقروءة آلياً.'
      : 'تأكد من كتابة بريد إلكتروني صحيح ورقم هاتف واضح ليتمكن مسؤول التوظيف والـ ATS من التواصل معك.',
    detailEn: validEmail && validPhone
      ? 'Email and phone number match standard ATS parsing patterns.'
      : 'Provide both a valid email address and phone number so recruiters can contact you.',
    fixTab: 'info',
  });

  // 3. Summary Strength
  const sumLen = draft.summary.trim().length;
  checks.push({
    id: 'summary',
    status:
      style.hiddenSections.includes('summary')
        ? 'warn'
        : sumLen >= 80 && sumLen <= 550
          ? 'pass'
          : sumLen >= 30
            ? 'warn'
            : 'fail',
    titleAr: 'قوة ووضوح الملخص المهني',
    titleEn: 'Professional Summary Clarity',
    detailAr: sumLen >= 80 && sumLen <= 550
      ? `الملخص بطول متوازن (${sumLen} حرفاً) ويعطي انطباعاً سريعاً عن خبرتك.`
      : sumLen < 30
        ? 'الملخص المهني مفقود أو قصير جداً — استخدم اقتراحات الملخص الجاهزة في تبويب البيانات.'
        : sumLen > 550
          ? 'الملخص طويل نسبياً — اختصره إلى 3–4 أسطر مركزة.'
          : 'يمكن تقوية الملخص بإضافة سنوات الخبرة أو أبرز نتيجة رقمية.',
    detailEn: sumLen >= 80 && sumLen <= 550
      ? `Balanced summary length (${sumLen} chars) for quick recruiter scanning.`
      : sumLen < 30
        ? 'Summary is missing or too short — pick a starter suggestion in the Profile tab.'
        : sumLen > 550
          ? 'Summary is long — condense it to 3–4 sharp sentences.'
          : 'Strengthen the summary with years of experience or a key metric.',
    fixTab: 'info',
  });

  // 4. Experience & Quantified Bullets
  const filledExps = draft.experiences.filter((e) => e.role.trim() && e.bullets.some((b) => b.trim().length > 8));
  const allBullets = draft.experiences.flatMap((e) => e.bullets.map((b) => b.trim()).filter(Boolean));
  const quantifiedCount = allBullets.filter((b) => /\d/.test(b)).length;
  checks.push({
    id: 'experience_impact',
    status:
      filledExps.length >= 1 && quantifiedCount >= 2
        ? 'pass'
        : filledExps.length >= 1
          ? 'warn'
          : 'fail',
    titleAr: 'الخبرات والإنجازات المقاسة بالأرقام',
    titleEn: 'Experience & Quantified Metrics',
    detailAr:
      filledExps.length === 0
        ? 'لا توجد خبرات أو تدريبات مكتملة — أضف خبرة أو عملاً تطوعياً أو تدريب التخرج.'
        : quantifiedCount >= 2
          ? `ممتاز! رُصد ${quantifiedCount} نقاط إنجاز مدعومة بأرقام ضمن ${filledExps.length} خبرات.`
          : 'يُنصح بإضافة أرقام ونسب مئوية داخل نقاط الخبرة (مثل: 25%، 40+ عميل) لرفع التقييم.',
    detailEn:
      filledExps.length === 0
        ? 'No completed experience entries found — add roles, internships, or volunteer work.'
        : quantifiedCount >= 2
          ? `Great! Found ${quantifiedCount} metric-backed bullets across ${filledExps.length} roles.`
          : 'Add numbers or percentages to at least 2 achievement bullets for stronger ATS ranking.',
    fixTab: 'exp',
  });

  // 5. Skills & Education Completeness
  const skillCount = draft.skills.filter((s) => s.trim()).length;
  const hasEdu = draft.education.some((ed) => ed.degree.trim().length >= 3);
  checks.push({
    id: 'skills_edu',
    status: skillCount >= 5 && hasEdu ? 'pass' : skillCount >= 3 || hasEdu ? 'warn' : 'fail',
    titleAr: 'المهارات والمؤهل العلمي',
    titleEn: 'Skills & Education Coverage',
    detailAr:
      skillCount >= 5 && hasEdu
        ? `تغطية ممتازة: ${skillCount} مهارات رئيسية ومؤهل علمي واضح.`
        : `لديك ${skillCount} مهارات${hasEdu ? '' : ' ومؤهل علمي غير مكتمل'} — يُفضّل إضافة 5 مهارات على الأقل والمؤهل العلمي.`,
    detailEn:
      skillCount >= 5 && hasEdu
        ? `Solid coverage: ${skillCount} core skills and verified education entry.`
        : `${skillCount} skills listed${hasEdu ? '' : ' and education is incomplete'} — aim for 5+ skills and degree info.`,
    fixTab: 'edu',
  });

  // 6. Standard ATS Structure & Word Count
  const foundHeadings = SECTION_GROUPS.filter((g) => g.re.test(rawAtsText)).length;
  checks.push({
    id: 'ats_structure',
    status: foundHeadings >= 3 && wordCount >= 110 && wordCount <= 900 ? 'pass' : wordCount >= 60 ? 'warn' : 'fail',
    titleAr: 'توافق الهيكلة وطول السيرة مع أنظمة ATS',
    titleEn: 'ATS Linear Structure & Word Density',
    detailAr:
      foundHeadings >= 3 && wordCount >= 110 && wordCount <= 900
        ? `بنية خطية 100% بعدد كلمات مثالي (${wordCount} كلمة) و${foundHeadings}/4 عناوين قياسية.`
        : `عدد الكلمات الحالي ${wordCount} كلمة (${foundHeadings}/4 عناوين قياسية) — النطاق المثالي بين 140 و750 كلمة.`,
    detailEn:
      foundHeadings >= 3 && wordCount >= 110 && wordCount <= 900
        ? `100% linear ATS flow with ${wordCount} words and ${foundHeadings}/4 standard headings.`
        : `Current word count is ${wordCount} (${foundHeadings}/4 standard headings) — ideal range is 140–750 words.`,
    fixTab: 'design',
  });

  const weights = checks.reduce((acc, c) => acc + (c.status === 'pass' ? 16 : c.status === 'warn' ? 9 : 2), 0);
  const score = Math.min(100, Math.round((weights / (checks.length * 16)) * 60 + atsReport.score * 0.4));
  const blockerCount = checks.filter((c) => c.status === 'fail').length;
  const warningCount = checks.filter((c) => c.status === 'warn').length;
  const grade: DraftVerificationReport['grade'] =
    score >= 90 && blockerCount === 0
      ? 'A+'
      : score >= 78 && blockerCount === 0
        ? 'A'
        : score >= 58
          ? 'B'
          : 'NEEDS_WORK';

  return {
    score,
    atsScore: atsReport.score,
    grade,
    readyToExport: blockerCount === 0 && score >= 65,
    wordCount,
    blockerCount,
    warningCount,
    checks,
    rawAtsText,
  };
}
