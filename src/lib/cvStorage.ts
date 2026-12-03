import type {
  CvDraft,
  CvSectionKey,
  CvStyleConfig,
  CvTemplateId,
  UiLang,
} from '../types/cv';

export interface CvTemplateSpec {
  id: CvTemplateId;
  isPro: boolean;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  accentHex: string;
  defaultAlign: 'start' | 'center';
}

export const DEFAULT_SECTION_ORDER: CvSectionKey[] = [
  'summary',
  'experience',
  'skills',
  'education',
  'certifications',
  'languages',
];

export const CV_ACCENT_PALETTES: Array<{ id: string; hex: string; nameAr: string; nameEn: string }> = [
  { id: 'slate', hex: '#0F172A', nameAr: 'حبر داكن', nameEn: 'Ink Slate' },
  { id: 'cobalt', hex: '#1D4ED8', nameAr: 'كحلي رسمي', nameEn: 'Cobalt Navy' },
  { id: 'emerald', hex: '#047857', nameAr: 'زمردي هادئ', nameEn: 'Emerald Pine' },
  { id: 'teal', hex: '#0F766E', nameAr: 'أزرق مخضر', nameEn: 'Deep Teal' },
  { id: 'burgundy', hex: '#881337', nameAr: 'عنابي تنفيذي', nameEn: 'Burgundy' },
  { id: 'graphite', hex: '#334155', nameAr: 'رمادي صخري', nameEn: 'Graphite' },
];

export const CV_TEMPLATES: Record<CvTemplateId, CvTemplateSpec> = {
  swiss: {
    id: 'swiss',
    isPro: false,
    nameAr: 'السويسري الكلاسيكي (ATS قياسي)',
    nameEn: 'Swiss Classic (Standard ATS)',
    descAr: 'عمود واحد نظيف بخطوط سفلية واضحة معتمد في كبرى الشركات والبنوك',
    descEn: 'Single-column Harvard/McKinsey structure with crisp section rules',
    accentHex: '#0F172A',
    defaultAlign: 'start',
  },
  nordic: {
    id: 'nordic',
    isPro: false,
    nameAr: 'النورديك الهادئ',
    nameEn: 'Nordic Minimal',
    descAr: 'علامة عمودية جانبية للعناوين وتباعد مريح للعين',
    descEn: 'Accent bar markers beside section headings with generous whitespace',
    accentHex: '#334155',
    defaultAlign: 'start',
  },
  executive: {
    id: 'executive',
    isPro: true,
    nameAr: 'التنفيذي الرسمي المتمركز (Pro)',
    nameEn: 'Executive Centered (Pro)',
    descAr: 'ترويسة متمركزة وخطوط فاصلة رسمية تناسب المناصب القيادية والطبية',
    descEn: 'Centered executive header with clean horizontal rules and crisp dividers',
    accentHex: '#1D4ED8',
    defaultAlign: 'center',
  },
  bilingual: {
    id: 'bilingual',
    isPro: true,
    nameAr: 'التحريري بشارة لونية (Pro)',
    nameEn: 'Editorial Ribbon (Pro)',
    descAr: 'شريط ترويسة لوني هادئ ووسوم مهارات أنيقة للعربية والإنجليزية',
    descEn: 'Soft tinted header banner and pill tags engineered for RTL/LTR resumes',
    accentHex: '#0F766E',
    defaultAlign: 'start',
  },
  techmono: {
    id: 'techmono',
    isPro: true,
    nameAr: 'التقني الهندسي (Pro)',
    nameEn: 'Tech & Engineering (Pro)',
    descAr: 'إطار جانبي محدد وتنسيق رقمي منظم للمبرمجين ومديري المنتجات',
    descEn: 'Accent side rail with monospace tabular dates for engineers & PMs',
    accentHex: '#0369A1',
    defaultAlign: 'start',
  },
};

export function createDefaultCvStyle(templateId: CvTemplateId = 'swiss'): CvStyleConfig {
  const tpl = CV_TEMPLATES[templateId] ?? CV_TEMPLATES.swiss;
  return {
    accentColor: tpl.accentHex,
    fontPreset: templateId === 'techmono' ? 'mono' : templateId === 'executive' ? 'editorial' : 'sans',
    density: 'standard',
    headerAlign: tpl.defaultAlign,
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    hiddenSections: [],
  };
}

