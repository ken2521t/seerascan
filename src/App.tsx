import { useEffect, useState } from 'react';
import { CvStudio } from './components/CvStudio/CvStudio';
import { JobMatcher } from './components/JobMatcher/JobMatcher';
import { Navbar, type SeeraView } from './components/Navbar';
import { UpgradeModal } from './components/UpgradeModal';
import { XRayScanner } from './components/XRayScanner/XRayScanner';
import { MONETIZATION } from './config/monetization';
import { getEffectiveTier, loadSavedLicense } from './lib/cryptoLicense';
import {
  loadActiveCvId,
  loadCvDrafts,
  saveActiveCvId,
  saveCvDrafts,
} from './lib/cvStorage';
import { tBi } from './lib/i18n';
import { parseResumeTextToDraft } from './lib/pdfXray';
import type {
  ColorSchemePref,
  CvDraft,
  LicenseRecord,
  UiLang,
  XRayReport,
} from './types/cv';

function readInitialColorScheme(): ColorSchemePref {
  try {
    const val = localStorage.getItem('ss_color_scheme');
    if (val === 'light' || val === 'dark' || val === 'system') return val;
  } catch {
    // ignore
  }
  return 'light';
}

function applyColorSchemeMeta(pref: ColorSchemePref) {
  document.documentElement.setAttribute('data-scheme', pref);
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = pref === 'system' ? 'light dark' : pref;
  }
  try {
    localStorage.setItem('ss_color_scheme', pref);
  } catch {
    // ignore
  }
}

export function App() {
  const [lang, setLang] = useState<UiLang>(() => {
    try {
      return localStorage.getItem('ss_ui_lang') === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  const [colorScheme, setColorScheme] = useState<ColorSchemePref>(readInitialColorScheme);
  const [activeView, setActiveView] = useState<SeeraView>('xray');
  const [xrayReport, setXrayReport] = useState<XRayReport | null>(null);

  const [drafts, setDrafts] = useState<CvDraft[]>(() => loadCvDrafts());
  const [activeCvId, setActiveCvId] = useState<string>(() =>
    loadActiveCvId(loadCvDrafts())
  );

  const [license, setLicense] = useState<LicenseRecord | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const tier = getEffectiveTier(license);
  const isPro = tier === 'PRO' || tier === 'COACH';
  const activeDraft = drafts.find((d) => d.id === activeCvId) ?? drafts[0];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('ss_ui_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    applyColorSchemeMeta(colorScheme);
  }, [colorScheme]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'ss_color_scheme') {
        setColorScheme(
          e.newValue === 'light' || e.newValue === 'dark' || e.newValue === 'system'
            ? e.newValue
            : 'light'
        );
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    void loadSavedLicense().then(setLicense);
  }, []);

  useEffect(() => {
    const pubId = MONETIZATION.adsenseClientId.trim();
    if (!/^ca-pub-\d+$/.test(pubId)) return;
    if (document.querySelector('script[data-ss-adsense]')) return;
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.setAttribute('data-ss-adsense', 'true');
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${pubId}`;
    document.head.appendChild(s);
  }, []);

  function updateDraft(updated: CvDraft) {
    const next = drafts.map((d) => (d.id === updated.id ? updated : d));
    setDrafts(next);
    saveCvDrafts(next);
  }

  function createDraft(nextDraft: CvDraft) {
    const next = [...drafts, nextDraft];
    setDrafts(next);
    saveCvDrafts(next);
    setActiveCvId(nextDraft.id);
    saveActiveCvId(nextDraft.id);
  }

  function deleteDraft(id: string) {
    if (drafts.length <= 1) return;
    const next = drafts.filter((d) => d.id !== id);
    setDrafts(next);
    saveCvDrafts(next);
    if (activeCvId === id) {
      setActiveCvId(next[0].id);
      saveActiveCvId(next[0].id);
    }
  }

  function handleRepairInStudio(report: XRayReport) {
    const extracted = parseResumeTextToDraft(report, lang);
    updateDraft({
      ...activeDraft,
      ...extracted,
      updatedAt: new Date().toISOString(),
    });
    setActiveView('builder');
  }

  return (
    <div className="app-shell">
      <Navbar
        lang={lang}
        onToggleLang={() => setLang((p) => (p === 'ar' ? 'en' : 'ar'))}
        colorScheme={colorScheme}
        onCycleColorScheme={() =>
          setColorScheme((p) => (p === 'system' ? 'light' : p === 'light' ? 'dark' : 'system'))
        }
        activeView={activeView}
        onChangeView={setActiveView}
        tier={tier}
        onOpenUpgrade={() => setUpgradeOpen(true)}
      />

      <main className="container" style={{ flex: 1 }}>
        {activeView === 'xray' && (
          <XRayScanner
            lang={lang}
            report={xrayReport}
            onReportReady={setXrayReport}
            onRepairInStudio={handleRepairInStudio}
            onOpenMatcher={() => setActiveView('matcher')}
          />
        )}

        {activeView === 'builder' && activeDraft && (
          <CvStudio
            lang={lang}
            drafts={drafts}
            activeDraft={activeDraft}
            isPro={isPro}
            onSelectDraft={(id) => {
              setActiveCvId(id);
              saveActiveCvId(id);
            }}
            onUpdateDraft={updateDraft}
            onCreateDraft={createDraft}
            onDeleteDraft={deleteDraft}
            onOpenUpgrade={() => setUpgradeOpen(true)}
          />
        )}

        {activeView === 'matcher' && activeDraft && (
          <JobMatcher
            lang={lang}
            report={xrayReport}
            activeDraft={activeDraft}
            isPro={isPro}
            onAddSkillsToDraft={(missing) => {
              const merged = Array.from(new Set([...activeDraft.skills, ...missing]));
              updateDraft({ ...activeDraft, skills: merged });
              setActiveView('builder');
            }}
            onOpenUpgrade={() => setUpgradeOpen(true)}
          />
        )}
      </main>

      <footer
        className="no-print"
        style={{
          borderTop: '1px solid var(--border)',
          padding: '1.15rem 1rem',
          textAlign: 'center',
          fontSize: '0.82rem',
          color: 'var(--muted)',
        }}
      >
        {tBi(
          lang,
          'SeeraScan (سيرة سكان) — فحص ملفات PDF وبناء السير الذاتية 100% محلياً داخل متصفحك بخصوصية تامة.',
          'SeeraScan — 100% Client-Side PDF X-Ray & Executive CV Studio. Your files never leave your browser.'
        )}
      </footer>

      <UpgradeModal
        open={upgradeOpen}
        lang={lang}
        license={license}
        onClose={() => setUpgradeOpen(false)}
        onLicenseChanged={setLicense}
      />
    </div>
  );
}
export default App;
