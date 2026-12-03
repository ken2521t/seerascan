import type { CvDraft, UiLang } from '../types/cv';

export type CareerTrackId = 'general' | 'sales' | 'operations' | 'healthcare' | 'tech';

export interface CareerTrackSuggestions {
  id: CareerTrackId;
  labelAr: string;
  labelEn: string;
  headlineAr: string;
  headlineEn: string;
  summariesAr: string[];
  summariesEn: string[];
  bulletsAr: string[];
  bulletsEn: string[];
  skillsAr: string[];
  skillsEn: string[];
}

export const CAREER_TRACKS: Record<CareerTrackId, CareerTrackSuggestions> = {
  general: {
    id: 'general',
    labelAr: 'إداري وعام',
    labelEn: 'Executive & General',
    headlineAr: 'أخصائي تطوير أعمال وإدارة مشاريع',
    headlineEn: 'Business Operations & Project Specialist',
    summariesAr: [
      'مهني طموح ومنظم بخبرة عملية في إدارة المهام، تنسيق الفرق، وخدمة أصحاب المصلحة بدقة عالية، مع التزام برفع الكفاءة التشغيلية وتحقيق أهداف العمل القابلة للقياس.',
      'خريج متمرس يجمع بين المهارات التحليلية والتواصل الفعّال، قادر على العمل تحت الضغط وإنجاز المشاريع بنسبة التزام 100% وفق معايير الجودة.',
    ],
    summariesEn: [
      'Detail-oriented and adaptable professional with practical experience in coordination, process execution, and stakeholder communication, committed to measurable quality and timely delivery.',
      'Results-focused specialist combining strong organizational discipline, analytical thinking, and problem-solving to streamline daily operations and exceed KPI targets.',
    ],
    bulletsAr: [
      'إعادة تنظيم سير العمل اليومي مما قلّص وقت إنجاز المهام بنسبة 25% ورفع دقة التقارير.',
      'التنسيق المباشر مع فريق مكوّن من 6 أعضاء لإتمام أكثر من 30 مشروعاً في الموعد المحدد.',
      'تحليل مؤشرات الأداء الأسبوعية وتقديم توصيات ساهمت في خفض التكاليف بنسبة 15%.',
    ],
    bulletsEn: [
      'Streamlined recurring operational workflows, reducing turnaround time by 25% across daily deliverables.',
      'Coordinated across a 6-member cross-functional team to complete 30+ projects on schedule.',
      'Tracked weekly KPI dashboards and resolved process bottlenecks, improving overall efficiency by 18%.',
    ],
    skillsAr: [
      'إدارة الوقت والعمل تحت الضغط',
      'التواصل الفعّال والعرض',
      'إعداد التقارير والتحليل',
      'حل المشكلات',
      'برامج Microsoft Office',
      'العمل الجماعي والقيادة',
    ],
    skillsEn: [
      'Time Management',
      'Cross-Functional Collaboration',
      'Reporting & Documentation',
      'Problem Solving',
      'Microsoft Office / Excel',
      'Process Improvement',
    ],
  },
  sales: {
    id: 'sales',
    labelAr: 'مبيعات وخدمة عملاء',
    labelEn: 'Sales & Customer Care',
    headlineAr: 'أخصائي مبيعات وخدمة عملاء',
    headlineEn: 'Sales & Customer Service Specialist',
    summariesAr: [
      'أخصائي مبيعات وخدمة عملاء يركز على تحقيق النتائج، يجمع بين مهارات الإقناع وبناء العلاقات طويلة الأمد وحل شكاوى العملاء بسرعة واحترافية لرفع معدل الاحتفاظ والمبيعات.',
      'خبرة عملية في المبيعات الميدانية والتجزئة وخدمة العملاء عبر الهاتف والمنصات الرقمية، مع قدرة عالية على تحقيق الأهداف الشهرية وإدارة النوبات الصباحية والمسائية بمرونة.',
    ],
    summariesEn: [
      'Customer-focused Sales & Service Professional skilled in consultative communication, active listening, and rapid issue resolution to boost client retention and monthly targets.',
      'Adaptable front-line specialist experienced in high-volume customer intake, merchandising, and rotating shifts with proven composure and persuasion skills.',
    ],
    bulletsAr: [
      'تقديم خدمة مباشرة لأكثر من 80 عميلاً يومياً مع تحقيق نسبة رضا عملاء تتجاوز 95%.',
      'تجاوز مستهدف المبيعات الشهري بنسبة 20% عبر الاستماع لاحتياجات العملاء واقتراح البدائل المناسبة.',
      'تنظيم المخزون والعرض المرئي مما رفع سرعة تلبية الطلبات اليومية بنسبة 30%.',
    ],
    bulletsEn: [
      'Assisted 80+ walk-in and remote clients daily, sustaining a 95%+ customer satisfaction rating.',
      'Exceeded monthly sales targets by 20% through consultative needs assessment and tailored upselling.',
      'Organized inventory and front-line service intake, cutting customer wait time by 30%.',
    ],
    skillsAr: [
      'إدارة علاقات العملاء (CRM)',
      'التفاوض والإقناع',
      'الاستماع النشط وحل الشكاوى',
      'تحقيق أهداف المبيعات',
      'مرونة العمل بنظام الورديات',
      'إدارة المبيعات بالتجزئة',
    ],
    skillsEn: [
      'Client Communication & Persuasion',
      'Active Listening & Needs Assessment',
      'CRM & Pipeline Tracking',
      'Complaint Resolution',
      'Rotating Shift Flexibility',
      'Retail & Front-Line Operations',
    ],
  },
  operations: {
    id: 'operations',
    labelAr: 'عمليات وجودة',
    labelEn: 'Operations & Quality',
    headlineAr: 'أخصائي عمليات وضبط جودة',
    headlineEn: 'Operations & Quality Assurance Specialist',
    summariesAr: [
      'أخصائي عمليات وضبط جودة متمرس في الالتزام الصارم بإجراءات التشغيل القياسية (SOPs)، معايير السلامة الصناعية، وإدارة الجداول التشغيلية المكثفة بدقة وتوثيق فوري.',
      'محترف عمليات قادر على تحسين خطوط الإنتاج والتنسيق الإداري وتقليل الأخطاء التشغيلية مع الالتزام بأعلى معايير السلامة والامتثال.',
    ],
    summariesEn: [
      'Disciplined Operations & Quality Assurance Professional experienced in Standard Operating Procedures (SOPs), industrial safety protocols, and high-accuracy documentation.',
      'Hands-on operational specialist skilled in production support, quality control audits, and rotating high-pressure shift execution.',
    ],
    bulletsAr: [
      'الالتزام التام ببروتوكولات السلامة الصناعية وإجراءات التشغيل القياسية (SOPs) مع صفر مخالفات.',
      'تنفيذ فحوصات الجودة اليومية وتوثيق السجلات بدقة مما خفّض نسبة الهدر بنسبة 18%.',
      'إدارة ورديات تشغيلية مكثفة (+40 وردية) وضمان تسليم العمل بسلاسة بين الفرق.',
    ],
    bulletsEn: [
      'Adhered strictly to Standard Operating Procedures (SOPs) and safety protocols with zero compliance incidents.',
      'Executed daily quality control checks and fast documentation, reducing rework defects by 18%.',
      'Completed 40+ intensive rotating shifts across high-volume operational units with 100% punctuality.',
    ],
    skillsAr: [
      'إجراءات التشغيل القياسية (SOPs)',
      'ضبط ومراقبة الجودة (QA/QC)',
      'السلامة المهنية وإدارة المخاطر',
      'التوثيق وإدخال البيانات السريع',
      'تحسين العمليات التشغيلية',
      'إدارة الجداول والورديات',
    ],
    skillsEn: [
      'Standard Operating Procedures (SOPs)',
      'Quality Control & Assurance',
      'Industrial Safety & Risk Management',
      'Fast Documentation & Data Entry',
      'Compliance Auditing',
      'Shift & Logistics Coordination',
    ],
  },
  healthcare: {
    id: 'healthcare',
    labelAr: 'صحة وتمريض',
    labelEn: 'Healthcare & Nursing',
    headlineAr: 'ممرض قانوني / أخصائي رعاية صحية وجودة',
    headlineEn: 'Registered Nurse & Clinical Quality Specialist',
    summariesAr: [
      'خريج تمريض متمرس في تقديم الرعاية المباشرة للمرضى، فرز الحالات، والالتزام بمعايير مكافحة العدوى وسلامة المرضى ضمن أقسام المستشفيات ذات الضغط العالي.',
      'متخصص رعاية صحية يجمع بين الدقة السريرية والتعاطف الإنساني، بخبرة تطبيقية في الورديات الصباحية والمسائية وإدارة الجودة الطبية.',
    ],
    summariesEn: [
      'Compassionate Nursing Professional experienced in patient intake, triage assessment, infection control, and clinical quality compliance in high-volume hospital departments.',
      'Clinical specialist combining sharp attention to patient safety, meticulous medical documentation, and endurance across intensive rotating hospital shifts.',
    ],
    bulletsAr: [
      'إتمام أكثر من 40 مناوبة سريرية مكثفة عبر أقسام متعددة بمستوى التزام ودقة 100%.',
      'استقبال وتقييم احتياجات مئات المرضى والزوار يومياً والتنسيق الفوري مع الطاقم الطبي.',
      'الالتزام الصارم ببروتوكولات سلامة المرضى ومكافحة العدوى وتدقيق السجلات الطبية.',
    ],
    bulletsEn: [
      'Completed 40+ intensive rotating hospital shifts across high-volume acute and outpatient departments.',
      'Managed front-line patient intake, vital triage, and care coordination for hundreds of visitors daily.',
      'Maintained strict clinical hygiene, infection control, and electronic health documentation compliance.',
    ],
    skillsAr: [
      'رعاية المرضى والفرز الأولي',
      'معايير الجودة الصحية وسلامة المرضى',
      'مكافحة العدوى والتعقيم',
      'توثيق السجلات الطبية',
      'التواصل الإنساني والتعاطف',
      'العمل تحت الضغط والمناوبات',
    ],
    skillsEn: [
      'Patient Intake & Triage',
      'Clinical Quality & Patient Safety',
      'Infection Control Protocols',
      'Medical Documentation',
      'Empathetic Patient Communication',
      'Emergency Response & Stamina',
    ],
  },
  tech: {
    id: 'tech',
    labelAr: 'تقنية وبرمجة',
    labelEn: 'Software & Tech',
    headlineAr: 'مطور برمجيات وتطبيقات / محلل بيانات',
    headlineEn: 'Software Developer & Data Analyst',
    summariesAr: [
      'مطور برمجيات يركّز على بناء واجهات سريعة وتطبيقات موثوقة وتطوير حلول تقنية عملية ترفع كفاءة المستخدم وتقلص الأخطاء البرمجية عبر اختبارات مؤتمتة.',
      'متخصص تقني يجمع بين تحليل البيانات (SQL) وبناء تطبيقات الويب والموبايل (Flutter / React) مع خبرة في العمل ضمن فرق Agile.',
    ],
    summariesEn: [
      'Pragmatic Software Engineer skilled in building clean, accessible web and mobile applications, optimizing load performance, and shipping tested features in Agile sprints.',
      'Technical specialist combining SQL data modeling and modern frontend/mobile engineering (React / TypeScript / Flutter) to deliver reliable user experiences.',
    ],
    bulletsAr: [
      'تطوير تطبيق متجاوب باستخدام TypeScript وReact مما رفع سرعة التحميل بنسبة 40%.',
      'بناء لوحات تحليل بيانات عبر SQL وخفض وقت إعداد التقارير الأسبوعية بنسبة 60%.',
      'تطبيق اختبارات وحدات شاملة خفّضت الأخطاء في بيئة الإنتاج بنسبة 35%.',
    ],
    bulletsEn: [
      'Engineered responsive web/mobile features using TypeScript and Flutter, improving render speed by 40%.',
      'Built automated SQL analytics queries cutting weekly manual reporting effort by 60%.',
      'Wrote unit and integration tests covering core flows, reducing production regressions by 35%.',
    ],
    skillsAr: [
      'TypeScript / JavaScript',
      'React / Next.js',
      'Flutter & Dart',
      'SQL & تحليل البيانات',
      'Git & GitHub',
      'حل المشكلات البرمجية',
    ],
    skillsEn: [
      'TypeScript & JavaScript',
      'React & Modern CSS',
      'Flutter Mobile Development',
      'SQL & Data Analysis',
      'Git & CI/CD Workflows',
      'Automated Testing (Vitest)',
    ],
  },
};

