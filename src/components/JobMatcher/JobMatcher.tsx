import { useMemo, useState } from 'react';
import { Check, Lock, Plus, Sparkles } from 'lucide-react';
import { FREE_LIMITS } from '../../lib/cryptoLicense';
import { tBi } from '../../lib/i18n';
import { matchResumeToJob } from '../../lib/keywordMatcher';
import type { CvDraft, UiLang, XRayReport } from '../../types/cv';
import { ProgressRing } from '../ProgressRing';

interface JobMatcherProps {
  lang: UiLang;
  report: XRayReport | null;
  activeDraft: CvDraft;
  isPro: boolean;
  onAddSkillsToDraft: (skills: string[]) => void;
  onOpenUpgrade: () => void;
}

const SAMPLE_JOB_AR = `نبحث عن مدير منتجات وعمليات (Product & Operations Manager) بخبرة في:
تحليل البيانات باستخدام SQL و Power BI، أتمتة العمليات التشغيلية، إدارة المشاريع Agile و Jira، تخطيط مؤشرات الأداء KPIs، وقيادة الفرق متعددة التخصصات لرفع معدل نمو العملاء.`;

const SAMPLE_JOB_EN = `We are seeking a Senior Product & Operations Manager with proven experience in SQL, Power BI, Data Analysis, Agile delivery, Stakeholder Alignment, Jira, and Process Automation to scale SaaS onboarding conversion and KPI reporting.`;

