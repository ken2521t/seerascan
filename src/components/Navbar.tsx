import { FileCheck2, FileEdit, Globe, Monitor, Moon, ScanSearch, Sparkles, Sun, Target } from 'lucide-react';
import { tBi } from '../lib/i18n';
import type { ColorSchemePref, LicenseTier, UiLang } from '../types/cv';

export type SeeraView = 'xray' | 'builder' | 'matcher';

interface NavbarProps {
  lang: UiLang;
  onToggleLang: () => void;
  colorScheme: ColorSchemePref;
  onCycleColorScheme: () => void;
  activeView: SeeraView;
  onChangeView: (v: SeeraView) => void;
  tier: LicenseTier;
  onOpenUpgrade: () => void;
}

export function Navbar({
  lang,
  onToggleLang,
  colorScheme,
  onCycleColorScheme,
  activeView,
  onChangeView,
  tier,
  onOpenUpgrade,
}: NavbarProps) {
  const navItems: Array<{
    id: SeeraView;
    ar: string;
    en: string;
    Icon: typeof ScanSearch;
  }> = [
    { id: 'xray', ar: 'فحص السيرة ATS', en: 'ATS X-Ray', Icon: ScanSearch },
    { id: 'builder', ar: 'منشئ السيرة التنفيذية', en: 'CV Studio', Icon: FileEdit },
    { id: 'matcher', ar: 'مطابقة الوظيفة', en: 'Job Matcher', Icon: Target },
  ];

  const SchemeIcon =
    colorScheme === 'dark' ? Moon : colorScheme === 'light' ? Sun : Monitor;
  const schemeText =
    colorScheme === 'dark'
      ? tBi(lang, 'داكن', 'Dark')
      : colorScheme === 'light'
        ? tBi(lang, 'فاتح', 'Light')
        : tBi(lang, 'تلقائي', 'System');

  return (
    <header className="top-nav no-print">
      <div className="container top-nav-inner">
        <div className="brand-mark">
          <div className="brand-icon" aria-hidden="true">
            <FileCheck2 size={18} />
          </div>
          <div>
            <span>{tBi(lang, 'سيرة سكان', 'SeeraScan')}</span>
            <span
              style={{
                display: 'block',
                fontSize: '0.7rem',
                fontWeight: 500,
                color: 'var(--muted)',
              }}
            >
              {tBi(lang, 'فحص وتصميم السيرة الذاتية بخصوصية تامة', 'Local-First ATS X-Ray & CV Studio')}
            </span>
          </div>
        </div>

        <nav className="nav-links" aria-label={tBi(lang, 'التنقل الرئيسي', 'Main Navigation')}>
          {navItems.map(({ id, ar, en, Icon }) => (
            <button
              key={id}
              type="button"
              className="nav-pill"
              aria-current={activeView === id ? 'page' : undefined}
              onClick={() => onChangeView(id)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{tBi(lang, ar, en)}</span>
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="btn btn-sm btn-subtle"
            onClick={onCycleColorScheme}
            aria-label={tBi(lang, `المظهر: ${schemeText}`, `Theme: ${schemeText}`)}
          >
            <SchemeIcon size={14} aria-hidden="true" />
            <span>{schemeText}</span>
          </button>

          <button type="button" className="btn btn-sm btn-subtle" onClick={onToggleLang}>
            <Globe size={14} aria-hidden="true" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          <button
            type="button"
            className={tier === 'FREE' ? 'btn btn-sm btn-primary' : 'btn btn-sm btn-accent'}
            onClick={onOpenUpgrade}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>
              {tier === 'FREE'
                ? tBi(lang, 'النسخة الاحترافية', 'Upgrade Pro')
                : `${tier} ✓`}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