export function resolveCvStyle(draft: CvDraft, effectiveTemplateId?: CvTemplateId): CvStyleConfig {
  const tplId = effectiveTemplateId ?? draft.templateId;
  const defaults = createDefaultCvStyle(tplId);
  const saved = draft.style;
  if (!saved) return defaults;

  const validOrder = Array.isArray(saved.sectionOrder)
    ? DEFAULT_SECTION_ORDER.filter((k) => saved.sectionOrder.includes(k)).length ===
      DEFAULT_SECTION_ORDER.length
      ? saved.sectionOrder
      : [
          ...saved.sectionOrder.filter((k) => DEFAULT_SECTION_ORDER.includes(k)),
          ...DEFAULT_SECTION_ORDER.filter((k) => !saved.sectionOrder.includes(k)),
        ]
    : defaults.sectionOrder;

  return {
    accentColor: /^#[0-9a-fA-F]{6}$/.test(saved.accentColor || '')
      ? saved.accentColor
      : defaults.accentColor,
    fontPreset: saved.fontPreset ?? defaults.fontPreset,
    density: saved.density ?? defaults.density,
    headerAlign: saved.headerAlign ?? defaults.headerAlign,
    sectionOrder: validOrder,
    hiddenSections: Array.isArray(saved.hiddenSections)
      ? saved.hiddenSections.filter((k) => DEFAULT_SECTION_ORDER.includes(k))
      : [],
  };
}

export function createBlankCvDraft(lang: UiLang = 'ar', id = `cv_${Date.now().toString(36)}`): CvDraft {
  return {
    id,
    updatedAt: new Date().toISOString(),
    lang,
    templateId: 'swiss',
    style: createDefaultCvStyle('swiss'),
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    linkedinOrPortfolio: '',
    summary: '',
    skills: [],
    languages: lang === 'ar' ? ['العربية (اللغة الأم)', 'الإنجليزية'] : ['English (Fluent)'],
    experiences: [
      {
        id: `exp_${Date.now().toString(36)}`,
        role: '',
        company: '',
        location: '',
        period: '',
        bullets: [''],
      },
    ],
    education: [
      {
        id: `edu_${Date.now().toString(36)}`,
        degree: '',
        institution: '',
        year: '',
      },
    ],
    certifications: [],
  };
}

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

export function normalizeCvDraft(raw: Partial<CvDraft>, idFallback = `cv_${Date.now().toString(36)}`): CvDraft {
  const tplId: CvTemplateId =
    raw.templateId && raw.templateId in CV_TEMPLATES ? raw.templateId : 'swiss';
  const base: CvDraft = {
    id: raw.id || idFallback,
    updatedAt: raw.updatedAt || new Date().toISOString(),
    lang: raw.lang === 'en' ? 'en' : 'ar',
    templateId: tplId,
    fullName: typeof raw.fullName === 'string' ? raw.fullName : '',
    headline: typeof raw.headline === 'string' ? raw.headline : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    phone: typeof raw.phone === 'string' ? raw.phone : '',
    location: typeof raw.location === 'string' ? raw.location : '',
    linkedinOrPortfolio: typeof raw.linkedinOrPortfolio === 'string' ? raw.linkedinOrPortfolio : '',
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    skills: Array.isArray(raw.skills) ? raw.skills.filter((s) => typeof s === 'string') : [],
    languages: Array.isArray(raw.languages) ? raw.languages.filter((s) => typeof s === 'string') : [],
    experiences: Array.isArray(raw.experiences) ? raw.experiences : [],
    education: Array.isArray(raw.education) ? raw.education : [],
    certifications: Array.isArray(raw.certifications)
      ? raw.certifications.filter((s) => typeof s === 'string')
      : [],
    style: raw.style,
  };
  return { ...base, style: resolveCvStyle(base) };
}

export function loadCvDrafts(): CvDraft[] {
  try {
    const raw = localStorage.getItem(CVS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CvDraft[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((d) => normalizeCvDraft(d));
      }
    }
  } catch {
    // fallback
  }
  const initial = [normalizeCvDraft(createDefaultCvDraft('ar', 'cv_ar_1'))];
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
