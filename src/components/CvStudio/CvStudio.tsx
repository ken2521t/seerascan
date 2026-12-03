import { useRef, useState } from 'react';
import {
  Download,
  FileCode2,
  Lock,
  Plus,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { FREE_LIMITS } from '../../lib/cryptoLicense';
import { compileWebResumeHtml, triggerDownload } from '../../lib/cvHtmlExport';
import { createDefaultCvDraft, CV_TEMPLATES } from '../../lib/cvStorage';
import { tBi } from '../../lib/i18n';
import type { CvDraft, CvTemplateId, UiLang } from '../../types/cv';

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
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const tabs: Array<{ id: StudioTab; ar: string; en: string }> = [
    { id: 'info', ar: '١. البيانات', en: '1. Profile' },
    { id: 'exp', ar: '٢. الخبرات', en: '2. Experience' },
    { id: 'edu', ar: '٣. التعليم والمهارات', en: '3. Skills & Edu' },
    { id: 'design', ar: '٤. القالب والتصدير', en: '4. Export' },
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

  function addSkill() {
    const clean = skillInput.trim();
    if (!clean) return;
    if (!activeDraft.skills.includes(clean)) {
      patch({ skills: [...activeDraft.skills, clean] });
    }
    setSkillInput('');
  }

  function handleNewVersion() {
    if (!isPro && drafts.length >= FREE_LIMITS.maxSavedCvs) {
      onOpenUpgrade();
      return;
    }
    const created = createDefaultCvDraft(activeDraft.lang, `cv_${Date.now().toString(36)}`);
    onCreateDraft(created);
  }

  function handleExportWebHtml() {
    if (!isPro) {
      onOpenUpgrade();
      return;
    }
    const html = compileWebResumeHtml(activeDraft, isPro);
    const slug =
      activeDraft.fullName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'resume';
    triggerDownload(
      new Blob([html], { type: 'text/html;charset=utf-8' }),
      `${slug}-web-cv.html`
    );
  }

  const effectiveTpl =
    !isPro &&
    !(FREE_LIMITS.freeTemplates as readonly string[]).includes(activeDraft.templateId)
      ? CV_TEMPLATES.swiss
      : CV_TEMPLATES[activeDraft.templateId] ?? CV_TEMPLATES.swiss;

  const cvDir = activeDraft.lang === 'ar' ? 'rtl' : 'ltr';
  const cvLabels =
    activeDraft.lang === 'ar'
      ? {
          summary: 'الملخص المهني',
          experience: 'الخبرات العملية',
          education: 'التعليم والمؤهلات',
          skills: 'المهارات والكفاءات',
          certs: 'الشهادات المهنية',
        }
      : {
          summary: 'Professional Summary',
          experience: 'Experience',
          education: 'Education',
          skills: 'Skills',
          certs: 'Certifications',
        };

  return (
    <div style={{ paddingTop: '1.25rem' }}>
      {/* Version Switcher Bar */}
      <div
        className="card no-print"
        style={{
          marginBottom: '1.25rem',
          padding: '0.85rem 1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--muted)' }}>
            {tBi(lang, 'نسخ السيرة المحفوظة:', 'Saved Resumes:')}
          </span>
          {drafts.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`btn btn-sm ${d.id === activeDraft.id ? 'btn-primary' : 'btn-subtle'}`}
              onClick={() => onSelectDraft(d.id)}
            >
              <span>{d.fullName || tBi(lang, 'بدون اسم', 'Untitled')}</span>
            </button>
          ))}
          <button type="button" className="btn btn-sm btn-subtle" onClick={handleNewVersion}>
            <Plus size={14} />
            <span>{tBi(lang, isPro ? 'نسخة جديدة' : 'نسخة إضافية (Pro)', isPro ? 'New Version' : 'New Version (Pro)')}</span>
          </button>
          {drafts.length > 1 && (
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => onDeleteDraft(activeDraft.id)}
              aria-label={tBi(lang, 'حذف النسخة', 'Delete version')}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm btn-subtle"
            onClick={() =>
              onUpdateDraft(createDefaultCvDraft(activeDraft.lang, activeDraft.id))
            }
          >
            <RotateCcw size={14} />
            <span>{tBi(lang, 'نموذج جاهز', 'Reset Sample')}</span>
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => window.print()}>
            <Printer size={14} />
            <span>{tBi(lang, 'تصدير PDF متوافق ATS', 'Print / Save ATS PDF')}</span>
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

          {/* Tab 1: Profile */}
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
                    value={activeDraft.fullName}
                    onChange={(e) => patch({ fullName: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="cv-head">{tBi(lang, 'المسمى الوظيفي', 'Target Job Title')}</label>
                  <input
                    id="cv-head"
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
                    value={activeDraft.email}
                    onChange={(e) => patch({ email: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="cv-phone">{tBi(lang, 'رقم الهاتف', 'Phone')}</label>
                  <input
                    id="cv-phone"
                    type="tel"
                    dir="ltr"
                    value={activeDraft.phone}
                    onChange={(e) => patch({ phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="cv-link">{tBi(lang, 'رابط LinkedIn أو معرض الأعمال', 'LinkedIn / Portfolio URL')}</label>
                <input
                  id="cv-link"
                  dir="ltr"
                  value={activeDraft.linkedinOrPortfolio}
                  onChange={(e) => patch({ linkedinOrPortfolio: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="cv-sum">{tBi(lang, 'الملخص المهني', 'Professional Summary')}</label>
                <textarea
                  id="cv-sum"
                  rows={3}
                  value={activeDraft.summary}
                  onChange={(e) => patch({ summary: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Tab 2: Experience */}
          <div role="tabpanel" aria-labelledby="cvtab-exp" hidden={tab !== 'exp'}>
            <div className="form-grid">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{tBi(lang, 'الخبرات العملية', 'Work Experience')}</strong>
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
                  <Plus size={14} />
                  {tBi(lang, 'إضافة خبرة', 'Add Role')}
                </button>
              </div>

              {activeDraft.experiences.map((exp, idx) => (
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
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="form-grid-2">
                    <div className="field">
                      <label>{tBi(lang, 'المسمى الوظيفي', 'Role')}</label>
                      <input
                        value={exp.role}
                        onChange={(e) => {
                          const next = [...activeDraft.experiences];
                          next[idx] = { ...exp, role: e.target.value };
                          patch({ experiences: next });
                        }}
                      />
                    </div>
                    <div className="field">
                      <label>{tBi(lang, 'الشركة', 'Company')}</label>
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
                        placeholder="2022 – Present"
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
                </div>
              ))}
            </div>
          </div>

          {/* Tab 3: Education & Skills */}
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
                  <button type="button" className="btn btn-sm btn-primary" onClick={addSkill}>
                    <Plus size={14} />
                    {tBi(lang, 'إضافة', 'Add')}
                  </button>
                </div>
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
                  >
                    <Plus size={14} />
                  </button>
                </div>
                {activeDraft.education.map((ed, idx) => (
                  <div key={ed.id} className="form-grid-2">
                    <input
                      style={{ padding: '0.45rem 0.65rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)' }}
                      placeholder={tBi(lang, 'الدرجة العلمية', 'Degree')}
                      value={ed.degree}
                      onChange={(e) => {
                        const next = [...activeDraft.education];
                        next[idx] = { ...ed, degree: e.target.value };
                        patch({ education: next });
                      }}
                    />
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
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
                        style={{ width: 76, padding: '0.45rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)' }}
                        placeholder="2020"
                        value={ed.year}
                        onChange={(e) => {
                          const next = [...activeDraft.education];
                          next[idx] = { ...ed, year: e.target.value };
                          patch({ education: next });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="field">
                <label htmlFor="cv-certs">{tBi(lang, 'الشهادات الاحترافية (كل شهادة في سطر)', 'Certifications (one per line)')}</label>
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

          {/* Tab 4: Templates & Export */}
          <div role="tabpanel" aria-labelledby="cvtab-design" hidden={tab !== 'design'}>
            <div className="form-grid">
              <strong style={{ fontSize: '0.94rem' }}>
                {tBi(lang, 'اختر القالب التنفيذي (جميعها نظيفة ومقروءة 100% للـ ATS)', 'Executive ATS Templates')}
              </strong>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '0.65rem' }}>
                {Object.values(CV_TEMPLATES).map((tpl) => {
                  const selected = activeDraft.templateId === tpl.id;
                  const locked = tpl.isPro && !isPro;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => patch({ templateId: tpl.id as CvTemplateId })}
                      style={{
                        textAlign: 'start',
                        padding: '0.85rem',
                        borderRadius: 11,
                        cursor: 'pointer',
                        background: 'var(--surface-alt)',
                        border: selected
                          ? `2px solid ${tpl.accentHex}`
                          : '1px solid var(--border)',
                        display: 'grid',
                        gap: '0.3rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="pill pill-neutral">
                          {selected
                            ? tBi(lang, 'مختار', 'Active')
                            : locked
                              ? 'PRO'
                              : tBi(lang, 'مجاني', 'Free')}
                        </span>
                        {locked && <Lock size={13} color="var(--muted)" />}
                      </div>
                      <strong style={{ fontSize: '0.88rem' }}>
                        {tBi(lang, tpl.nameAr, tpl.nameEn)}
                      </strong>
                      <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                        {tBi(lang, tpl.descAr, tpl.descEn)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="card-subtle" style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                  <Printer size={15} />
                  <span>{tBi(lang, 'حفظ كـ PDF نصي نظيف', 'Export Clean Vector PDF')}</span>
                </button>
                <button type="button" className="btn btn-subtle" onClick={handleExportWebHtml}>
                  <FileCode2 size={15} />
                  <span>
                    {tBi(
                      lang,
                      isPro ? 'تصدير صفحة ويب شخصية (HTML)' : 'تصدير صفحة ويب شخصية (Pro)',
                      isPro ? 'Export Web CV Page (HTML)' : 'Export Web CV Page (Pro)'
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn btn-subtle"
                  onClick={() =>
                    triggerDownload(
                      new Blob([JSON.stringify(activeDraft, null, 2)], {
                        type: 'application/json',
                      }),
                      'resume-backup.json'
                    )
                  }
                >
                  <Download size={15} />
                  <span>{tBi(lang, 'حفظ نسخة JSON', 'Backup JSON')}</span>
                </button>
              </div>

              {!isPro && (
                <div className="card-subtle" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.83rem', color: 'var(--muted)' }}>
                    {tBi(
                      lang,
                      'ترقية Pro لمرة واحدة تفتح جميع القوالب التنفيذية، تصدير صفحة ويب خاصة بك، وإزالة التذييل.',
                      'One-time Pro upgrade unlocks all 5 executive templates, shareable HTML web CV export, and clean white-label PDF.'
                    )}
                  </span>
                  <button type="button" className="btn btn-sm btn-accent" onClick={onOpenUpgrade}>
                    <Sparkles size={14} />
                    <span>{tBi(lang, 'الترقية الآن', 'Upgrade Now')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Live A4 Executive Resume Paper */}
        <aside className="preview-sticky">
          <div
            className="cv-paper"
            dir={cvDir}
            style={{
              borderTop: `4px solid ${effectiveTpl.accentHex}`,
              fontFamily:
                activeDraft.templateId === 'techmono' && isPro
                  ? "'IBM Plex Sans Arabic', 'Plus Jakarta Sans', sans-serif"
                  : "'IBM Plex Sans Arabic', 'Plus Jakarta Sans', sans-serif",
            }}
          >
            <header style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.9rem', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#0f172a' }}>
                {activeDraft.fullName}
              </h2>
              <div style={{ fontSize: '0.96rem', fontWeight: 600, color: effectiveTpl.accentHex, margin: '0.15rem 0 0.55rem' }}>
                {activeDraft.headline}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem 1rem', fontSize: '0.8rem', color: '#475569' }}>
                {activeDraft.email && <span>{activeDraft.email}</span>}
                {activeDraft.phone && <span dir="ltr">{activeDraft.phone}</span>}
                {activeDraft.location && <span>{activeDraft.location}</span>}
                {activeDraft.linkedinOrPortfolio && <span dir="ltr">{activeDraft.linkedinOrPortfolio}</span>}
              </div>
            </header>

            {activeDraft.summary && (
              <section style={{ marginBottom: '1.05rem' }}>
                <h3 style={{ margin: '0 0 0.4rem', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: effectiveTpl.accentHex, borderBottom: '1px solid #e2e8f0', paddingBottom: '0.2rem' }}>
                  {cvLabels.summary}
                </h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#334155' }}>
                  {activeDraft.summary}
                </p>
              </section>
            )}

            {activeDraft.experiences.length > 0 && (
              <section style={{ marginBottom: '1.05rem' }}>
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: effectiveTpl.accentHex, borderBottom: '1px solid #e2e8f0', paddingBottom: '0.2rem' }}>
                  {cvLabels.experience}
                </h3>
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  {activeDraft.experiences.map((e) => (
                    <div key={e.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.35rem' }}>
                        <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>
                          {e.role} {e.company ? `— ${e.company}` : ''}
                        </strong>
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          {e.period} {e.location ? `• ${e.location}` : ''}
                        </span>
                      </div>
                      {e.bullets.filter((b) => b.trim()).length > 0 && (
                        <ul style={{ margin: '0.25rem 0 0', paddingInlineStart: '1.1rem', fontSize: '0.82rem', color: '#1e293b' }}>
                          {e.bullets
                            .filter((b) => b.trim())
                            .map((b, bi) => (
                              <li key={bi} style={{ marginBottom: '0.15rem' }}>
                                {b}
                              </li>
                            ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {activeDraft.education.length > 0 && (
              <section style={{ marginBottom: '1.05rem' }}>
                <h3 style={{ margin: '0 0 0.4rem', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: effectiveTpl.accentHex, borderBottom: '1px solid #e2e8f0', paddingBottom: '0.2rem' }}>
                  {cvLabels.education}
                </h3>
                {activeDraft.education.map((ed) => (
                  <div key={ed.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '0.25rem' }}>
                    <strong>
                      {ed.degree} {ed.institution ? `— ${ed.institution}` : ''}
                    </strong>
                    <span style={{ color: '#64748b' }}>{ed.year}</span>
                  </div>
                ))}
              </section>
            )}

            {activeDraft.skills.length > 0 && (
              <section style={{ marginBottom: '1.05rem' }}>
                <h3 style={{ margin: '0 0 0.45rem', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: effectiveTpl.accentHex, borderBottom: '1px solid #e2e8f0', paddingBottom: '0.2rem' }}>
                  {cvLabels.skills}
                </h3>
                <p style={{ margin: 0, fontSize: '0.83rem', color: '#1e293b' }}>
                  {activeDraft.skills.join('  •  ')}
                </p>
              </section>
            )}

            {activeDraft.certifications.length > 0 && (
              <section style={{ marginBottom: '0.5rem' }}>
                <h3 style={{ margin: '0 0 0.4rem', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: effectiveTpl.accentHex, borderBottom: '1px solid #e2e8f0', paddingBottom: '0.2rem' }}>
                  {cvLabels.certs}
                </h3>
                <ul style={{ margin: 0, paddingInlineStart: '1.1rem', fontSize: '0.82rem', color: '#1e293b' }}>
                  {activeDraft.certifications.map((c, ci) => (
                    <li key={ci}>{c}</li>
                  ))}
                </ul>
              </section>
            )}

            {!isPro && (
              <div style={{ marginTop: '1.15rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9', textAlign: 'center', fontSize: '0.7rem', color: '#94a3b8' }}>
                ATS-Verified Layout • Built with SeeraScan
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
