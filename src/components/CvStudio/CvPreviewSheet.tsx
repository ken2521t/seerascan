import type { CSSProperties } from 'react';
import { resolveEffectiveExportTemplate } from '../../lib/cvHtmlExport';
import { resolveCvStyle } from '../../lib/cvStorage';
import { tBi } from '../../lib/i18n';
import type { CvDraft, CvSectionKey } from '../../types/cv';

interface CvPreviewSheetProps {
  draft: CvDraft;
  isPro: boolean;
}

export function CvPreviewSheet({ draft, isPro }: CvPreviewSheetProps) {
  const effectiveTplId = resolveEffectiveExportTemplate(draft, isPro);
  const style = resolveCvStyle(draft, effectiveTplId);
  const hidden = new Set(style.hiddenSections);
  const cvDir = draft.lang === 'ar' ? 'rtl' : 'ltr';

  const cvLabels =
    draft.lang === 'ar'
      ? {
          summary: 'الملخص المهني',
          experience: 'الخبرات العملية',
          education: 'التعليم والمؤهلات',
          skills: 'المهارات والكفاءات',
          certifications: 'الشهادات المهنية',
          languages: 'اللغات',
        }
      : {
          summary: 'Professional Summary',
          experience: 'Professional Experience',
          education: 'Education',
          skills: 'Core Skills & Competencies',
          certifications: 'Certifications',
          languages: 'Languages',
        };

  const fontFamily =
    style.fontPreset === 'editorial'
      ? "'Georgia', 'IBM Plex Sans Arabic', serif"
      : style.fontPreset === 'mono'
        ? "'IBM Plex Sans Arabic', 'JetBrains Mono', monospace"
        : "'IBM Plex Sans Arabic', 'Plus Jakarta Sans', sans-serif";

  const secMarginBottom =
    style.density === 'compact'
      ? '0.78rem'
      : style.density === 'airy'
        ? '1.35rem'
        : '1.05rem';

  const paperStyle: CSSProperties & { '--cv-accent': string } = {
    '--cv-accent': style.accentColor,
    fontFamily,
    ...(effectiveTplId === 'techmono'
      ? { borderInlineStart: `4px solid ${style.accentColor}`, borderTop: '1px solid var(--border)' }
      : { borderTop: `4px solid ${style.accentColor}` }),
  };

  const sectionHeadingStyle: CSSProperties = {
    margin: '0 0 0.45rem',
    fontSize: '0.82rem',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    color: style.accentColor,
    borderBottom: '1px solid #e2e8f0',
    paddingBottom: '0.2rem',
  };

  const renderSection = (key: CvSectionKey) => {
    if (hidden.has(key)) return null;

    if (key === 'summary' && draft.summary.trim()) {
      return (
        <section key={key} style={{ marginBottom: secMarginBottom }}>
          <h3 className="cv-sec-title" style={sectionHeadingStyle}>
            {cvLabels.summary}
          </h3>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#334155' }}>
            {draft.summary}
          </p>
        </section>
      );
    }

    if (
      key === 'experience' &&
      draft.experiences.some((e) => e.role.trim() || e.company.trim() || e.bullets.some((b) => b.trim()))
    ) {
      return (
        <section key={key} style={{ marginBottom: secMarginBottom }}>
          <h3 className="cv-sec-title" style={sectionHeadingStyle}>
            {cvLabels.experience}
          </h3>
          <div style={{ display: 'grid', gap: style.density === 'compact' ? '0.5rem' : '0.75rem' }}>
            {draft.experiences
              .filter((e) => e.role.trim() || e.company.trim() || e.bullets.some((b) => b.trim()))
              .map((e) => (
                <div key={e.id}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      flexWrap: 'wrap',
                      gap: '0.35rem',
                    }}
                  >
                    <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>
                      {e.role || tBi(draft.lang, 'المسمى الوظيفي', 'Role')}
                      {e.company ? ` — ${e.company}` : ''}
                    </strong>
                    <span
                      className={effectiveTplId === 'techmono' ? 'mono' : undefined}
                      style={{ fontSize: '0.77rem', color: '#64748b' }}
                    >
                      {e.period} {e.location ? `• ${e.location}` : ''}
                    </span>
                  </div>
                  {e.bullets.filter((b) => b.trim()).length > 0 && (
                    <ul
                      style={{
                        margin: '0.25rem 0 0',
                        paddingInlineStart: '1.1rem',
                        fontSize: '0.82rem',
                        color: '#1e293b',
                      }}
                    >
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
      );
    }

    if (
      key === 'education' &&
      draft.education.some((ed) => ed.degree.trim() || ed.institution.trim())
    ) {
      return (
        <section key={key} style={{ marginBottom: secMarginBottom }}>
          <h3 className="cv-sec-title" style={sectionHeadingStyle}>
            {cvLabels.education}
          </h3>
          {draft.education
            .filter((ed) => ed.degree.trim() || ed.institution.trim())
            .map((ed) => (
              <div
                key={ed.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.84rem',
                  marginBottom: '0.25rem',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                }}
              >
                <strong>
                  {ed.degree} {ed.institution ? `— ${ed.institution}` : ''}
                </strong>
                <span className={effectiveTplId === 'techmono' ? 'mono' : undefined} style={{ color: '#64748b' }}>
                  {ed.year}
                </span>
              </div>
            ))}
        </section>
      );
    }

    if (key === 'skills' && draft.skills.length > 0) {
      return (
        <section key={key} style={{ marginBottom: secMarginBottom }}>
          <h3 className="cv-sec-title" style={sectionHeadingStyle}>
            {cvLabels.skills}
          </h3>
          {effectiveTplId === 'bilingual' ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {draft.skills.map((s) => (
                <span key={s} className="cv-tag">
                  {s}
                </span>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: '0.83rem', color: '#1e293b' }}>
              {draft.skills.join('  •  ')}
            </p>
          )}
        </section>
      );
    }

    if (key === 'certifications' && draft.certifications.length > 0) {
      return (
        <section key={key} style={{ marginBottom: secMarginBottom }}>
          <h3 className="cv-sec-title" style={sectionHeadingStyle}>
            {cvLabels.certifications}
          </h3>
          <ul style={{ margin: 0, paddingInlineStart: '1.1rem', fontSize: '0.82rem', color: '#1e293b' }}>
            {draft.certifications.map((c, ci) => (
              <li key={ci}>{c}</li>
            ))}
          </ul>
        </section>
      );
    }

    if (key === 'languages' && draft.languages.length > 0) {
      return (
        <section key={key} style={{ marginBottom: secMarginBottom }}>
          <h3 className="cv-sec-title" style={sectionHeadingStyle}>
            {cvLabels.languages}
          </h3>
          <p style={{ margin: 0, fontSize: '0.83rem', color: '#1e293b' }}>
            {draft.languages.join('  •  ')}
          </p>
        </section>
      );
    }

    return null;
  };

  return (
    <div
      className={`cv-paper cv-tpl-${effectiveTplId} cv-density-${style.density}`}
      dir={cvDir}
      style={paperStyle}
    >
      <header
        className="cv-header"
        style={{
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: '0.9rem',
          marginBottom: secMarginBottom,
          textAlign: style.headerAlign,
        }}
      >
        <h2 style={{ margin: 0, fontSize: '1.48rem', color: draft.fullName.trim() ? '#0f172a' : '#94a3b8' }}>
          {draft.fullName.trim() || tBi(draft.lang, '[اكتب اسمك الكامل هنا]', '[Enter Your Full Name]')}
        </h2>
        <div
          style={{
            fontSize: '0.95rem',
            fontWeight: 600,
            color: style.accentColor,
            margin: '0.15rem 0 0.5rem',
          }}
        >
          {draft.headline.trim() || tBi(draft.lang, '[المسمى الوظيفي المستهدف]', '[Target Job Title]')}
        </div>
        <div
          className={effectiveTplId === 'techmono' ? 'mono' : undefined}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: style.headerAlign === 'center' ? 'center' : 'flex-start',
            gap: '0.35rem 0.9rem',
            fontSize: '0.79rem',
            color: '#475569',
          }}
        >
          {draft.email && <span>{draft.email}</span>}
          {draft.phone && <span dir="ltr">{draft.phone}</span>}
          {draft.location && <span>{draft.location}</span>}
          {draft.linkedinOrPortfolio && <span dir="ltr">{draft.linkedinOrPortfolio}</span>}
        </div>
      </header>

      {style.sectionOrder.map(renderSection)}

      {!isPro && (
        <div
          style={{
            marginTop: '1.1rem',
            paddingTop: '0.5rem',
            borderTop: '1px solid #f1f5f9',
            textAlign: 'center',
            fontSize: '0.7rem',
            color: '#94a3b8',
          }}
        >
          ATS-Verified Layout • Built with SeeraScan
        </div>
      )}
    </div>
  );
}