export function JobMatcher({
  lang,
  report,
  activeDraft,
  isPro,
  onAddSkillsToDraft,
  onOpenUpgrade,
}: JobMatcherProps) {
  const [sourceMode, setSourceMode] = useState<'draft' | 'pdf'>(
    report ? 'pdf' : 'draft'
  );
  const [jobText, setJobText] = useState(() =>
    lang === 'ar' ? SAMPLE_JOB_AR : SAMPLE_JOB_EN
  );
  const [addedMsg, setAddedMsg] = useState('');

  const resumeSourceText = useMemo(() => {
    if (sourceMode === 'pdf' && report?.rawText) {
      return report.rawText;
    }
    return [
      activeDraft.fullName,
      activeDraft.headline,
      activeDraft.summary,
      activeDraft.skills.join(' '),
      activeDraft.experiences.map((e) => `${e.role} ${e.company} ${e.bullets.join(' ')}`).join(' '),
      activeDraft.certifications.join(' '),
    ].join('\n');
  }, [sourceMode, report, activeDraft]);

  const result = useMemo(
    () => matchResumeToJob(resumeSourceText, jobText),
    [resumeSourceText, jobText]
  );

  const visibleMissing = isPro
    ? result.missing
    : result.missing.slice(0, FREE_LIMITS.freeKeywordCap);
  const hiddenMissingCount = Math.max(0, result.missing.length - visibleMissing.length);

  function handleInjectKeywords() {
    if (!isPro) {
      onOpenUpgrade();
      return;
    }
    if (result.missing.length === 0) return;
    onAddSkillsToDraft(result.missing.slice(0, 8));
    setAddedMsg(
      tBi(
        lang,
        'تمت إضافة الكلمات المفتاحية الناقصة إلى مهاراتك في المنشئ!',
        'Added missing keywords to your CV Studio skills!'
      )
    );
    setTimeout(() => setAddedMsg(''), 2500);
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem', paddingTop: '1.25rem', paddingBottom: '3.5rem' }}>
      <div className="card form-grid">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              {tBi(lang, 'مطابقة السيرة الذاتية مع وصف الوظيفة (Keyword Match)', 'Job Description Keyword Matcher')}
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--muted)' }}>
              {tBi(
                lang,
                'الصق نص إعلان الوظيفة لنحسب لك نسبة التطابق والكلمات المفتاحية التي يبحث عنها نظام الـ ATS.',
                'Paste any Arabic or English job posting to compute keyword alignment and uncover missing skills.'
              )}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${sourceMode === 'draft' ? 'btn-primary' : 'btn-subtle'}`}
              onClick={() => setSourceMode('draft')}
            >
              {tBi(lang, 'مقارنة بسيرتي في المنشئ', 'Compare CV Studio Draft')}
            </button>
            {report && (
              <button
                type="button"
                className={`btn btn-sm ${sourceMode === 'pdf' ? 'btn-primary' : 'btn-subtle'}`}
                onClick={() => setSourceMode('pdf')}
              >
                {tBi(lang, `ملف PDF (${report.fileName})`, `Scanned PDF (${report.fileName})`)}
              </button>
            )}
          </div>
        </div>

        <div className="field">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label htmlFor="jd-input">{tBi(lang, 'وصف الوظيفة المطلوب التقديم لها', 'Target Job Description')}</label>
            <button
              type="button"
              className="btn btn-sm btn-subtle"
              onClick={() => setJobText(lang === 'ar' ? SAMPLE_JOB_AR : SAMPLE_JOB_EN)}
            >
              {tBi(lang, 'إدراج وصف تجريبي', 'Load Sample JD')}
            </button>
          </div>
          <textarea
            id="jd-input"
            dir="auto"
            rows={5}
            value={jobText}
            onChange={(e) => setJobText(e.target.value)}
            placeholder={tBi(lang, 'الصق إعلان الوظيفة هنا...', 'Paste the job posting text here...')}
          />
        </div>
      </div>

      {/* Match Breakdown */}
      <div className="xray-grid">
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
          <ProgressRing
            value={result.matchPercent}
            label={tBi(lang, 'نسبة مطابقة الكلمات المفتاحية', 'Job Keyword Match')}
          />
          <div style={{ display: 'grid', gap: '0.3rem', flex: 1 }}>
            <strong style={{ fontSize: '1.05rem' }}>
              {tBi(
                lang,
                `تطابق ${result.matched.length} من أصل ${result.totalJobKeywords} كلمة مفتاحية`,
                `Matched ${result.matched.length} of ${result.totalJobKeywords} extracted keywords`
              )}
            </strong>
            <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
              {result.matchPercent >= 70
                ? tBi(lang, 'تطابق ممتاز مع متطلبات الوظيفة.', 'Strong alignment with target job requirements.')
                : tBi(lang, 'أضف المهارات المفقودة ذات الصلة في الملخص أو الخبرات لرفع فرصة القبول.', 'Incorporate relevant missing keywords naturally into your summary or bullet points.')}
            </span>
          </div>
        </div>

        <div className="card form-grid">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <strong style={{ fontSize: '0.96rem' }}>
              {tBi(lang, `كلمات مفقودة من سيرتك (${result.missing.length})`, `Missing Keywords (${result.missing.length})`)}
            </strong>
            {result.missing.length > 0 && (
              <button type="button" className="btn btn-sm btn-accent" onClick={handleInjectKeywords}>
                {isPro ? <Plus size={14} /> : <Lock size={14} />}
                <span>{tBi(lang, 'أضفها إلى مهاراتي', 'Add to CV Skills')}</span>
              </button>
            )}
          </div>

          {addedMsg && <span className="pill pill-pass">{addedMsg}</span>}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            {visibleMissing.map((kw) => (
              <span key={kw} className="pill pill-warn">
                {kw}
              </span>
            ))}
            {result.missing.length === 0 && (
              <span className="pill pill-pass">
                <Check size={13} />
                {tBi(lang, 'لا توجد كلمات مفقودة!', 'All detected keywords matched!')}
              </span>
            )}
          </div>

          {hiddenMissingCount > 0 && (
            <div className="card-subtle" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                {tBi(
                  lang,
                  `يوجد ${hiddenMissingCount} كلمات إضافية مخفية في الخطة المجانية.`,
                  `${hiddenMissingCount} more missing keywords available in Pro.`
                )}
              </span>
              <button type="button" className="btn btn-sm btn-primary" onClick={onOpenUpgrade}>
                <Sparkles size={13} />
                <span>{tBi(lang, 'افتح القائمة الكاملة', 'Unlock All')}</span>
              </button>
            </div>
          )}

          {result.matched.length > 0 && (
            <div style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--border)' }}>
              <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.4rem' }}>
                {tBi(lang, `الكلمات المطابقة (${result.matched.length}):`, `Matched Keywords (${result.matched.length}):`)}
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {result.matched.map((kw) => (
                  <span key={kw} className="pill pill-pass">
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
