import { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  Printer,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useDialogLightDismiss } from '../../lib/dialogUtils';
import { tBi } from '../../lib/i18n';
import type {
  DraftVerificationReport,
  ExportFormatId,
  UiLang,
} from '../../types/cv';
import { ProgressRing } from '../ProgressRing';

interface PreExportAuditModalProps {
  open: boolean;
  lang: UiLang;
  pendingFormat: ExportFormatId | null;
  report: DraftVerificationReport;
  onClose: () => void;
  onJumpToTab: (tab: 'info' | 'exp' | 'edu' | 'design') => void;
  onConfirmExport: (format: ExportFormatId) => void;
}

const FORMAT_LABELS: Record<ExportFormatId, { ar: string; en: string }> = {
  pdf: { ar: 'PDF نصي متوافق ATS', en: 'Clean ATS Vector PDF' },
  doc: { ar: 'مستند Word (.doc)', en: 'Word Document (.doc)' },
  html: { ar: 'صفحة ويب شخصية (HTML)', en: 'Web Resume Page (HTML)' },
  txt: { ar: 'نص عادي للنماذج (TXT)', en: 'ATS Plain Text (TXT)' },
  md: { ar: 'ملف Markdown (.md)', en: 'Markdown Resume (.md)' },
  json: { ar: 'نسخة احتياطية JSON', en: 'Backup JSON' },
};

export function PreExportAuditModal({
  open,
  lang,
  pendingFormat,
  report,
  onClose,
  onJumpToTab,
  onConfirmExport,
}: PreExportAuditModalProps) {
  const dlgRef = useRef<HTMLDialogElement>(null);
  useDialogLightDismiss(dlgRef, onClose);

  useEffect(() => {
    const dlg = dlgRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  const activeFormat: ExportFormatId = pendingFormat ?? 'pdf';
  const formatLabel = FORMAT_LABELS[activeFormat];

  const verdictAr =
    report.blockerCount > 0
      ? `تم رصد ${report.blockerCount} نواقص أساسية يُفضّل إكمالها قبل التصدير`
      : report.warningCount > 0
        ? `جاهزة للتصدير مع ${report.warningCount} نصائح لرفع القبول`
        : 'ممتاز! السيرة متكاملة وجاهزة 100% لأنظمة التوظيف';

  const verdictEn =
    report.blockerCount > 0
      ? `${report.blockerCount} essential items should be completed before exporting`
      : report.warningCount > 0
        ? `Ready to export with ${report.warningCount} optimization tips`
        : 'Excellent! Complete and 100% ATS-verified for submission';

  return (
    <dialog ref={dlgRef} closedby="any" aria-labelledby="audit-dlg-title">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1rem 1.35rem',
          borderBottom: '1px solid var(--border)',
          position: 'sticky',
          top: 0,
          background: 'var(--surface)',
          zIndex: 2,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <ShieldCheck size={19} color="var(--accent)" aria-hidden="true" />
          <h1 id="audit-dlg-title" style={{ margin: 0, fontSize: '1.08rem' }}>
            {tBi(lang, 'التحقق والتقييم الشامل قبل التصدير', 'Pre-Export Verification & Grading')}
          </h1>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-subtle"
          onClick={onClose}
          aria-label={tBi(lang, 'إغلاق', 'Close')}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div style={{ padding: '1.35rem', display: 'grid', gap: '1.1rem' }}>
        {/* Score Header Card */}
        <div
          className="card-subtle"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <ProgressRing
              value={report.score}
              size={92}
              label={tBi(lang, 'نتيجة جاهزية السيرة', 'Resume readiness score')}
            />
            <div style={{ display: 'grid', gap: '0.28rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '1rem' }}>
                  {tBi(lang, `التقدير العام: ${report.grade}`, `Grade: ${report.grade}`)}
                </strong>
                <span
                  className={`pill ${
                    report.readyToExport
                      ? 'pill-pass'
                      : report.blockerCount > 0
                        ? 'pill-fail'
                        : 'pill-warn'
                  }`}
                >
                  {report.readyToExport
                    ? tBi(lang, 'معتمد للتقديم', 'Verified Ready')
                    : tBi(lang, 'توجد ملاحظات', 'Needs Attention')}
                </span>
              </div>
              <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                {tBi(lang, verdictAr, verdictEn)}
              </span>
              <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                {tBi(
                  lang,
                  `توافق ATS البنيوي: ${report.atsScore}/100 • إجمالي الكلمات: ${report.wordCount}`,
                  `ATS Parse Score: ${report.atsScore}/100 • Word Count: ${report.wordCount}`
                )}
              </span>
            </div>
          </div>

          <span className="pill pill-neutral">
            {tBi(lang, `الصيغة: ${formatLabel.ar}`, `Format: ${formatLabel.en}`)}
          </span>
        </div>

        {/* Checklist Items */}
        <div style={{ display: 'grid', gap: '0.55rem' }}>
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
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                  padding: '0.75rem 0.9rem',
                }}
              >
                <div style={{ display: 'grid', gap: '0.2rem', flex: 1, minWidth: 220 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <span className={`pill ${pillCls}`}>
                      <Icon size={12} aria-hidden="true" />
                      {chk.status === 'pass'
                        ? tBi(lang, 'ممتاز', 'Pass')
                        : chk.status === 'warn'
                          ? tBi(lang, 'تحسين', 'Tip')
                          : tBi(lang, 'ناقص', 'Fix')}
                    </span>
                    <strong style={{ fontSize: '0.88rem' }}>
                      {tBi(lang, chk.titleAr, chk.titleEn)}
                    </strong>
                  </div>
                  <span style={{ fontSize: '0.81rem', color: 'var(--muted)' }}>
                    {tBi(lang, chk.detailAr, chk.detailEn)}
                  </span>
                </div>

                {chk.status !== 'pass' && chk.fixTab && (
                  <button
                    type="button"
                    className="btn btn-sm btn-subtle"
                    onClick={() => {
                      onJumpToTab(chk.fixTab!);
                      onClose();
                    }}
                  >
                    <span>{tBi(lang, 'إصلاح', 'Fix')}</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Raw Linear ATS Text Preview Accordion */}
        <details className="sg-accordion">
          <summary>
            {tBi(
              lang,
              'معاينة النص الخطي الذي ستقرأه أنظمة الـ ATS بعد التصدير',
              'Preview raw linear ATS text before download'
            )}
          </summary>
          <div className="sg-accordion-body">
            <pre className="raw-stream-box" style={{ maxHeight: 180, margin: 0 }}>
              {report.rawAtsText}
            </pre>
          </div>
        </details>

        {/* Actions */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.6rem',
            flexWrap: 'wrap',
            paddingTop: '0.4rem',
            borderTop: '1px solid var(--border)',
          }}
        >
          <button type="button" className="btn btn-subtle" onClick={onClose}>
            {tBi(lang, 'العودة لتعديل السيرة', 'Back to Edit Resume')}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            autoFocus
            onClick={() => onConfirmExport(activeFormat)}
          >
            {activeFormat === 'pdf' ? (
              <Printer size={15} aria-hidden="true" />
            ) : (
              <Download size={15} aria-hidden="true" />
            )}
            <span>
              {tBi(
                lang,
                report.blockerCount > 0
                  ? `متابعة وتصدير (${formatLabel.ar})`
                  : `تأكيد وتصدير الآن (${formatLabel.ar})`,
                report.blockerCount > 0
                  ? `Export Anyway (${formatLabel.en})`
                  : `Confirm & Export (${formatLabel.en})`
              )}
            </span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
