import { FREE_LIMITS } from './cryptoLicense';
import { CV_TEMPLATES, resolveCvStyle } from './cvStorage';
import { serializeDraftToAtsText } from './cvVerification';
import { escapeHtml, sanitizeExternalUrl } from './sanitize';
import type { CvDraft, CvSectionKey, CvTemplateId } from '../types/cv';

interface HeadingsMap {
  summary: string;
  experience: string;
  education: string;
  skills: string;
  certifications: string;
  languages: string;
  print: string;
}

function getHeadings(draft: CvDraft): HeadingsMap {
  return draft.lang === 'ar'
    ? {
        summary: 'الملخص المهني',
        experience: 'الخبرات العملية',
        education: 'التعليم والمؤهلات',
        skills: 'المهارات والكفاءات',
        certifications: 'الشهادات المهنية',
        languages: 'اللغات',
        print: 'طباعة / حفظ PDF',
      }
    : {
        summary: 'Professional Summary',
        experience: 'Professional Experience',
        education: 'Education',
        skills: 'Core Skills & Competencies',
        certifications: 'Certifications',
        languages: 'Languages',
        print: 'Print / Save PDF',
      };
}

export function resolveEffectiveExportTemplate(draft: CvDraft, isPro: boolean): CvTemplateId {
  if (!isPro && !(FREE_LIMITS.freeTemplates as readonly string[]).includes(draft.templateId)) {
    return 'swiss';
  }
  return draft.templateId in CV_TEMPLATES ? draft.templateId : 'swiss';
}

export function getExportSlug(draft: CvDraft): string {
  return (
    draft.fullName
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
      .replace(/^-|-$/g, '') || 'resume'
  );
}

function renderOrderedHtmlSections(draft: CvDraft, h: HeadingsMap, pillTags: boolean): string {
  const style = resolveCvStyle(draft);
  const hidden = new Set(style.hiddenSections);

  const renderSection = (key: CvSectionKey): string => {
    if (hidden.has(key)) return '';

    if (key === 'summary' && draft.summary.trim()) {
      return `<section><h2>${escapeHtml(h.summary)}</h2><p class="summary-p">${escapeHtml(draft.summary)}</p></section>`;
    }

    if (
      key === 'experience' &&
      draft.experiences.some((e) => e.role.trim() || e.bullets.some((b) => b.trim()))
    ) {
      return `<section><h2>${escapeHtml(h.experience)}</h2>${draft.experiences
        .filter((e) => e.role.trim() || e.bullets.some((b) => b.trim()))
        .map(
          (e) => `<div class="exp-item">
        <div class="exp-top">
          <span class="exp-role">${escapeHtml(e.role)}${e.company ? ` — ${escapeHtml(e.company)}` : ''}</span>
          <span class="exp-meta">${escapeHtml(e.period)}${e.location ? ` • ${escapeHtml(e.location)}` : ''}</span>
        </div>
        ${
          e.bullets.filter((b) => b.trim()).length
            ? `<ul>${e.bullets
                .filter((b) => b.trim())
                .map((b) => `<li>${escapeHtml(b)}</li>`)
                .join('')}</ul>`
            : ''
        }
      </div>`
        )
        .join('')}</section>`;
    }

    if (
      key === 'education' &&
      draft.education.some((ed) => ed.degree.trim() || ed.institution.trim())
    ) {
      return `<section><h2>${escapeHtml(h.education)}</h2>${draft.education
        .filter((ed) => ed.degree.trim() || ed.institution.trim())
        .map(
          (ed) => `<div class="exp-top" style="margin-bottom:0.4rem;">
        <strong>${escapeHtml(ed.degree)}${ed.institution ? ` — ${escapeHtml(ed.institution)}` : ''}</strong>
        <span class="exp-meta">${escapeHtml(ed.year)}</span>
      </div>`
        )
        .join('')}</section>`;
    }

    if (key === 'skills' && draft.skills.length) {
      return pillTags
        ? `<section><h2>${escapeHtml(h.skills)}</h2><div class="tags">${draft.skills
            .map((s) => `<span class="tag">${escapeHtml(s)}</span>`)
            .join('')}</div></section>`
        : `<section><h2>${escapeHtml(h.skills)}</h2><p class="skills-line">${draft.skills
            .map((s) => escapeHtml(s))
            .join('  •  ')}</p></section>`;
    }

    if (key === 'certifications' && draft.certifications.length) {
      return `<section><h2>${escapeHtml(h.certifications)}</h2><ul>${draft.certifications
        .map((c) => `<li>${escapeHtml(c)}</li>`)
        .join('')}</ul></section>`;
    }

    if (key === 'languages' && draft.languages.length) {
      return `<section><h2>${escapeHtml(h.languages)}</h2><p class="skills-line">${draft.languages
        .map((l) => escapeHtml(l))
        .join('  •  ')}</p></section>`;
    }

    return '';
  };

  return style.sectionOrder.map(renderSection).join('\n');
}