export function detectCareerTrack(draft: CvDraft): CareerTrackId {
  const haystack = [
    draft.headline,
    draft.summary,
    ...draft.skills,
    ...draft.experiences.map((e) => e.role),
    ...draft.education.map((ed) => ed.degree),
  ]
    .join(' ')
    .toLowerCase();

  if (/(nurs|hospital|clinic|patient|medic|health|تمريض|مستشف|صحي|مريض|طبي)/.test(haystack)) {
    return 'healthcare';
  }
  if (/(software|developer|engineer|flutter|react|sql|python|data|برمج|تطوير تطبيق|بيانات|مطور)/.test(haystack)) {
    return 'tech';
  }
  if (/(sales|customer|retail|client|service|crm|مبيعات|عملاء|تسويق|خدمة)/.test(haystack)) {
    return 'sales';
  }
  if (/(quality|operation|safety|sop|manufact|shift|logistics|جودة|عمليات|سلامة|تصنيع|ورديات)/.test(haystack)) {
    return 'operations';
  }
  return 'general';
}

export function getSuggestedSkillsForDraft(draft: CvDraft, trackId: CareerTrackId, uiLang: UiLang): string[] {
  const track = CAREER_TRACKS[trackId] ?? CAREER_TRACKS.general;
  const targetLang = draft.lang || uiLang;
  const pool = targetLang === 'ar' ? track.skillsAr : track.skillsEn;
  const existing = new Set(draft.skills.map((s) => s.trim().toLowerCase()));
  return pool.filter((sk) => !existing.has(sk.toLowerCase()));
}

export function bulletHasMetricsOrImpact(bullet: string): boolean {
  const clean = bullet.trim();
  if (clean.length < 18) return false;
  return /\d/.test(clean);
}

export function getBulletStrengthHint(bullet: string, lang: UiLang): string | null {
  const clean = bullet.trim();
  if (!clean) return null;
  if (clean.length < 20) {
    return lang === 'ar'
      ? 'الجملة قصيرة جداً — وضّح النتيجة أو المهمة بشكل أوضح.'
      : 'Very short bullet — add context on action and outcome.';
  }
  if (!/\d/.test(clean)) {
    return lang === 'ar'
      ? 'اقتراح: أضف رقماً أو نسبة مئوية (مثال: 20% أو +40 عميل) لرفع تأثير الإنجاز في تقييم الـ ATS.'
      : 'Tip: Add a number, % or scale metric (e.g., 20%, 40+ clients) to boost recruiter impact.';
  }
  return null;
}
