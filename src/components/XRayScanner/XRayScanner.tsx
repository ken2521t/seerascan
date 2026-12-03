import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileText,
  Lock,
  ScanSearch,
  Target,
  Upload,
  XCircle,
} from 'lucide-react';
import { tBi } from '../../lib/i18n';
import {
  PdfScanError,
  runBrokenCanvaDemo,
  runCleanAtsDemo,
  scanPdfFile,
  warmupPdfEngine,
} from '../../lib/pdfXray';
import type { UiLang, XRayReport } from '../../types/cv';
import { ProgressRing } from '../ProgressRing';

interface XRayScannerProps {
  lang: UiLang;
  report: XRayReport | null;
  onReportReady: (report: XRayReport) => void;
  onRepairInStudio: (report: XRayReport) => void;
  onOpenMatcher: () => void;
}

export function XRayScanner({
  lang,
  report,
  onReportReady,
  onRepairInStudio,
  onOpenMatcher,
}: XRayScannerProps) {
  const [dragging, setDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const t = window.setTimeout(() => warmupPdfEngine(), 250);
    return () => window.clearTimeout(t);
  }, []);

  async function processFile(file: File) {
    if (
      file.type !== 'application/pdf' &&
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      setErrorMsg(
        tBi(lang, 'يرجى اختيار ملف PDF صالح.', 'Please select a valid PDF file.')
      );
      return;
    }
    setErrorMsg('');
    setScanning(true);
    try {
      const result = await scanPdfFile(file);
      onReportReady(result);
    } catch (err) {
      console.error('SeeraScan PDF parse error:', err);
      if (err instanceof PdfScanError && err.code === 'PASSWORD_REQUIRED') {
        setErrorMsg(
          tBi(
            lang,
            'هذا الملف محمي بكلمة مرور — يرجى فك قفله أو تجربة نسخة غير محمية.',
            'This PDF is password-protected. Please unlock it first.'
          )
        );
      } else if (err instanceof PdfScanError && err.code === 'NETWORK_ENGINE') {
        setErrorMsg(
          tBi(
            lang,
            'تعذر تحميل محرك فحص الـ PDF من الخادم (تأكد من الاتصال أو أن خادم المعاينة يعمل ثم أعد تحديث الصفحة).',
            'Could not load the PDF parser engine from the server (check connection or refresh the page).'
          )
        );
      } else {
        const detail = err instanceof Error && err.message ? ` (${err.message.slice(0, 90)})` : '';
        setErrorMsg(
          tBi(
            lang,
            `تعذر تحليل هذا الملف${detail}`,
            `Could not parse this PDF file${detail}`
          )
        );
      }
    } finally {
      setScanning(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  }

  return (
    <div style={{ display: 'grid', gap: '1.75rem', paddingBottom: '3.5rem' }}>
      {/* Serene Editorial Hero */}
      <section className="hero-section">
        <span className="pill pill-neutral">
          <Lock size={13} aria-hidden="true" />
          {tBi(
            lang,
            'فحص محلي 100% داخل متصفحك — ملفك لا يُرفع لأي سيرفر',
            '100% Local Browser Parsing — Your Resume Never Leaves Your Device'
          )}
        </span>

        <h1>
          {tBi(
            lang,
            'شاهد كيف يقرأ روبوت التوظيف (ATS) سيرتك الذاتية… قبل أن يرفضها',
            'See What Hiring Bots Actually Extract From Your PDF Resume'
          )}
        </h1>

        <p>
          {tBi(
            lang,
            'معظم تصاميم السير الذاتية الجاهزة تبدو جميلة للعين، لكن أنظمة التوظيف تقرأها كصفحة فارغة أو أعمدة متداخلة. افحص ملفك بالأشعة السينية مجاناً أو ابنِ نسخة نظيفة مقروءة 100%.',
            'Visually styled PDFs often extract as scrambled columns, broken icons, or blank pages inside ATS software. Inspect your PDF raw text layer in seconds and convert it into an executive ATS-ready resume.'
          )}
        </p>

        {/* Clean Dropzone */}
        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: 'var(--surface-alt)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--accent)',
            }}
          >
            <Upload size={22} aria-hidden="true" />
          </div>

          <div>
            <strong style={{ display: 'block', fontSize: '1.02rem' }}>
              {scanning
                ? tBi(lang, 'جارٍ فحص طبقات الـ PDF...', 'Inspecting PDF text layers...')
                : tBi(
                    lang,
                    'اسحب ملف سيرتك الذاتية PDF هنا أو اختره من جهازك',
                    'Drop your PDF resume here, or browse from your device'
                  )}
            </strong>
            <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
              {tBi(
                lang,
                'يدعم السير العربية والإنجليزية • تحليل فوري للنص والأعمدة والترميز',
                'Supports Arabic & English CVs • Instant text, column & encoding audit'
              )}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
              <ScanSearch size={16} aria-hidden="true" />
              <span>{tBi(lang, 'اختيار ملف PDF للفحص', 'Choose PDF File')}</span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void processFile(f);
                }}
              />
            </label>

            <button
              type="button"
              className="btn btn-subtle"
              onClick={() => onReportReady(runBrokenCanvaDemo(lang))}
            >
              {tBi(lang, 'جرّب عينة Canva مكسورة', 'Try Broken Canva Sample')}
            </button>

            <button
              type="button"
              className="btn btn-subtle"
              onClick={() => onReportReady(runCleanAtsDemo(lang))}
            >
              {tBi(lang, 'جرّب عينة ATS مثالية', 'Try Clean ATS Sample')}
            </button>
          </div>

          {errorMsg && (
            <span className="pill pill-fail" role="alert">
              {errorMsg}
            </span>
          )}
        </div>
      </section>

      {/* X-Ray Diagnostic Results */}
      {report && (
        <section style={{ display: 'grid', gap: '1.25rem' }} aria-live="polite">
          {/* Score Overview Card */}
          <div
            className="card"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1.5rem',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
              <ProgressRing
                value={report.score}
                label={tBi(lang, 'نتيجة توافق السيرة مع ATS', 'ATS Compatibility Score')}
              />
              <div style={{ display: 'grid', gap: '0.3rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <h2 style={{ margin: 0, fontSize: '1.22rem' }}>{report.fileName}</h2>
                  <span
                    className={`pill ${
                      report.score >= 75
                        ? 'pill-pass'
                        : report.score >= 50
                          ? 'pill-warn'
                          : 'pill-fail'
                    }`}
                  >
                    {report.score >= 75
                      ? tBi(lang, 'جاهز لأنظمة التوظيف', 'ATS-Ready')
                      : report.score >= 50
                        ? tBi(lang, 'يحتاج تحسينات', 'Needs Tuning')
                        : tBi(lang, 'خطر الرفض الآلي مرتفع', 'High Rejection Risk')}
                  </span>
                </div>
                <span style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                  {report.wordCount} {tBi(lang, 'كلمة مستخرجة', 'words extracted')} •{' '}
                  {report.pageCount} {tBi(lang, 'صفحة', 'pages')} •{' '}
                  <span dir="ltr">{report.fileSizeKb} KB</span>
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-subtle" onClick={onOpenMatcher}>
                <Target size={15} />
                <span>{tBi(lang, 'مطابقة مع وصف وظيفة', 'Match With Job Description')}</span>
              </button>
              <button
                type="button"
                className="btn btn-accent"
                onClick={() => onRepairInStudio(report)}
              >
                <span>{tBi(lang, 'إصلاح السيرة في المنشئ النظيف', 'Repair in Clean CV Studio')}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          {/* Side-by-Side Visual vs Bot Raw Text X-Ray */}
          <div className="xray-grid">
            <div className="card" style={{ display: 'grid', gap: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Eye size={17} color="var(--accent)" />
                <h3 style={{ margin: 0, fontSize: '1rem' }}>
                  {tBi(lang, '١. ما تراه عيناك (المظهر البصري للملف)', '1. Human View (Visual Page 1)')}
                </h3>
              </div>
              {report.previewDataUrl ? (
                <img
                  src={report.previewDataUrl}
                  alt={tBi(lang, 'معاينة الصفحة الأولى من PDF', 'PDF Page 1 preview')}
                  style={{
                    width: '100%',
                    maxHeight: 460,
                    objectFit: 'contain',
                    background: 'var(--surface-alt)',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                  }}
                />
              ) : (
                <div className="card-subtle" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--muted)' }}>
                  {tBi(lang, 'لم يتوفر معاينة بصرية للصفحة.', 'No visual page preview generated.')}
                </div>
              )}
            </div>

            <div className="card" style={{ display: 'grid', gap: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={17} color="var(--accent)" />
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>
                    {tBi(lang, '٢. ما يقرأه روبوت الـ ATS فعلياً (النص الخام)', '2. Bot View (Raw Extracted Text Stream)')}
                  </h3>
                </div>
                <span className="pill pill-neutral mono" dir="ltr">
                  {report.charCount} chars
                </span>
              </div>
              <div className="raw-stream-box">
                {report.rawText ||
                  tBi(
                    lang,
                    '[فارغ تماماً — لم يتمكن النظام من استخراج أي حرف من هذا الملف!]',
                    '[EMPTY — Zero extractable characters detected in this PDF!]'
                  )}
              </div>
            </div>
          </div>

          {/* 7-Point Deterministic Diagnostic Breakdown */}
          <div className="card" style={{ display: 'grid', gap: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
              {tBi(lang, 'تقرير الفحص التفصيلي (7 معايير قياسية)', '7-Point Technical Audit')}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '0.85rem' }}>
              {report.checks.map((chk) => {
                const Icon =
                  chk.status === 'pass'
                    ? CheckCircle2
                    : chk.status === 'warn'
                      ? AlertTriangle
                      : XCircle;
                const pillCls =
                  chk.status === 'pass'
                    ? 'pill-pass'
                    : chk.status === 'warn'
                      ? 'pill-warn'
                      : 'pill-fail';
                return (
                  <div
                    key={chk.id}
                    className="card-subtle"
                    style={{ display: 'grid', gap: '0.45rem', alignContent: 'start' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '0.9rem' }}>
                        {tBi(lang, chk.titleAr, chk.titleEn)}
                      </strong>
                      <span className={`pill ${pillCls} mono`} dir="ltr">
                        <Icon size={13} aria-hidden="true" />
                        {chk.points}/{chk.maxPoints}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--muted)' }}>
                      {tBi(lang, chk.detailAr, chk.detailEn)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
