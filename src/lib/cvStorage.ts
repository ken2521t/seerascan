import type { CvDraft, CvTemplateId, UiLang } from '../types/cv';

export interface CvTemplateSpec {
  id: CvTemplateId;
  isPro: boolean;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  accentHex: string;
}

export const CV_TEMPLATES: Record<CvTemplateId, CvTemplateSpec> = {
  swiss: {
    id: 'swiss',
    isPro: false,
    nameAr: 'السويسري الكلاسيكي (ATS قياسي)',
    nameEn: 'Swiss Classic (Standard ATS)',
    descAr: 'عمود واحد نظيف معتمد في كبرى الشركات والبنوك',
    descEn: 'Single-column Harvard/McKinsey clean structure',
    accentHex: '#0F172A',
  },
  nordic: {
    id: 'nordic',
    isPro: false,
    nameAr: 'النورديك الهادئ',
    nameEn: 'Nordic Minimal',
    descAr: 'تباعد مريح للعين وتدرج رمادي أنيق',
    descEn: 'Airy slate typography with generous whitespace',
    accentHex: '#334155',
  },
  executive: {
    id: 'executive',
    isPro: true,
    nameAr: 'التنفيذي الكحلي (Pro)',
    nameEn: 'Executive Cobalt (Pro)',
    descAr: 'خط علوي رفيع باللون الكحلي ولمسات إحصائية',
    descEn: 'Refined cobalt rule with structured impact metrics',
    accentHex: '#1D4ED8',
  },
  bilingual: {
    id: 'bilingual',
    isPro: true,
    nameAr: 'التحريري المزدوج (Pro)',
    nameEn: 'Editorial Serif-Tone (Pro)',
    descAr: 'مضبوط خصيصاً للجمع بين المصطلحات العربية والإنجليزية',
    descEn: 'Engineered for seamless RTL/LTR bilingual resumes',
    accentHex: '#1E293B',
  },
  techmono: {
    id: 'techmono',
    isPro: true,
    nameAr: 'التقني الهندسي (Pro)',
    nameEn: 'Tech & Engineering (Pro)',
    descAr: 'ترويسة تقنية منظمة للمبرمجين ومديري المنتجات',
    descEn: 'Monospace metadata headers for engineers & PMs',
    accentHex: '#0369A1',
  },
};

