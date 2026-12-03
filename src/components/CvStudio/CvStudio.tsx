import { useMemo, useRef, useState } from 'react';
import {
  FilePlus2,
  Lightbulb,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { FREE_LIMITS } from '../../lib/cryptoLicense';
import {
  compileMarkdownResume,
  compilePlainTextResume,
  compileWebResumeHtml,
  compileWordDocHtml,
  getExportSlug,
  triggerDownload,
} from '../../lib/cvHtmlExport';
import {
  createBlankCvDraft,
  createDefaultCvDraft,
  normalizeCvDraft,
} from '../../lib/cvStorage';
import {
  CAREER_TRACKS,
  type CareerTrackId,
  detectCareerTrack,
  getBulletStrengthHint,
  getSuggestedSkillsForDraft,
} from '../../lib/cvSuggestions';
import { evaluateCvDraftForExport } from '../../lib/cvVerification';
import { tBi } from '../../lib/i18n';
import type { CvDraft, ExportFormatId, UiLang } from '../../types/cv';
import { CvCustomizationPanel } from './CvCustomizationPanel';
import { CvPreviewSheet } from './CvPreviewSheet';
import { PreExportAuditModal } from './PreExportAuditModal';

type StudioTab = 'info' | 'exp' | 'edu' | 'design';

interface CvStudioProps {
  lang: UiLang;
  drafts: CvDraft[];
  activeDraft: CvDraft;
  isPro: boolean;
  onSelectDraft: (id: string) => void;
  onUpdateDraft: (next: CvDraft) => void;
  onCreateDraft: (draft: CvDraft) => void;
  onDeleteDraft: (id: string) => void;
  onOpenUpgrade: () => void;
}

export function CvStudio({
  lang,
  drafts,
  activeDraft,
  isPro,
  onSelectDraft,
  onUpdateDraft,
  onCreateDraft,
  onDeleteDraft,
  onOpenUpgrade,
}: CvStudioProps) {
  const [tab, setTab] = useState<StudioTab>('info');
  const [skillInput, setSkillInput] = useState('');
  const [langInput, setLangInput] = useState('');
  const [manualTrack, setManualTrack] = useState<CareerTrackId | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [pendingFormat, setPendingFormat] = useState<ExportFormatId | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeTrackId: CareerTrackId = manualTrack ?? detectCareerTrack(activeDraft);
  const activeTrack = CAREER_TRACKS[activeTrackId];
  const suggestionLang: UiLang = activeDraft.lang || lang;

  const verificationReport = useMemo(
    () => evaluateCvDraftForExport(activeDraft),
    [activeDraft]
  );

  const recommendedSkills = useMemo(
    () => getSuggestedSkillsForDraft(activeDraft, activeTrackId, lang),
    [activeDraft, activeTrackId, lang]
  );

  const tabs: Array<{ id: StudioTab; ar: string; en: string }> = [
    { id: 'info', ar: '١. البيانات والاقتراحات', en: '1. Profile & Ideas' },
    { id: 'exp', ar: '٢. الخبرات', en: '2. Experience' },
    { id: 'edu', ar: '٣. المهارات والتعليم', en: '3. Skills & Edu' },
    { id: 'design', ar: '٤. القالب والألوان والتصدير', en: '4. Design & Export' },
  ];

  function patch(partial: Partial<CvDraft>) {
    onUpdateDraft({
      ...activeDraft,
      ...partial,
      updatedAt: new Date().toISOString(),
    });
  }

  function handleTabKeyDown(e: React.KeyboardEvent, idx: number) {
    const dir = lang === 'ar' ? -1 : 1;
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + dir + tabs.length) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (idx - dir + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    setTab(tabs[next].id);
    tabRefs.current[next]?.focus();
  }

  function addSkill(val = skillInput) {
    const clean = val.trim();
    if (!clean) return;
    if (!activeDraft.skills.includes(clean)) {
      patch({ skills: [...activeDraft.skills, clean] });
    }
    if (val === skillInput) setSkillInput('');
  }

  function addLanguage(val = langInput) {
    const clean = val.trim();
    if (!clean) return;
    if (!activeDraft.languages.includes(clean)) {
      patch({ languages: [...activeDraft.languages, clean] });
    }
    if (val === langInput) setLangInput('');
  }

  function appendSuggestedBullet(roleIdx: number, bullet: string) {
    if (activeDraft.experiences.length === 0) {
      patch({
        experiences: [
          {
            id: `exp_${Date.now().toString(36)}`,
            role: suggestionLang === 'ar' ? activeTrack.headlineAr : activeTrack.headlineEn,
            company: '',
            location: '',
            period: '',
            bullets: [bullet],
          },
        ],
      });
      return;
    }
    const next = [...activeDraft.experiences];
    const target = next[roleIdx] ?? next[0];
    const cleanBullets = target.bullets.filter((b) => b.trim());
    if (!cleanBullets.includes(bullet)) {
      next[roleIdx] = { ...target, bullets: [...cleanBullets, bullet] };
      patch({ experiences: next });
    }
  }

  function handleNewFromScratch(blank: boolean) {
    if (!isPro && drafts.length >= FREE_LIMITS.maxSavedCvs) {
      onOpenUpgrade();
      return;
    }
    const id = `cv_${Date.now().toString(36)}`;
    const next = blank
      ? createBlankCvDraft(activeDraft.lang, id)
      : createDefaultCvDraft(activeDraft.lang, id);
    onCreateDraft(normalizeCvDraft(next, id));
    setTab('info');
  }

  function handleImportJson(file: File) {
    void file
      .text()
      .then((txt) => {
        const parsed = JSON.parse(txt) as Partial<CvDraft>;
        const imported = normalizeCvDraft(parsed, activeDraft.id);
        onUpdateDraft({ ...imported, id: activeDraft.id });
      })
      .catch(() => {});
  }

  function handleRequestExport(format: ExportFormatId) {
    if (format === 'html' && !isPro) {
      onOpenUpgrade();
      return;
    }
    setPendingFormat(format);
    setAuditOpen(true);
  }

  function executeVerifiedExport(format: ExportFormatId) {
    setAuditOpen(false);
    const slug = getExportSlug(activeDraft);

    if (format === 'pdf') {
      window.setTimeout(() => window.print(), 80);
      return;
    }
    if (format === 'html') {
      const html = compileWebResumeHtml(activeDraft, isPro);
      triggerDownload(
        new Blob([html], { type: 'text/html;charset=utf-8' }),
        `${slug}-web-cv.html`
      );
      return;
    }
    if (format === 'doc') {
      const docHtml = compileWordDocHtml(activeDraft, isPro);
      triggerDownload(
        new Blob(['\uFEFF', docHtml], { type: 'application/msword;charset=utf-8' }),
        `${slug}-cv.doc`
      );
      return;
    }
    if (format === 'txt') {
      const txt = compilePlainTextResume(activeDraft);
      triggerDownload(
        new Blob([txt], { type: 'text/plain;charset=utf-8' }),
        `${slug}-ats.txt`
      );
      return;
    }
    if (format === 'md') {
      const md = compileMarkdownResume(activeDraft);
      triggerDownload(
        new Blob([md], { type: 'text/markdown;charset=utf-8' }),
        `${slug}-resume.md`
      );
      return;
    }
    triggerDownload(
      new Blob([JSON.stringify(activeDraft, null, 2)], { type: 'application/json' }),
      `${slug}-backup.json`
    );
  }

  return (
    <div style={{ paddingTop: '1.25rem' }}>
      {/* Version, Start-From-Scratch & Live Verification Bar */}
      <div
        className="card no-print"
        style={{
          marginBottom: '1.25rem',
          padding: '0.85rem 1.2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '0.42rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.81rem', fontWeight: 600, color: 'var(--muted)' }}>
            {tBi(lang, 'النسخ المحفوظة:', 'Saved Resumes:')}
          </span>
          {drafts.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`btn btn-sm ${d.id === activeDraft.id ? 'btn-primary' : 'btn-subtle'}`}
              onClick={() => onSelectDraft(d.id)}
            >
              <span>{d.fullName.trim() || tBi(lang, 'مسودة جديدة', 'Untitled Draft')}</span>
            </button>
          ))}

          <button
            type="button"
            className="btn btn-sm btn-subtle"
            onClick={() => {
              patch({ ...createBlankCvDraft(activeDraft.lang, activeDraft.id), id: activeDraft.id });
              setTab('info');
            }}
            title={tBi(lang, 'تفريغ الحقول والبدء من الصفر', 'Clear fields to start from scratch')}
          >
            <FilePlus2 size={14} aria-hidden="true" />
            <span>{tBi(lang, 'بدء من الصفر', 'Start Blank')}</span>
          </button>

          <button
            type="button"
            className="btn btn-sm btn-subtle"
            onClick={() => handleNewFromScratch(true)}
          >
            <Plus size={14} aria-hidden="true" />
            <span>{tBi(lang, isPro ? 'نسخة إضافية' : 'نسخة إضافية (Pro)', isPro ? 'Add Version' : 'New Version (Pro)')}</span>
          </button>

          {drafts.length > 1 && (
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => onDeleteDraft(activeDraft.id)}
              aria-label={tBi(lang, 'حذف النسخة', 'Delete version')}
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <label className="btn btn-sm btn-subtle" style={{ cursor: 'pointer' }}>
            <Upload size={13} aria-hidden="true" />
            <span>{tBi(lang, 'استيراد JSON', 'Import JSON')}</span>
            <input
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) handleImportJson(f);
              }}
            />
          </label>

          <button
            type="button"
            className="btn btn-sm btn-subtle"
            onClick={() =>
              onUpdateDraft(normalizeCvDraft(createDefaultCvDraft(activeDraft.lang, activeDraft.id), activeDraft.id))
            }
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>{tBi(lang, 'نموذج جاهز', 'Sample CV')}</span>
          </button>

          <button
            type="button"
            className={`btn btn-sm ${verificationReport.readyToExport ? 'pill-pass' : 'pill-warn'}`}
            style={{ border: '1px solid var(--border)' }}
            onClick={() => {
              setPendingFormat(null);
              setAuditOpen(true);
            }}
          >
            <ShieldCheck size={14} aria-hidden="true" />
            <span>
              {tBi(
                lang,
                `التقييم: ${verificationReport.score}/100 (${verificationReport.grade})`,
                `Score: ${verificationReport.score}/100 (${verificationReport.grade})`
              )}
            </span>
          </button>

          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => handleRequestExport('pdf')}
          >
            <Printer size={14} aria-hidden="true" />
            <span>{tBi(lang, 'تحقق وتصدير PDF', 'Verify & Export PDF')}</span>
          </button>
        </div>
      </div>

      <div className="cv-split">
        {/* Left Editor Panel */}
        <div className="card no-print">
          <div className="tablist" role="tablist" aria-label={tBi(lang, 'أقسام السيرة', 'CV Sections')}>
            {tabs.map((t, idx) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`cvtab-${t.id}`}
                className="tab-btn"
                aria-selected={tab === t.id}
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {tBi(lang, t.ar, t.en)}
              </button>
            ))}
          </div>

          {/* Tab 1: Profile & Smart Summary Suggestions */}
          <div role="tabpanel" aria-labelledby="cvtab-info" hidden={tab !== 'info'}>
            <div className="form-grid">
              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="cv-lang">{tBi(lang, 'لغة السيرة الذاتية', 'CV Language')}</label>
                  <select
                    id="cv-lang"
                    value={activeDraft.lang}
                    onChange={(e) => patch({ lang: e.target.value as UiLang })}
                  >
                    <option value="ar">{tBi(lang, 'العربية (RTL)', 'Arabic (RTL)')}</option>
                    <option value="en">{tBi(lang, 'الإنجليزية (LTR)', 'English (LTR)')}</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="cv-loc">{tBi(lang, 'المدينة / البلد', 'Location')}</label>
                  <input
                    id="cv-loc"
                    placeholder={tBi(lang, 'مثال: عمّان، الأردن / الرياض', 'e.g. Amman, Jordan')}
                    value={activeDraft.location}
                    onChange={(e) => patch({ location: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="cv-name">{tBi(lang, 'الاسم الكامل', 'Full Name')}</label>
                  <input
                    id="cv-name"
                    required
                    placeholder={tBi(lang, 'الاسم الثلاثي أو الكامل', 'Your full name')}
                    value={activeDraft.fullName}
                    onChange={(e) => patch({ fullName: e.target.value })}
                  />
                  <span className="error-msg">
                    {tBi(lang, 'الاسم مطلوب للتصدير.', 'Name is required for export.')}
                  </span>
                </div>
                <div className="field">
                  <label htmlFor="cv-head">{tBi(lang, 'المسمى الوظيفي المستهدف', 'Target Job Title')}</label>
                  <input
                    id="cv-head"
                    placeholder={tBi(lang, 'مثال: أخصائي مبيعات وخدمة عملاء', 'e.g. Sales & Operations Specialist')}
                    value={activeDraft.headline}
                    onChange={(e) => patch({ headline: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="cv-email">{tBi(lang, 'البريد الإلكتروني', 'Email')}</label>
                  <input
                    id="cv-email"
                    type="email"
                    dir="ltr"
                    placeholder="name@example.com"
                    value={activeDraft.email}
                    onChange={(e) => patch({ email: e.target.value })}
                  />
                  <span className="error-msg">
                    {tBi(lang, 'يرجى إدخال بريد إلكتروني صحيح.', 'Please enter a valid email address.')}
                  </span>
                </div>
                <div className="field">
                  <label htmlFor="cv-phone">{tBi(lang, 'رقم الهاتف', 'Phone')}</label>
                  <input
                    id="cv-phone"
                    type="tel"
                    dir="ltr"
                    placeholder="+962 79 000 0000"
                    value={activeDraft.phone}
                    onChange={(e) => patch({ phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="cv-link">{tBi(lang, 'رابط LinkedIn أو معرض الأعمال (اختياري)', 'LinkedIn / Portfolio URL (Optional)')}</label>
                <input
                  id="cv-link"
                  dir="ltr"
                  placeholder="linkedin.com/in/your-name"
                  value={activeDraft.linkedinOrPortfolio}
                  onChange={(e) => patch({ linkedinOrPortfolio: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="cv-sum">{tBi(lang, 'الملخص المهني', 'Professional Summary')}</label>
                <textarea
                  id="cv-sum"
                  rows={3}
                  placeholder={tBi(lang, 'اكتب 2–4 أسطر تبرز خبرتك وأبرز نتيجة رقمية، أو اختر اقتراحاً جاهزاً بالأسفل...', 'Write 2–4 concise lines about your strengths and results, or apply a suggestion below...')}
                  value={activeDraft.summary}
                  onChange={(e) => patch({ summary: e.target.value })}
                />
              </div>

              {/* Smart Career-Track Writing Suggestions Accordion */}
              <details className="sg-accordion" open={!activeDraft.summary.trim()}>
                <summary>
                  <Lightbulb size={15} color="var(--accent)" aria-hidden="true" />
                  <span>
                    {tBi(
                      lang,
                      `مساعد الصياغة الذكي: اقتراحات جاهزة (${activeTrack.labelAr})`,
                      `Smart Writing Coach: Suggestions (${activeTrack.labelEn})`
                    )}
                  </span>
                </summary>
                <div className="sg-accordion-body">
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {Object.values(CAREER_TRACKS).map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        className={`btn btn-sm ${activeTrackId === tr.id ? 'btn-primary' : 'btn-subtle'}`}
                        onClick={() => setManualTrack(tr.id)}
                      >
                        {tBi(lang, tr.labelAr, tr.labelEn)}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', background: 'var(--surface)', padding: '0.55rem 0.75rem', borderRadius: 8, border: '1px solid var(--border)' }}>
                    <span style={{ fontSize: '0.8rem' }}>
                      <strong>{tBi(lang, 'المسمى المقترح:', 'Suggested Headline:')}</strong>{' '}
                      {suggestionLang === 'ar' ? activeTrack.headlineAr : activeTrack.headlineEn}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-subtle"
                      onClick={() =>
                        patch({
                          headline: suggestionLang === 'ar' ? activeTrack.headlineAr : activeTrack.headlineEn,
                        })
                      }
                    >
                      <Sparkles size={13} aria-hidden="true" />
                      <span>{tBi(lang, 'اعتماد المسمى', 'Apply Title')}</span>
                    </button>
                  </div>

                  {(suggestionLang === 'ar' ? activeTrack.summariesAr : activeTrack.summariesEn).map((sm, si) => (
                    <div
                      key={si}
                      style={{
                        background: 'var(--surface)',
                        padding: '0.65rem 0.75rem',
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        display: 'grid',
                        gap: '0.45rem',
                      }}
                    >
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>{sm}</p>
                      <button
                        type="button"
                        className="btn btn-sm btn-subtle"
                        style={{ width: 'fit-content' }}
                        onClick={() => patch({ summary: sm })}
                      >
                        {tBi(lang, 'إدراج هذا الملخص', 'Use This Summary')}
                      </button>
                    </div>
                  ))}
                </div>
              </details>
            </div>
          </div>

          {/* Tab 2: Experience + Achievement Bullet Suggestions */}
          <div role="tabpanel" aria-labelledby="cvtab-exp" hidden={tab !== 'exp'}>
            <div className="form-grid">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <strong>{tBi(lang, 'الخبرات العملية والتدريب', 'Work Experience & Internships')}</strong>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() =>
                    patch({
                      experiences: [
                        ...activeDraft.experiences,
                        {
                          id: `exp_${Date.now().toString(36)}`,
                          role: '',
                          company: '',
                          location: '',
                          period: '',
                          bullets: [''],
                        },
                      ],
                    })
                  }
                >
                  <Plus size={14} aria-hidden="true" />
                  {tBi(lang, 'إضافة خبرة', 'Add Role')}
                </button>
              </div>

              {activeDraft.experiences.map((exp, idx) => {
                const firstWeakBullet = exp.bullets
                  .map((b) => getBulletStrengthHint(b, lang))
                  .find(Boolean);
                return (
                  <div key={exp.id} className="card-subtle form-grid">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.86rem' }}>
                        {exp.role || tBi(lang, `خبرة #${idx + 1}`, `Role #${idx + 1}`)}
                      </strong>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() =>
                          patch({
                            experiences: activeDraft.experiences.filter((x) => x.id !== exp.id),
                          })
                        }
                        aria-label={tBi(lang, 'حذف الخبرة', 'Delete role')}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="form-grid-2">
                      <div className="field">
                        <label>{tBi(lang, 'المسمى الوظيفي', 'Role')}</label>
                        <input
                          value={exp.role}
                          placeholder={tBi(lang, 'مثال: مساعد مبيعات أو متدرب جودة', 'e.g. Sales Associate')}
                          onChange={(e) => {
                            const next = [...activeDraft.experiences];
                            next[idx] = { ...exp, role: e.target.value };
                            patch({ experiences: next });
                          }}
                        />
                      </div>
                      <div className="field">
                        <label>{tBi(lang, 'الشركة / المؤسسة', 'Company / Organization')}</label>
                        <input
                          value={exp.company}
                          onChange={(e) => {
                            const next = [...activeDraft.experiences];
                            next[idx] = { ...exp, company: e.target.value };
                            patch({ experiences: next });
                          }}
                        />
                      </div>
                      <div className="field">
                        <label>{tBi(lang, 'الفترة الزمنية', 'Period')}</label>
                        <input
                          value={exp.period}
                          placeholder="2024 – 2025"
                          onChange={(e) => {
                            const next = [...activeDraft.experiences];
                            next[idx] = { ...exp, period: e.target.value };
                            patch({ experiences: next });
                          }}
                        />
                      </div>
                      <div className="field">
                        <label>{tBi(lang, 'المدينة', 'Location')}</label>
                        <input
                          value={exp.location}
                          onChange={(e) => {
                            const next = [...activeDraft.experiences];
                            next[idx] = { ...exp, location: e.target.value };
                            patch({ experiences: next });
                          }}
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label>{tBi(lang, 'أبرز الإنجازات (كل سطر نقطة)', 'Key Achievements (one per line)')}</label>
                      <textarea
                        rows={3}
                        placeholder={tBi(lang, 'ابدأ بفعل إنجاز واذكر رقماً أو نسبة (مثال: خدمة 50+ عميل يومياً)...', 'Start with an action verb and measurable result...')}
                        value={exp.bullets.join('\n')}
                        onChange={(e) => {
                          const next = [...activeDraft.experiences];
                          next[idx] = {
                            ...exp,
                            bullets: e.target.value.split('\n'),
                          };
                          patch({ experiences: next });
                        }}
                      />
                    </div>
                    {firstWeakBullet && (
                      <span className="pill pill-warn" style={{ fontSize: '0.74rem', borderRadius: 8 }}>
                        <Lightbulb size={13} aria-hidden="true" />
                        <span>{firstWeakBullet}</span>
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Quantified Bullet Suggestions Accordion */}
              <details className="sg-accordion">
                <summary>
                  <Lightbulb size={15} color="var(--accent)" aria-hidden="true" />
                  <span>
                    {tBi(
                      lang,
                      `اقتراحات نقاط إنجاز احترافية (${activeTrack.labelAr})`,
                      `Quantified Achievement Bullet Ideas (${activeTrack.labelEn})`
                    )}
                  </span>
                </summary>
                <div className="sg-accordion-body">
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {Object.values(CAREER_TRACKS).map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        className={`btn btn-sm ${activeTrackId === tr.id ? 'btn-primary' : 'btn-subtle'}`}
                        onClick={() => setManualTrack(tr.id)}
                      >
                        {tBi(lang, tr.labelAr, tr.labelEn)}
                      </button>
                    ))}
                  </div>
                  {(suggestionLang === 'ar' ? activeTrack.bulletsAr : activeTrack.bulletsEn).map((b, bi) => (
                    <div
                      key={bi}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.6rem',
                        background: 'var(--surface)',
                        padding: '0.55rem 0.75rem',
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                      }}
                    >
                      <span style={{ fontSize: '0.8rem', color: 'var(--text)' }}>{b}</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-subtle"
                        onClick={() => appendSuggestedBullet(0, b)}
                      >
                        <Plus size={13} aria-hidden="true" />
                        <span>{tBi(lang, 'إضافة', 'Add')}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </details>
            </div>
          </div>

          {/* Tab 3: Education, Recommended Skills, Certs & Languages */}
          <div role="tabpanel" aria-labelledby="cvtab-edu" hidden={tab !== 'edu'}>
            <div className="form-grid">
              <div className="card-subtle form-grid">
                <strong style={{ fontSize: '0.9rem' }}>{tBi(lang, 'المهارات الرئيسية', 'Core Skills')}</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {activeDraft.skills.map((sk) => (
                    <span key={sk} className="pill pill-neutral">
                      <span>{sk}</span>
                      <button
                        type="button"
                        onClick={() =>
                          patch({ skills: activeDraft.skills.filter((s) => s !== sk) })
                        }
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                        aria-label={`Remove ${sk}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    style={{ flex: 1, padding: '0.48rem 0.7rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)' }}
                    placeholder={tBi(lang, 'أضف مهارة (مثلاً: تحليل البيانات)...', 'Add skill...')}
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill();
                      }
                    }}
                  />
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => addSkill()}>
                    <Plus size={14} aria-hidden="true" />
                    {tBi(lang, 'إضافة', 'Add')}
                  </button>
                </div>

                {recommendedSkills.length > 0 && (
                  <div style={{ display: 'grid', gap: '0.35rem', paddingTop: '0.25rem' }}>
                    <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--muted)' }}>
                      {tBi(lang, `مهارات مقترحة لمجال (${activeTrack.labelAr}) — اضغط للإضافة:`, `Recommended ATS skills (${activeTrack.labelEn}) — click to add:`)}
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {recommendedSkills.map((rk) => (
                        <button
                          key={rk}
                          type="button"
                          className="btn btn-sm btn-subtle"
                          style={{ fontSize: '0.75rem', padding: '0.22rem 0.55rem' }}
                          onClick={() => addSkill(rk)}
                        >
                          <Plus size={12} aria-hidden="true" />
                          <span>{rk}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="card-subtle form-grid">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '0.9rem' }}>{tBi(lang, 'التعليم والشهادات الجامعية', 'Education')}</strong>
                  <button
                    type="button"
                    className="btn btn-sm btn-subtle"
                    onClick={() =>
                      patch({
                        education: [
                          ...activeDraft.education,
                          {
                            id: `edu_${Date.now().toString(36)}`,
                            degree: '',
                            institution: '',
                            year: '',
                          },
                        ],
                      })
                    }
                    aria-label={tBi(lang, 'إضافة مؤهل علمي', 'Add education')}
                  >
                    <Plus size={14} aria-hidden="true" />
                  </button>
                </div>
                {activeDraft.education.map((ed, idx) => (
                  <div key={ed.id} className="form-grid-2" style={{ alignItems: 'center' }}>
                    <input
                      style={{ padding: '0.45rem 0.65rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)' }}
                      placeholder={tBi(lang, 'الدرجة العلمية والتخصص', 'Degree & Major')}
                      value={ed.degree}
                      onChange={(e) => {
                        const next = [...activeDraft.education];
                        next[idx] = { ...ed, degree: e.target.value };
                        patch({ education: next });
                      }}
                    />
                    <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                      <input
                        style={{ flex: 1, padding: '0.45rem 0.65rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)' }}
                        placeholder={tBi(lang, 'الجامعة', 'Institution')}
                        value={ed.institution}
                        onChange={(e) => {
                          const next = [...activeDraft.education];
                          next[idx] = { ...ed, institution: e.target.value };
                          patch({ education: next });
                        }}
                      />
                      <input
                        style={{ width: 78, padding: '0.45rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)' }}
                        placeholder="2026"
                        value={ed.year}
                        onChange={(e) => {
                          const next = [...activeDraft.education];
                          next[idx] = { ...ed, year: e.target.value };
                          patch({ education: next });
                        }}
                      />
                      {activeDraft.education.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() =>
                            patch({ education: activeDraft.education.filter((x) => x.id !== ed.id) })
                          }
                          aria-label={tBi(lang, 'حذف المؤهل', 'Delete education')}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="card-subtle form-grid">
                <strong style={{ fontSize: '0.9rem' }}>{tBi(lang, 'اللغات', 'Languages')}</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {activeDraft.languages.map((lg) => (
                    <span key={lg} className="pill pill-neutral">
                      <span>{lg}</span>
                      <button
                        type="button"
                        onClick={() =>
                          patch({ languages: activeDraft.languages.filter((x) => x !== lg) })
                        }
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                        aria-label={`Remove ${lg}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    style={{ flex: 1, padding: '0.45rem 0.65rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)' }}
                    placeholder={tBi(lang, 'مثال: الإنجليزية (جيد جداً)', 'e.g. English (Professional Working)')}
                    value={langInput}
                    onChange={(e) => setLangInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addLanguage();
                      }
                    }}
                  />
                  <button type="button" className="btn btn-sm btn-subtle" onClick={() => addLanguage()}>
                    <Plus size={14} aria-hidden="true" />
                    {tBi(lang, 'إضافة', 'Add')}
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="cv-certs">{tBi(lang, 'الشهادات والدورات (كل شهادة في سطر)', 'Certifications (one per line)')}</label>
                <textarea
                  id="cv-certs"
                  rows={2}
                  value={activeDraft.certifications.join('\n')}
                  onChange={(e) =>
                    patch({
                      certifications: e.target.value.split('\n').filter((x) => x.trim()),
                    })
                  }
                />
              </div>
            </div>
          </div>

          {/* Tab 4: Templates, Colors, Customization & Multi-Format Export */}
          <div role="tabpanel" aria-labelledby="cvtab-design" hidden={tab !== 'design'}>
            <CvCustomizationPanel
              lang={lang}
              activeDraft={activeDraft}
              isPro={isPro}
              onPatchDraft={patch}
              onRequestExport={handleRequestExport}
              onOpenAuditOnly={() => {
                setPendingFormat(null);
                setAuditOpen(true);
              }}
              onOpenUpgrade={onOpenUpgrade}
            />
          </div>
        </div>

        {/* Right Live Customized A4 Resume Sheet */}
        <aside className="preview-sticky">
          <CvPreviewSheet draft={activeDraft} isPro={isPro} />
        </aside>
      </div>

      {/* Pre-Export Verification & Grading Native Dialog */}
      <PreExportAuditModal
        open={auditOpen}
        lang={lang}
        pendingFormat={pendingFormat}
        report={verificationReport}
        onClose={() => setAuditOpen(false)}
        onJumpToTab={(t) => setTab(t)}
        onConfirmExport={executeVerifiedExport}
      />
    </div>
  );
}
