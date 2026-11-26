import React from 'react';
import { Bell, CheckCircle2, Download, ExternalLink, Smartphone, X } from 'lucide-react';
import type { Language } from '../types/menu';
import { getTranslations } from '../i18n/translations';

interface InstallAppModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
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

export const InstallAppModal: React.FC<InstallAppModalProps> = ({
  open,
  onClose,
  lang,
  pwa,
}) => {
  if (!open) return null;

  const t = getTranslations(lang);

  const openInNewTab = () => {
    window.open(window.location.href, '_blank', 'noopener,noreferrer');
  };

  const steps = pwa.isIOS
    ? t.welcome.iosSteps
    : pwa.isAndroid
    ? t.welcome.androidSteps
    : t.welcome.desktopSteps;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-3xl border border-[#1C1B19]/10 p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#F2B705]/25 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-[#1C1B19]" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[#1C1B19]">
                {t.welcome.installTitle}
              </h3>
              <p className="text-xs text-[#57534E]">{t.welcome.installSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-[#FAF9F6] flex items-center justify-center text-[#57534E] cursor-pointer"
            aria-label={t.welcome.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {pwa.isEmbedded && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#FEF6D8] border border-[#F2B705]/40">
            <p className="text-xs text-[#1C1B19] leading-relaxed">{t.welcome.iframeHint}</p>
            <button
              type="button"
              onClick={openInNewTab}
              className="mt-2.5 w-full min-h-[40px] py-2 rounded-lg bg-[#1C1B19] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#33312E]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t.welcome.openNewTabBtn}</span>
            </button>
          </div>
        )}

        <ol className="mt-5 space-y-3 text-sm text-[#1C1B19]">
          {steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-[#F2B705] text-[#1C1B19] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                {i + 1}
              </span>
              <span className="leading-relaxed text-sm">{step}</span>
            </li>
          ))}
        </ol>

        {/* Notifications opt-in inside install modal as well */}
        <div className="mt-5 pt-4 border-t border-[#1C1B19]/10">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/8 p-3">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-[#1C1B19] shrink-0" />
              <span className="text-xs font-semibold text-[#1C1B19]">
                {t.welcome.enableAlertsTitle}
              </span>
            </div>
            {pwa.pushStatus === 'granted' ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t.welcome.alertsEnabled}
              </span>
            ) : (
              <button
                type="button"
                disabled={pwa.isPushSubscribing || pwa.pushStatus === 'unsupported' || pwa.pushStatus === 'denied'}
                onClick={pwa.enableNotifications}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#1C1B19]/15 text-[11px] font-bold text-[#1C1B19] cursor-pointer disabled:opacity-50 shrink-0"
              >
                {t.welcome.enableAlertsBtn}
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2">
          {pwa.canNativeInstall && (
            <button
              type="button"
              onClick={async () => {
                const ok = await pwa.triggerInstall();
                if (ok) onClose();
              }}
              className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{t.welcome.installNowBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-[#1C1B19] text-white text-sm font-semibold cursor-pointer hover:bg-[#33312E]"
          >
            {t.welcome.close}
          </button>
        </div>
      </div>
    </div>
  );
};
