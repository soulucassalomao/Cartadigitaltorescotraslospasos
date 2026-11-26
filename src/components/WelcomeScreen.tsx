import React, { useState } from 'react';
import { Bell, CheckCircle2, Download, Globe } from 'lucide-react';
import type { Language, StoreInfo } from '../types/menu';
import { getTranslations } from '../i18n/translations';
import { TorescoBikeWave, TorescoCupLogo, WavyDivider } from './TorescoBrand';
import { InstallAppModal } from './InstallAppModal';

interface WelcomeScreenProps {
  storeInfo: StoreInfo;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onContinue: () => void;
  pwa: {
    canNativeInstall: boolean;
    isInstalled: boolean;
    isIOS: boolean;
    isAndroid: boolean;
    isEmbedded: boolean;
    pushStatus: 'default' | 'granted' | 'denied' | 'unsupported';
    isPushSubscribing: boolean;
    triggerInstall: () => Promise<boolean>;
    enableNotifications: () => Promise<string>;
  };
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  storeInfo,
  lang,
  onChangeLang,
  onContinue,
  pwa,
}) => {
  const t = getTranslations(lang);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const handleDownloadApp = async () => {
    if (pwa.canNativeInstall) {
      const accepted = await pwa.triggerInstall();
      if (accepted) {
        return;
      }
    }
    setShowInstallGuide(true);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1B19] flex flex-col justify-between relative overflow-hidden">
      {/* Top golden wavy band */}
      <div className="w-full pt-4 px-4">
        <div className="max-w-5xl mx-auto">
          <TorescoBikeWave className="w-full h-14 md:h-16" />
        </div>
      </div>

      {/* Main Welcome Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-2xl bg-white rounded-3xl border border-[#1C1B19]/10 p-6 sm:p-10 shadow-sm">
          {/* Language selector at entrance */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#1C1B19]/10">
            <span className="text-xs font-medium text-[#57534E] inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#D9A204]" />
              {t.welcome.chooseLang}
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/10">
              {(['es', 'pt', 'en'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap min-h-[36px] ${
                    lang === code
                      ? 'bg-[#1C1B19] text-white'
                      : 'text-[#57534E] hover:text-[#1C1B19]'
                  }`}
                >
                  {code === 'es' ? 'Español' : code === 'pt' ? 'Português' : 'English'}
                </button>
              ))}
            </div>
          </div>

          {/* Brand Header */}
          <div className="mt-8 text-center flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-[#FAF9F6] border border-[#1C1B19]/12 flex items-center justify-center mb-4">
              {storeInfo.logoUrl && storeInfo.logoUrl !== '/icon.svg' ? (
                <img
                  src={storeInfo.logoUrl}
                  alt={storeInfo.name}
                  className="w-16 h-16 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <TorescoCupLogo className="w-14 h-14" />
              )}
            </div>

            <div className="inline-flex flex-wrap items-center justify-center gap-3">
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#1C1B19]">
                {storeInfo.name}
              </h1>
              <span className="px-3.5 py-1 rounded-lg bg-[#F2B705]/30 text-sm font-semibold text-[#1C1B19]">
                {storeInfo.subtitle[lang]}
              </span>
            </div>

            <p className="mt-4 font-serif italic text-xl sm:text-2xl text-[#1C1B19] max-w-md text-balance">
              {storeInfo.slogan[lang]}
            </p>

            <p className="mt-2 text-base font-medium text-[#57534E]" aria-label="Coffee transforms mood">
              {storeInfo.emojiEquation}
            </p>
          </div>

          {/* Two primary actions */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!pwa.isInstalled && (
              <button
                type="button"
                onClick={handleDownloadApp}
                className="w-full min-h-[48px] px-5 py-3.5 rounded-xl bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">{t.welcome.downloadApp}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onContinue}
              className={`w-full min-h-[48px] px-5 py-3.5 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                pwa.isInstalled
                  ? 'sm:col-span-2 bg-[#1C1B19] hover:bg-[#33312E] text-white'
                  : 'bg-[#1C1B19] hover:bg-[#33312E] text-white'
              }`}
            >
              <span className="whitespace-nowrap">{t.welcome.continueWeb}</span>
            </button>
          </div>

          {/* Notification opt-in step */}
          <div className="mt-6 pt-6 border-t border-[#1C1B19]/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#FAF9F6] border border-[#1C1B19]/8 p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F2B705]/25 flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5 text-[#1C1B19]" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#1C1B19]">{t.welcome.enableAlertsTitle}</h2>
                  <p className="text-xs text-[#57534E] mt-0.5">{t.welcome.enableAlertsDesc}</p>
                </div>
              </div>

              {pwa.pushStatus === 'granted' ? (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t.welcome.alertsEnabled}</span>
                </div>
              ) : pwa.pushStatus === 'denied' ? (
                <span className="text-xs font-medium text-[#57534E] shrink-0">
                  {t.welcome.alertsBlocked}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={pwa.isPushSubscribing || pwa.pushStatus === 'unsupported'}
                  onClick={pwa.enableNotifications}
                  className="px-4 py-2.5 min-h-[42px] rounded-xl border border-[#1C1B19]/20 bg-white hover:bg-[#F2B705]/20 text-xs font-semibold text-[#1C1B19] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {t.welcome.enableAlertsBtn}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Bottom wavy ornament */}
      <div className="w-full pb-4 px-4">
        <div className="max-w-5xl mx-auto">
          <WavyDivider />
        </div>
      </div>

      <InstallAppModal
        open={showInstallGuide}
        onClose={() => setShowInstallGuide(false)}
        lang={lang}
        pwa={pwa}
      />
    </div>
  );
};