/**
 * Compiles a CvDraft into a clean, single-file, responsive web resume / portfolio page
 * respecting all custom colors, typography, alignment, density, and template accents.
 */
export function compileWebResumeHtml(draft: CvDraft, isPro: boolean): string {
  const dir = draft.lang === 'ar' ? 'rtl' : 'ltr';
  const tplId = resolveEffectiveExportTemplate(draft, isPro);
  const style = resolveCvStyle(draft, tplId);
  const accent = style.accentColor;
  const headings = getHeadings(draft);

  const linkHref = sanitizeExternalUrl(
    draft.linkedinOrPortfolio.startsWith('http')
      ? draft.linkedinOrPortfolio
      : draft.linkedinOrPortfolio
        ? `https://${draft.linkedinOrPortfolio}`
        : ''
  );

  const fontStack =
    style.fontPreset === 'editorial'
      ? "'Georgia', 'IBM Plex Sans Arabic', serif"
      : style.fontPreset === 'mono'
        ? "'IBM Plex Sans Arabic', 'JetBrains Mono', monospace"
        : "'IBM Plex Sans Arabic', 'Plus Jakarta Sans', system-ui, sans-serif";

  const densityPad =
    style.density === 'compact'
      ? 'clamp(1.2rem, 3vw, 2rem)'
      : style.density === 'airy'
        ? 'clamp(1.8rem, 4.5vw, 3.3rem)'
        : 'clamp(1.5rem, 4vw, 2.75rem)';

  const headingRuleCss =
    tplId === 'nordic'
      ? 'border-bottom: none; border-inline-start: 3.5px solid var(--accent); padding-inline-start: 0.6rem;'
      : 'border-bottom: 1.5px solid #e2e8f0; padding-bottom: 0.35rem;';

  const headerExtraCss =
    tplId === 'bilingual'
      ? 'background: color-mix(in oklab, var(--accent) 8%, #ffffff); padding: 1.25rem; border-radius: 10px; border-bottom: none;'
      : 'border-bottom: 1px solid #e2e8f0; padding-bottom: 1.25rem;';

  const sectionsHtml = renderOrderedHtmlSections(draft, headings, tplId === 'bilingual');

  return `<!doctype html>
<html lang="${draft.lang}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(draft.fullName || 'Resume')} — ${escapeHtml(draft.headline)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root { --accent: ${accent}; }
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      background: #f8fafc;
      color: #0f172a;
      font-family: ${fontStack};
      line-height: ${style.density === 'compact' ? '1.46' : style.density === 'airy' ? '1.7' : '1.58'};
      padding: 2.5rem 1rem;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      ${tplId === 'techmono' ? 'border-inline-start: 5px solid var(--accent);' : 'border-top: 4px solid var(--accent);'}
      border-radius: 12px;
      padding: ${densityPad};
      box-shadow: 0 4px 24px rgba(15, 23, 42, 0.04);
    }
    header {
      ${headerExtraCss}
      margin-bottom: 1.5rem;
      text-align: ${style.headerAlign};
    }
    h1 { margin: 0; font-size: 1.85rem; letter-spacing: -0.02em; }
    .headline { margin: 0.25rem 0 0.75rem; font-size: 1.05rem; color: var(--accent); font-weight: 600; }
    .meta {
      display: flex;
      flex-wrap: wrap;
      justify-content: ${style.headerAlign === 'center' ? 'center' : 'flex-start'};
      gap: 0.5rem 1.2rem;
      font-size: 0.88rem;
      color: #475569;
    }
    .meta a { color: var(--accent); text-decoration: none; }
    section { margin-bottom: ${style.density === 'compact' ? '1.05rem' : '1.45rem'}; }
    h2 {
      font-size: 0.88rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--accent);
      ${headingRuleCss}
      margin: 0 0 0.8rem;
    }
    .summary-p, .skills-line { margin: 0; font-size: 0.94rem; color: #334155; }
    .exp-item { margin-bottom: 1rem; }
    .exp-top { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 0.5rem; }
    .exp-role { font-weight: 700; font-size: 0.98rem; }
    .exp-meta { font-size: 0.84rem; color: #64748b; }
    ul { margin: 0.35rem 0 0; padding-inline-start: 1.25rem; }
    li { margin-bottom: 0.22rem; font-size: 0.92rem; color: #1e293b; }
    .tags { display: flex; flex-wrap: wrap; gap: 0.45rem; }
    .tag { background: #f1f5f9; border: 1px solid #e2e8f0; padding: 0.25rem 0.65rem; border-radius: 6px; font-size: 0.84rem; font-weight: 500; }
    .print-bar { max-width: 820px; margin: 0 auto 1rem; display: flex; justify-content: flex-end; }
    .print-btn { background: #0f172a; color: #fff; border: none; border-radius: 8px; padding: 0.5rem 1rem; font: inherit; font-size: 0.86rem; font-weight: 600; cursor: pointer; }
    .footer-mark { margin-top: 1.6rem; padding-top: 0.6rem; border-top: 1px solid #f1f5f9; text-align: center; font-size: 0.72rem; color: #94a3b8; }
    @media print {
      body { background: #fff; padding: 0; }
      .print-bar { display: none; }
      .sheet { border: none; box-shadow: none; padding: 0; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="print-bar">
    <button type="button" class="print-btn" onclick="window.print()">${escapeHtml(headings.print)}</button>
  </div>
  <main class="sheet">
    <header>
      <h1>${escapeHtml(draft.fullName)}</h1>
      <div class="headline">${escapeHtml(draft.headline)}</div>
      <div class="meta">
        ${draft.email ? `<span>${escapeHtml(draft.email)}</span>` : ''}
        ${draft.phone ? `<span dir="ltr">${escapeHtml(draft.phone)}</span>` : ''}
        ${draft.location ? `<span>${escapeHtml(draft.location)}</span>` : ''}
        ${linkHref ? `<a href="${escapeHtml(linkHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(draft.linkedinOrPortfolio)}</a>` : ''}
      </div>
    </header>
    ${sectionsHtml}
    ${!isPro ? '<div class="footer-mark">ATS-Verified Layout • Built with SeeraScan</div>' : ''}
  </main>
</body>
</html>`;
}

/**
 * Compiles a Microsoft Word / Google Docs compatible `.doc` (UTF-8 Office HTML) document.
 * Preserves clean linear tables/lists, alignment, accent color, and RTL/LTR direction.
 */
export function compileWordDocHtml(draft: CvDraft, isPro: boolean): string {
  const dir = draft.lang === 'ar' ? 'rtl' : 'ltr';
  const tplId = resolveEffectiveExportTemplate(draft, isPro);
  const style = resolveCvStyle(draft, tplId);
  const headings = getHeadings(draft);
  const linkHref = sanitizeExternalUrl(
    draft.linkedinOrPortfolio.startsWith('http')
      ? draft.linkedinOrPortfolio
      : draft.linkedinOrPortfolio
        ? `https://${draft.linkedinOrPortfolio}`
        : ''
  );

  const contact = [
    draft.email ? escapeHtml(draft.email) : '',
    draft.phone ? escapeHtml(draft.phone) : '',
    draft.location ? escapeHtml(draft.location) : '',
    linkHref ? escapeHtml(draft.linkedinOrPortfolio) : '',
  ]
    .filter(Boolean)
    .join('  |  ');

  const sectionsHtml = renderOrderedHtmlSections(draft, headings, false);

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40" lang="${draft.lang}" dir="${dir}">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(draft.fullName || 'Resume')}</title>
<style>
  @page { size: A4; margin: 1.5cm; }
  body { font-family: Calibri, Arial, sans-serif; color: #0f172a; direction: ${dir}; line-height: 1.45; }
  h1 { margin: 0 0 2pt; font-size: 20pt; color: #0f172a; text-align: ${style.headerAlign}; }
  .headline { font-size: 11.5pt; font-weight: bold; color: ${style.accentColor}; margin: 0 0 4pt; text-align: ${style.headerAlign}; }
  .meta { font-size: 9.5pt; color: #475569; margin: 0 0 12pt; border-bottom: 1pt solid #cbd5e1; padding-bottom: 8pt; text-align: ${style.headerAlign}; }
  h2 { font-size: 11pt; color: ${style.accentColor}; border-bottom: 1pt solid #cbd5e1; padding-bottom: 2pt; margin: 12pt 0 5pt; text-transform: uppercase; }
  .exp-top { margin-bottom: 2pt; }
  .exp-role { font-weight: bold; font-size: 10.5pt; }
  .exp-meta { font-size: 9.5pt; color: #64748b; margin-inline-start: 8pt; }
  ul { margin: 2pt 0 6pt; padding-inline-start: 16pt; }
  li, .summary-p, .skills-line { font-size: 10pt; color: #1e293b; margin: 2pt 0; }
  .footer-mark { margin-top: 18pt; font-size: 8pt; color: #94a3b8; text-align: center; }
</style>
</head>
<body>
  <h1>${escapeHtml(draft.fullName)}</h1>
  <div class="headline">${escapeHtml(draft.headline)}</div>
  ${contact ? `<div class="meta">${contact}</div>` : ''}
  ${sectionsHtml}
  ${!isPro ? '<div class="footer-mark">ATS-Verified Layout • Built with SeeraScan</div>' : ''}
</body>
</html>`;
}

export function compilePlainTextResume(draft: CvDraft): string {
  return serializeDraftToAtsText(draft);
}

export function compileMarkdownResume(draft: CvDraft): string {
  const style = resolveCvStyle(draft);
  const hidden = new Set(style.hiddenSections);
  const h = getHeadings(draft);
  const out: string[] = [`# ${draft.fullName.trim() || 'Full Name'}`];
  if (draft.headline.trim()) out.push(`**${draft.headline.trim()}**`);
  const contact = [draft.email, draft.phone, draft.location, draft.linkedinOrPortfolio]
    .map((x) => x.trim())
    .filter(Boolean);
  if (contact.length) out.push(contact.join(' • '));

  for (const key of style.sectionOrder) {
    if (hidden.has(key)) continue;
    if (key === 'summary' && draft.summary.trim()) {
      out.push('', `## ${h.summary}`, draft.summary.trim());
    } else if (key === 'experience' && draft.experiences.some((e) => e.role.trim() || e.bullets.some((b) => b.trim()))) {
      out.push('', `## ${h.experience}`);
      for (const exp of draft.experiences) {
        if (!exp.role.trim() && !exp.bullets.some((b) => b.trim())) continue;
        out.push(`### ${exp.role}${exp.company ? ` — ${exp.company}` : ''}`);
        if (exp.period || exp.location) {
          out.push(`*${[exp.period, exp.location].filter(Boolean).join(' • ')}*`);
        }
        for (const b of exp.bullets) {
          if (b.trim()) out.push(`- ${b.trim()}`);
        }
      }
    } else if (key === 'skills' && draft.skills.length) {
      out.push('', `## ${h.skills}`, draft.skills.join(' • '));
    } else if (key === 'education' && draft.education.some((ed) => ed.degree.trim())) {
      out.push('', `## ${h.education}`);
      for (const ed of draft.education) {
        if (!ed.degree.trim()) continue;
        out.push(`- **${ed.degree}**${ed.institution ? ` — ${ed.institution}` : ''}${ed.year ? ` (${ed.year})` : ''}`);
      }
    } else if (key === 'certifications' && draft.certifications.length) {
      out.push('', `## ${h.certifications}`, ...draft.certifications.map((c) => `- ${c}`));
    } else if (key === 'languages' && draft.languages.length) {
      out.push('', `## ${h.languages}`, draft.languages.join(' • '));
    }
  }

  return out.join('\n');
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
