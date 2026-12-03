import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  CV_ACCENT_PALETTES,
  CV_TEMPLATES,
  resolveCvStyle,
} from '../../lib/cvStorage';
import { tBi } from '../../lib/i18n';
import type {
  CvDraft,
  CvFontPreset,
  CvDensity,
  CvSectionKey,
  CvStyleConfig,
  CvTemplateId,
  ExportFormatId,
  UiLang,
} from '../../types/cv';

interface CvCustomizationPanelProps {
  lang: UiLang;
  activeDraft: CvDraft;
  isPro: boolean;
  onPatchDraft: (partial: Partial<CvDraft>) => void;
  onRequestExport: (format: ExportFormatId) => void;
  onOpenAuditOnly: () => void;
  onOpenUpgrade: () => void;
}

const SECTION_NAMES: Record<CvSectionKey, { ar: string; en: string }> = {
  summary: { ar: 'الملخص المهني', en: 'Professional Summary' },
  experience: { ar: 'الخبرات العملية', en: 'Work Experience' },
  skills: { ar: 'المهارات والكفاءات', en: 'Core Skills' },
  education: { ar: 'التعليم والمؤهلات', en: 'Education' },
  certifications: { ar: 'الشهادات المهنية', en: 'Certifications' },
  languages: { ar: 'اللغات', en: 'Languages' },
};