export function createDefaultCvDraft(lang: UiLang = 'ar', id = 'cv_default'): CvDraft {
  if (lang === 'en') {
    return {
      id,
      updatedAt: new Date().toISOString(),
      lang: 'en',
      templateId: 'swiss',
      fullName: 'Omar Al-Mansoor',
      headline: 'Senior Product & Operations Manager',
      email: 'omar.mansoor@example.com',
      phone: '+966 50 123 4567',
      location: 'Riyadh, Saudi Arabia',
      linkedinOrPortfolio: 'linkedin.com/in/omar-mansoor',
      summary:
        'Results-driven Product & Operations Specialist with 6+ years scaling B2B SaaS and digital commerce workflows. Reduced manual processing time by 42% and led cross-functional teams delivering $1.4M in annual efficiency gains.',
      skills: [
        'Product Strategy',
        'Operations Management',
        'SQL & Power BI',
        'Data Analysis',
        'Agile Delivery',
        'Stakeholder Alignment',
      ],
      languages: ['Arabic (Native)', 'English (Fluent)'],
      experiences: [
        {
          id: 'exp_1',
          role: 'Lead Product Operations Manager',
          company: 'Horizon Digital Systems',
          location: 'Riyadh',
          period: '2023 – Present',
          bullets: [
            'Redesigned customer onboarding pipeline, improving activation rate by 34% across 120,000 active accounts.',
            'Automated weekly executive reporting via SQL and Power BI, saving 18 hours per week across leadership teams.',
          ],
        },
        {
          id: 'exp_2',
          role: 'Business Operations Analyst',
          company: 'Gulf Commerce Group',
          location: 'Dubai',
          period: '2020 – 2023',
          bullets: [
            'Analyzed unit economics across 4 regional hubs, lifting net contribution margin by 11% within two quarters.',
            'Coordinated 9-person cross-functional launch of self-serve merchant portal.',
          ],
        },
      ],
      education: [
        {
          id: 'edu_1',
          degree: 'B.Sc. in Industrial Engineering & Management',
          institution: 'King Fahd University',
          year: '2019',
        },
      ],
      certifications: ['PMP — Project Management Professional', 'Google Data Analytics Certificate'],
    };
  }

  return {
    id,
    updatedAt: new Date().toISOString(),
    lang: 'ar',
    templateId: 'swiss',
    fullName: 'عمر المنصور',
    headline: 'مدير عمليات وتطوير منتجات رقمية',
    email: 'omar.mansoor@example.com',
    phone: '+966 50 123 4567',
    location: 'الرياض، المملكة العربية السعودية',
    linkedinOrPortfolio: 'linkedin.com/in/omar-mansoor',
    summary:
      'أخصائي أول في إدارة المنتجات والعمليات بخبرة تتجاوز 6 سنوات في تطوير منصات التجارة الإلكترونية وتحسين كفاءة الفرق. ساهمت في رفع معدل تحول العملاء بنسبة 34% وخفض التكاليف التشغيلية بمقدار 45,000 دولار سنوياً.',
    skills: [
      'إدارة المشاريع والمنتجات',
      'تحليل البيانات (SQL / Power BI)',
      'أتمتة العمليات التشغيلية',
      'قيادة الفرق متعددة التخصصات',
      'تخطيط الميزانيات ومؤشرات الأداء KPIs',
    ],
    languages: ['العربية (اللغة الأم)', 'الإنجليزية (بطلاقة مهنية)'],
    experiences: [
      {
        id: 'exp_1',
        role: 'مدير أول لعمليات المنتجات',
        company: 'شركة أفق للأنظمة الرقمية',
        location: 'الرياض',
        period: '2023 – حتى الآن',
        bullets: [
          'إعادة هندسة مسار تسجيل العملاء مما رفع نسبة التفعيل الفعلي بنسبة 34% لأكثر من 120 ألف مستخدم.',
          'أتمتة لوحات التقارير الأسبوعية باستخدام SQL وPower BI وتوفير 18 ساعة عمل أسبوعياً.',
        ],
      },
      {
        id: 'exp_2',
        role: 'محلل عمليات أعمال',
        company: 'مجموعة الخليج للتجارة',
        location: 'دبي',
        period: '2020 – 2023',
        bullets: [
          'تحليل هوامش الربح التشغيلية عبر 4 فروع إقليمية مما رفع صافي المساهمة بنسبة 11% خلال ربعين.',
          'قيادة إطلاق بوابة الخدمة الذاتية للشركاء بالتنسيق مع فريق تقني مكوّن من 9 مهندسين.',
        ],
      },
    ],
    education: [
      {
        id: 'edu_1',
        degree: 'بكالوريوس الهندسة الصناعية والإدارة',
        institution: 'جامعة الملك فهد للبترول والمعادن',
        year: '2019',
      },
    ],
    certifications: ['شهادة إدارة المشاريع الاحترافية PMP', 'شهادة Google لتحليل البيانات'],
  };
}

const CVS_KEY = 'ss_cv_drafts_v1';
const ACTIVE_CV_KEY = 'ss_active_cv_id_v1';

export function loadCvDrafts(): CvDraft[] {
  try {
    const raw = localStorage.getItem(CVS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CvDraft[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  const initial = [createDefaultCvDraft('ar', 'cv_ar_1')];
  saveCvDrafts(initial);
  return initial;
}

export function saveCvDrafts(drafts: CvDraft[]): void {
  try {
    localStorage.setItem(CVS_KEY, JSON.stringify(drafts));
  } catch {
    // ignore
  }
}

export function loadActiveCvId(drafts: CvDraft[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_CV_KEY);
    if (saved && drafts.some((d) => d.id === saved)) return saved;
  } catch {
    // ignore
  }
  return drafts[0]?.id ?? '';
}

export function saveActiveCvId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_CV_KEY, id);
  } catch {
    // ignore
  }
}
