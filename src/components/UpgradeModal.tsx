import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Coins,
  Copy,
  CreditCard,
  KeyRound,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { isPlaceholderValue, MONETIZATION } from '../config/monetization';
import { activateLicenseToken, clearSavedLicense } from '../lib/cryptoLicense';
import { useDialogLightDismiss } from '../lib/dialogUtils';
import { tBi } from '../lib/i18n';
import type { LicenseRecord, UiLang } from '../types/cv';

type PayTab = 'paypal' | 'crypto' | 'whatsapp';
type PlanChoice = 'PRO' | 'COACH';

interface UpgradeModalProps {
  open: boolean;
  lang: UiLang;
  license: LicenseRecord | null;
  onClose: () => void;
  onLicenseChanged: (record: LicenseRecord | null) => void;
}

export function UpgradeModal({
  open,
  lang,
  license,
  onClose,
  onLicenseChanged,
}: UpgradeModalProps) {
  const dlgRef = useRef<HTMLDialogElement>(null);
  useDialogLightDismiss(dlgRef, onClose);

  const [plan, setPlan] = useState<PlanChoice>('PRO');
  const [payTab, setPayTab] = useState<PayTab>('paypal');
  const [cryptoNet, setCryptoNet] = useState<'usdtTrc20' | 'usdtBep20' | 'ton' | 'btc'>('usdtTrc20');
  const [cryptoQrUrl, setCryptoQrUrl] = useState('');
  const [copiedAddr, setCopiedAddr] = useState(false);

  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState('');
  const [keySuccess, setKeySuccess] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const dlg = dlgRef.current;
    if (!dlg) return;
    if (open) {
      setKeyError('');
      setKeySuccess('');
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  const activeWalletAddr = MONETIZATION.cryptoWallets[cryptoNet] || '';
  const priceUsd = plan === 'PRO' ? MONETIZATION.proPriceUsd : MONETIZATION.coachPriceUsd;

  useEffect(() => {
    if (!open || payTab !== 'crypto' || !activeWalletAddr) {
      setCryptoQrUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(activeWalletAddr, { width: 140, margin: 1 })
      .then((url) => {
        if (!cancelled) setCryptoQrUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, payTab, activeWalletAddr]);

  async function handleActivate(e: React.FormEvent) {
    e.preventDefault();
    setKeyError('');
    setKeySuccess('');
    setVerifying(true);
    const res = await activateLicenseToken(keyInput);
    setVerifying(false);
    if (!res.ok) {
      setKeyError(
        tBi(
          lang,
          'مفتاح التفعيل غير صالح أو التوقيع الرقمي لا يطابق المفتاح المعتمد.',
          'Invalid license key or signature mismatch.'
        )
      );
      return;
    }
    onLicenseChanged(res.record);
    setKeyInput('');
    setKeySuccess(
      tBi(
        lang,
        `تم تفعيل باقة ${res.record.payload.plan} بنجاح باسم ${res.record.payload.holder}.`,
        `Activated ${res.record.payload.plan} license for ${res.record.payload.holder}.`
      )
    );
  }

  const waUrl = `https://wa.me/${encodeURIComponent(
    MONETIZATION.salesWhatsapp.replace(/[^\d]/g, '')
  )}?text=${encodeURIComponent(
    `مرحباً، أرغب بشراء ترخيص SeeraScan (${plan} - $${priceUsd}).`
  )}`;

  const paypalHref =
    plan === 'PRO' ? MONETIZATION.paypalProUrl : MONETIZATION.paypalCoachUrl;
  const storeHref =
    plan === 'PRO'
      ? MONETIZATION.digitalStoreProUrl
      : MONETIZATION.digitalStoreCoachUrl;

  return (
    <dialog ref={dlgRef} closedby="any" aria-labelledby="upg-title">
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Sparkles size={18} color="var(--accent)" />
          <h1 id="upg-title" style={{ margin: 0, fontSize: '1.08rem' }}>
            {tBi(lang, 'الترقية مدى الحياة (دفعة واحدة بدون اشتراك)', 'Lifetime Pro Upgrade (One-Time)')}
          </h1>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-subtle"
          onClick={onClose}
          aria-label={tBi(lang, 'إغلاق', 'Close')}
        >
          <X size={16} />
        </button>
      </div>

      <div style={{ padding: '1.35rem', display: 'grid', gap: '1.1rem' }}>
        {license && (
          <div className="card-subtle" style={{ borderColor: 'var(--accent)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={17} color="var(--accent)" />
              <strong style={{ fontSize: '0.9rem' }}>
                {tBi(
                  lang,
                  `الباقة مفعلة: ${license.payload.plan} (${license.payload.holder})`,
                  `Active Plan: ${license.payload.plan} (${license.payload.holder})`
                )}
              </strong>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => {
                clearSavedLicense();
                onLicenseChanged(null);
              }}
            >
              {tBi(lang, 'إلغاء التفعيل', 'Deactivate')}
            </button>
          </div>
        )}

        <div className="form-grid-2">
          <button
            type="button"
            onClick={() => setPlan('PRO')}
            style={{
              textAlign: 'start',
              padding: '1rem',
              borderRadius: 12,
              cursor: 'pointer',
              background: 'var(--surface-alt)',
              border: plan === 'PRO' ? '2px solid var(--accent)' : '1px solid var(--border)',
              display: 'grid',
              gap: '0.4rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{tBi(lang, 'الباقة الشخصية Pro', 'Personal PRO')}</strong>
              <span className="pill pill-pass mono">${MONETIZATION.proPriceUsd}</span>
            </div>
            <span style={{ fontSize: '0.76rem', color: 'var(--muted)', textDecoration: 'line-through' }}>
              ${MONETIZATION.proComparePriceUsd}
            </span>
            <ul style={{ margin: 0, paddingInlineStart: '1.1rem', fontSize: '0.8rem', color: 'var(--muted)', display: 'grid', gap: '0.2rem' }}>
              <li>{tBi(lang, 'فتح كافة القوالب التنفيذية الخمسة', 'All 5 Executive ATS Templates')}</li>
              <li>{tBi(lang, 'تصدير PDF بدون تذييل + صفحة ويب HTML', 'Clean White-Label PDF + Web CV HTML')}</li>
              <li>{tBi(lang, 'تحليل كامل الكلمات المفقودة للوظيفة', 'Full Job Keyword Gap & Auto-Inject')}</li>
              <li>{tBi(lang, 'حفظ نسخ سيرة ذاتية غير محدودة', 'Unlimited Saved Resume Versions')}</li>
            </ul>
          </button>

          <button
            type="button"
            onClick={() => setPlan('COACH')}
            style={{
              textAlign: 'start',
              padding: '1rem',
              borderRadius: 12,
              cursor: 'pointer',
              background: 'var(--surface-alt)',
              border: plan === 'COACH' ? '2px solid var(--accent)' : '1px solid var(--border)',
              display: 'grid',
              gap: '0.4rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{tBi(lang, 'باقة المستشارين والموارد البشرية', 'Career Coach & HR')}</strong>
              <span className="pill pill-neutral mono">${MONETIZATION.coachPriceUsd}</span>
            </div>
            <span style={{ fontSize: '0.76rem', color: 'var(--muted)', textDecoration: 'line-through' }}>
              ${MONETIZATION.coachComparePriceUsd}
            </span>
            <ul style={{ margin: 0, paddingInlineStart: '1.1rem', fontSize: '0.8rem', color: 'var(--muted)', display: 'grid', gap: '0.2rem' }}>
              <li>{tBi(lang, 'جميع مزايا باقة Pro مدى الحياة', 'Everything in Personal Pro')}</li>
              <li>{tBi(lang, 'ترخيص تجاري لإصلاح وتصدير سير العملاء', 'Commercial license for client CV services')}</li>
              <li>{tBi(lang, 'مقارنة متعددة للوظائف والمرشحين', 'Unlimited client workspaces & backups')}</li>
            </ul>
          </button>
        </div>

        {/* Payment Tabs */}
        <div>
          <div className="tablist" role="tablist" aria-label={tBi(lang, 'وسائل الدفع', 'Payment Methods')}>
            <button
              type="button"
              role="tab"
              className="tab-btn"
              aria-selected={payTab === 'paypal'}
              onClick={() => setPayTab('paypal')}
            >
              <CreditCard size={14} />
              <span>{tBi(lang, 'PayPal / بطاقة بنكية', 'PayPal / Card')}</span>
            </button>
            <button
              type="button"
              role="tab"
              className="tab-btn"
              aria-selected={payTab === 'crypto'}
              onClick={() => setPayTab('crypto')}
            >
              <Coins size={14} />
              <span>{tBi(lang, 'عملات رقمية (USDT / TON)', 'Crypto (USDT / TON)')}</span>
            </button>
            <button
              type="button"
              role="tab"
              className="tab-btn"
              aria-selected={payTab === 'whatsapp'}
              onClick={() => setPayTab('whatsapp')}
            >
              <MessageCircle size={14} />
              <span>{tBi(lang, 'تحويل محلي / واتساب', 'Local Transfer / WhatsApp')}</span>
            </button>
          </div>

          {payTab === 'paypal' && (
            <div className="card-subtle" style={{ display: 'grid', gap: '0.65rem' }}>
              <p style={{ margin: 0, fontSize: '0.84rem' }}>
                {tBi(
                  lang,
                  `ادفع $${priceUsd} لمرة واحدة عبر PayPal أو البطاقة، ثم الصق مفتاح التفعيل أدناه.`,
                  `Pay $${priceUsd} once via PayPal or card, then paste your license key below.`
                )}
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <a href={paypalHref} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                  <CreditCard size={14} />
                  {tBi(lang, `الدفع عبر PayPal ($${priceUsd})`, `Pay with PayPal ($${priceUsd})`)}
                </a>
                {!isPlaceholderValue(storeHref) && (
                  <a href={storeHref} target="_blank" rel="noopener noreferrer" className="btn btn-subtle">
                    {tBi(lang, 'الدفع بالبطاقة (Payhip / Gumroad)', 'Pay by Card')}
                  </a>
                )}
              </div>
            </div>
          )}

          {payTab === 'crypto' && (
            <div className="card-subtle" style={{ display: 'grid', gap: '0.7rem' }}>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {(['usdtTrc20', 'usdtBep20', 'ton', 'btc'] as const)
                  .filter((k) => Boolean(MONETIZATION.cryptoWallets[k]))
                  .map((k) => (
                    <button
                      key={k}
                      type="button"
                      className={`btn btn-sm ${cryptoNet === k ? 'btn-primary' : 'btn-subtle'}`}
                      onClick={() => setCryptoNet(k)}
                    >
                      {k === 'usdtTrc20' ? 'USDT TRC20' : k === 'usdtBep20' ? 'USDT BEP20' : k.toUpperCase()}
                    </button>
                  ))}
              </div>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                {cryptoQrUrl && (
                  <img
                    src={cryptoQrUrl}
                    alt="Wallet QR"
                    style={{ width: 104, height: 104, borderRadius: 8, background: '#fff', padding: 4 }}
                  />
                )}
                <div style={{ flex: 1, minWidth: 220, display: 'grid', gap: '0.45rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                    {tBi(lang, `المبلغ المطلوب: $${priceUsd}`, `Amount: $${priceUsd}`)}
                  </span>
                  <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                    <code className="mono" style={{ fontSize: '0.76rem', wordBreak: 'break-all', background: 'var(--surface)', padding: '0.4rem 0.6rem', borderRadius: 7, border: '1px solid var(--border)', flex: 1 }}>
                      {activeWalletAddr}
                    </code>
                    <button
                      type="button"
                      className="btn btn-sm btn-subtle"
                      onClick={() => {
                        void navigator.clipboard?.writeText(activeWalletAddr);
                        setCopiedAddr(true);
                        setTimeout(() => setCopiedAddr(false), 1500);
                      }}
                    >
                      {copiedAddr ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-primary" style={{ width: 'fit-content' }}>
                    <MessageCircle size={14} />
                    {tBi(lang, 'أرسل TXID على واتساب لاستلام المفتاح', 'Send TXID on WhatsApp')}
                  </a>
                </div>
              </div>
            </div>
          )}

          {payTab === 'whatsapp' && (
            <div className="card-subtle" style={{ display: 'grid', gap: '0.6rem' }}>
              <p style={{ margin: 0, fontSize: '0.84rem' }}>
                {tBi(lang, MONETIZATION.localTransferHintAr, MONETIZATION.localTransferHintEn)}
              </p>
              <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ width: 'fit-content' }}>
                <MessageCircle size={14} />
                {tBi(lang, `تواصل عبر واتساب ($${priceUsd})`, `Order via WhatsApp ($${priceUsd})`)}
              </a>
            </div>
          )}
        </div>

        {/* License Key Input */}
        <form onSubmit={handleActivate} className="card-subtle" style={{ display: 'grid', gap: '0.55rem' }}>
          <div className="field">
            <label htmlFor="ss-license-input">
              <KeyRound size={13} style={{ verticalAlign: 'middle', marginInlineEnd: 4 }} />
              {tBi(lang, 'تفعيل مفتاح الترخيص (يتحقق محلياً بتوقيع ECDSA)', 'Activate License Key (Local ECDSA Verification)')}
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input
                id="ss-license-input"
                dir="ltr"
                required
                pattern="SS1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+"
                placeholder="SS1.eyJ..."
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                data-error="ss-license-err"
                style={{ flex: 1, minWidth: 210 }}
              />
              <button type="submit" className="btn btn-primary" disabled={verifying}>
                {verifying ? tBi(lang, 'جارٍ التحقق...', 'Checking...') : tBi(lang, 'تفعيل', 'Activate')}
              </button>
            </div>
            <span id="ss-license-err" className="error-msg">
              {tBi(lang, 'صيغة المفتاح تبدأ بـ SS1.', 'License key must start with SS1.')}
            </span>
          </div>
          {keyError && <span className="pill pill-fail">{keyError}</span>}
          {keySuccess && <span className="pill pill-pass">{keySuccess}</span>}
        </form>
      </div>
    </dialog>
  );
}