export function CvCustomizationPanel({
  lang,
  activeDraft,
  isPro,
  onPatchDraft,
  onRequestExport,
  onOpenAuditOnly,
  onOpenUpgrade,
}: CvCustomizationPanelProps) {
  const style = resolveCvStyle(activeDraft);

  function updateStyle(partial: Partial<CvStyleConfig>) {
    onPatchDraft({
      style: { ...style, ...partial },
    });
  }

  function handleSelectTemplate(tplId: CvTemplateId) {
    const spec = CV_TEMPLATES[tplId];
    onPatchDraft({
      templateId: tplId,
      style: {
        ...style,
        accentColor: spec.accentHex,
        headerAlign: spec.defaultAlign,
        fontPreset: tplId === 'techmono' ? 'mono' : tplId === 'executive' ? 'editorial' : 'sans',
      },
    });
  }

  function moveSection(index: number, delta: -1 | 1) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= style.sectionOrder.length) return;
    const order = [...style.sectionOrder];
    const [moved] = order.splice(index, 1);
    order.splice(nextIdx, 0, moved);
    updateStyle({ sectionOrder: order });
  }

  function toggleSectionVisibility(key: CvSectionKey) {
    const exists = style.hiddenSections.includes(key);
    updateStyle({
      hiddenSections: exists
        ? style.hiddenSections.filter((k) => k !== key)
        : [...style.hiddenSections, key],
    });
  }

  return (
    <div className="form-grid">
      {/* 1. Templates */}
      <div className="form-grid" style={{ gap: '0.55rem' }}>
        <strong style={{ fontSize: '0.94rem' }}>
          {tBi(lang, '١. القالب التنفيذي (جميعها خطية ومقروءة 100% للـ ATS)', '1. Executive Templates (All 100% ATS-Safe)')}
        </strong>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
            gap: '0.6rem',
          }}
        >
          {Object.values(CV_TEMPLATES).map((tpl) => {
            const selected = activeDraft.templateId === tpl.id;
            const locked = tpl.isPro && !isPro;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleSelectTemplate(tpl.id)}
                style={{
                  textAlign: 'start',
                  padding: '0.82rem',
                  borderRadius: 11,
                  cursor: 'pointer',
                  background: 'var(--surface-alt)',
                  border: selected
                    ? `2px solid ${style.accentColor}`
                    : '1px solid var(--border)',
                  display: 'grid',
                  gap: '0.3rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`pill ${selected ? 'pill-pass' : 'pill-neutral'}`}>
                    {selected && <Check size={12} aria-hidden="true" />}
                    {selected
                      ? tBi(lang, 'مختار', 'Active')
                      : locked
                        ? 'PRO Preview'
                        : tBi(lang, 'مجاني', 'Free')}
                  </span>
                  {locked && <Lock size={13} color="var(--muted)" aria-hidden="true" />}
                </div>
                <strong style={{ fontSize: '0.87rem' }}>{tBi(lang, tpl.nameAr, tpl.nameEn)}</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                  {tBi(lang, tpl.descAr, tpl.descEn)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Colors, Typography, Density & Alignment */}
      <div className="card-subtle form-grid">
        <strong style={{ fontSize: '0.9rem' }}>
          {tBi(lang, '٢. الألوان والخط والتنسيق البصري', '2. Colors, Typography & Spacing')}
        </strong>

        <div className="field">
          <label>{tBi(lang, 'لون السيرة الأساسي (Swatches أو مخصص)', 'Primary Accent Color')}</label>
          <div className="swatch-grid" role="radiogroup" aria-label={tBi(lang, 'الألوان المقترحة', 'Accent colors')}>
            {CV_ACCENT_PALETTES.map((c) => {
              const checked = style.accentColor.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  aria-label={tBi(lang, c.nameAr, c.nameEn)}
                  title={tBi(lang, c.nameAr, c.nameEn)}
                  className="swatch-btn"
                  style={{ backgroundColor: c.hex }}
                  onClick={() => updateStyle({ accentColor: c.hex })}
                >
                  {checked && <Check size={15} strokeWidth={2.8} aria-hidden="true" />}
                </button>
              );
            })}

            <label className="color-input-pill">
              <input
                type="color"
                aria-label={tBi(lang, 'اختيار لون مخصص', 'Custom color picker')}
                value={style.accentColor}
                onChange={(e) => updateStyle({ accentColor: e.target.value })}
              />
              <span className="mono">{style.accentColor.toUpperCase()}</span>
            </label>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="cv-font-preset">{tBi(lang, 'نمط الخط', 'Typography')}</label>
            <select
              id="cv-font-preset"
              value={style.fontPreset}
              onChange={(e) => updateStyle({ fontPreset: e.target.value as CvFontPreset })}
            >
              <option value="sans">{tBi(lang, 'حديث واضح (Sans-Serif)', 'Modern Clean Sans')}</option>
              <option value="editorial">{tBi(lang, 'كلاسيكي رسمي (Editorial)', 'Classic Editorial Serif')}</option>
              <option value="mono">{tBi(lang, 'هندسي رقمي (Monospace)', 'Tech Spec Mono')}</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="cv-density">{tBi(lang, 'كثافة الهوامش والمسافات', 'Spacing Density')}</label>
            <select
              id="cv-density"
              value={style.density}
              onChange={(e) => updateStyle({ density: e.target.value as CvDensity })}
            >
              <option value="compact">{tBi(lang, 'مضغوط (محتوى كثير بصفحة واحدة)', 'Compact (Fits 1 Page)')}</option>
              <option value="standard">{tBi(lang, 'متوازن قياسي', 'Balanced Standard')}</option>
              <option value="airy">{tBi(lang, 'واسع مريح للعين', 'Airy Executive')}</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)' }}>
            {tBi(lang, 'محاذاة الترويسة:', 'Header Align:')}
          </span>
          <button
            type="button"
            className={`btn btn-sm ${style.headerAlign === 'start' ? 'btn-primary' : 'btn-subtle'}`}
            onClick={() => updateStyle({ headerAlign: 'start' })}
          >
            {tBi(lang, 'محاذاة للبداية', 'Start Aligned')}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${style.headerAlign === 'center' ? 'btn-primary' : 'btn-subtle'}`}
            onClick={() => updateStyle({ headerAlign: 'center' })}
          >
            {tBi(lang, 'توسيط رسمي', 'Centered')}
          </button>
        </div>
      </div>

      {/* 3. Section Order & Visibility */}
      <details className="sg-accordion">
        <summary>
          {tBi(lang, '٣. ترتيب الأقسام وإظهارها أو إخفاؤها', '3. Reorder or Toggle Resume Sections')}
        </summary>
        <div className="sg-accordion-body">
          {style.sectionOrder.map((sec, idx) => {
            const visible = !style.hiddenSections.includes(sec);
            return (
              <div
                key={sec}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'var(--surface)',
                  padding: '0.45rem 0.7rem',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                }}
              >
                <label className="toggle-check">
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={() => toggleSectionVisibility(sec)}
                  />
                  <span>{tBi(lang, SECTION_NAMES[sec].ar, SECTION_NAMES[sec].en)}</span>
                </label>

                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-subtle"
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    aria-label={tBi(lang, 'تحريك للأعلى', 'Move up')}
                  >
                    <ArrowUp size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-subtle"
                    disabled={idx === style.sectionOrder.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    aria-label={tBi(lang, 'تحريك للأسفل', 'Move down')}
                  >
                    <ArrowDown size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </details>

      {/* 4. Pre-Export Verification & Multi-Format Export */}
      <div className="card-subtle form-grid">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <strong style={{ fontSize: '0.92rem' }}>
            {tBi(lang, '٤. التحقق والتصدير المتنوع', '4. Pre-Export Audit & Multi-Format Export')}
          </strong>
          <button type="button" className="btn btn-sm btn-accent" onClick={onOpenAuditOnly}>
            <ShieldCheck size={14} aria-hidden="true" />
            <span>{tBi(lang, 'فحص وتقييم الجودة الآن', 'Verify & Grade Resume')}</span>
          </button>
        </div>

        <p style={{ margin: 0, fontSize: '0.79rem', color: 'var(--muted)' }}>
          {tBi(
            lang,
            'عند اختيار أي صيغة أدناه سيتم فحص السيرة وتقييمها تلقائياً قبل التنزيل لضمان خلوها من الأخطاء.',
            'Selecting any format runs automatic pre-export verification & grading before download.'
          )}
        </p>

        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => onRequestExport('pdf')}>
            <Printer size={15} aria-hidden="true" />
            <span>{tBi(lang, 'PDF نصي نظيف (ATS)', 'Clean Vector PDF')}</span>
          </button>

          <button type="button" className="btn btn-subtle" onClick={() => onRequestExport('doc')}>
            <FileSpreadsheet size={15} aria-hidden="true" />
            <span>{tBi(lang, 'ملف Word (.doc)', 'Word Document (.doc)')}</span>
          </button>

          <button type="button" className="btn btn-subtle" onClick={() => onRequestExport('html')}>
            {!isPro && <Lock size={13} aria-hidden="true" />}
            <FileCode2 size={15} aria-hidden="true" />
            <span>
              {tBi(
                lang,
                isPro ? 'صفحة ويب شخصية (HTML)' : 'صفحة ويب HTML (Pro)',
                isPro ? 'Web CV Page (HTML)' : 'Web CV HTML (Pro)'
              )}
            </span>
          </button>

          <button type="button" className="btn btn-subtle" onClick={() => onRequestExport('txt')}>
            <FileText size={15} aria-hidden="true" />
            <span>{tBi(lang, 'نص قياسي (.txt)', 'ATS Plain Text (.txt)')}</span>
          </button>

          <button type="button" className="btn btn-subtle" onClick={() => onRequestExport('md')}>
            <FileText size={15} aria-hidden="true" />
            <span>Markdown (.md)</span>
          </button>

          <button type="button" className="btn btn-subtle" onClick={() => onRequestExport('json')}>
            <Download size={15} aria-hidden="true" />
            <span>{tBi(lang, 'نسخة JSON', 'Backup JSON')}</span>
          </button>
        </div>
      </div>

      {!isPro && (
        <div
          className="card-subtle"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            {tBi(
              lang,
              'باقة Pro تفتح القوالب الثلاثة الإضافية عند التصدير وتصدير صفحة ويب HTML وتزيل تذييل SeeraScan بالكامل.',
              'One-time Pro upgrade unlocks all 5 templates in exports, HTML portfolio page, and removes footer branding.'
            )}
          </span>
          <button type="button" className="btn btn-sm btn-accent" onClick={onOpenUpgrade}>
            <Sparkles size={14} aria-hidden="true" />
            <span>{tBi(lang, 'الترقية الآن', 'Upgrade Now')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
