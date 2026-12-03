import { escapeHtml, sanitizeExternalUrl } from './sanitize';
import { CV_TEMPLATES } from './cvStorage';
import type { CvDraft } from '../types/cv';

/**
 * Compiles a CvDraft into a clean, single-file, responsive web resume / portfolio page
 * that job seekers can upload directly to GitHub Pages or share with recruiters.
 */
export function compileWebResumeHtml(draft: CvDraft, isPro: boolean): string {
  const dir = draft.lang === 'ar' ? 'rtl' : 'ltr';
  const tpl = CV_TEMPLATES[draft.templateId] ?? CV_TEMPLATES.swiss;
  const accent = isPro ? tpl.accentHex : '#0F172A';
  const linkHref = sanitizeExternalUrl(
    draft.linkedinOrPortfolio.startsWith('http')
      ? draft.linkedinOrPortfolio
      : draft.linkedinOrPortfolio
        ? `https://${draft.linkedinOrPortfolio}`
        : ''
  );

  const headings =
    draft.lang === 'ar'
      ? {
          summary: 'الملخص المهني',
          experience: 'الخبرات العملية',
          education: 'التعليم',
          skills: 'المهارات',
          certs: 'الشهادات',
          langs: 'اللغات',
          print: 'طباعة / حفظ PDF',
        }
      : {
          summary: 'Professional Summary',
          experience: 'Work Experience',
          education: 'Education',
          skills: 'Core Skills',
          certs: 'Certifications',
          langs: 'Languages',
          print: 'Print / Save PDF',
        };

  return `<!doctype html>
<html lang="${draft.lang}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(draft.fullName)} — ${escapeHtml(draft.headline)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root { --accent: ${accent}; }
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      background: #f8fafc;
      color: #0f172a;
      font-family: 'IBM Plex Sans Arabic', 'Plus Jakarta Sans', system-ui, sans-serif;
      line-height: 1.6;
      padding: 2.5rem 1rem;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-top: 4px solid var(--accent);
      border-radius: 12px;
      padding: clamp(1.5rem, 4vw, 3rem);
      box-shadow: 0 4px 24px rgba(15, 23, 42, 0.04);
    }
    header { border-bottom: 1px solid #e2e8f0; padding-bottom: 1.25rem; margin-bottom: 1.5rem; }
    h1 { margin: 0; font-size: 1.85rem; letter-spacing: -0.02em; }
    .headline { margin: 0.25rem 0 0.75rem; font-size: 1.05rem; color: var(--accent); font-weight: 600; }
    .meta { display: flex; flex-wrap: wrap; gap: 0.65rem 1.25rem; font-size: 0.88rem; color: #475569; }
    .meta a { color: var(--accent); text-decoration: none; }
    section { margin-bottom: 1.5rem; }
    h2 {
      font-size: 0.9rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--accent);
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 0.35rem;
      margin: 0 0 0.85rem;
    }
    .exp-item { margin-bottom: 1.1rem; }
    .exp-top { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 0.5rem; }
    .exp-role { font-weight: 700; font-size: 1rem; }
    .exp-meta { font-size: 0.86rem; color: #64748b; }
    ul { margin: 0.4rem 0 0; padding-inline-start: 1.25rem; }
    li { margin-bottom: 0.25rem; font-size: 0.94rem; color: #1e293b; }
    .tags { display: flex; flex-wrap: wrap; gap: 0.45rem; }
    .tag { background: #f1f5f9; border: 1px solid #e2e8f0; padding: 0.25rem 0.65rem; border-radius: 6px; font-size: 0.84rem; font-weight: 500; }
    .print-bar { max-width: 820px; margin: 0 auto 1rem; display: flex; justify-content: flex-end; }
    .print-btn { background: #0f172a; color: #fff; border: none; border-radius: 8px; padding: 0.5rem 1rem; font: inherit; font-size: 0.86rem; font-weight: 600; cursor: pointer; }
    @media print {
      body { background: #fff; padding: 0; }
      .print-bar { display: none; }
      .sheet { border: none; border-top: 3px solid var(--accent); box-shadow: none; padding: 0; border-radius: 0; }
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

    ${
      draft.summary
        ? `<section><h2>${escapeHtml(headings.summary)}</h2><p style="margin:0;color:#334155;">${escapeHtml(draft.summary)}</p></section>`
        : ''
    }

    ${
      draft.experiences.length
        ? `<section><h2>${escapeHtml(headings.experience)}</h2>${draft.experiences
            .map(
              (e) => `<div class="exp-item">
          <div class="exp-top">
            <span class="exp-role">${escapeHtml(e.role)} — ${escapeHtml(e.company)}</span>
            <span class="exp-meta">${escapeHtml(e.period)}${e.location ? ` • ${escapeHtml(e.location)}` : ''}</span>
          </div>
          ${e.bullets.length ? `<ul>${e.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
        </div>`
            )
            .join('')}</section>`
        : ''
    }

    ${
      draft.education.length
        ? `<section><h2>${escapeHtml(headings.education)}</h2>${draft.education
            .map(
              (ed) => `<div class="exp-top" style="margin-bottom:0.4rem;">
          <strong>${escapeHtml(ed.degree)} — ${escapeHtml(ed.institution)}</strong>
          <span class="exp-meta">${escapeHtml(ed.year)}</span>
        </div>`
            )
            .join('')}</section>`
        : ''
    }

    ${
      draft.skills.length
        ? `<section><h2>${escapeHtml(headings.skills)}</h2><div class="tags">${draft.skills
            .map((s) => `<span class="tag">${escapeHtml(s)}</span>`)
            .join('')}</div></section>`
        : ''
    }

    ${
      draft.certifications.length
        ? `<section><h2>${escapeHtml(headings.certs)}</h2><ul>${draft.certifications
            .map((c) => `<li>${escapeHtml(c)}</li>`)
            .join('')}</ul></section>`
        : ''
    }

    ${
      draft.languages.length
        ? `<section><h2>${escapeHtml(headings.langs)}</h2><div class="tags">${draft.languages
            .map((l) => `<span class="tag">${escapeHtml(l)}</span>`)
            .join('')}</div></section>`
        : ''
    }
  </main>
</body>
</html>`;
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
