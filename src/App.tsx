import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_MENU_DATA } from './data/defaultMenuData';
import type { Language, LiveAlert, MenuDatabase } from './types/menu';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { WelcomeScreen } from './components/WelcomeScreen';
import { PublicMenu } from './components/PublicMenu';
import { OwnerPanel } from './components/OwnerPanel';

const MENU_CACHE_KEY = 'toresco_menu_cache_v3';
const LANG_CACHE_KEY = 'toresco_lang_v1';
const WELCOME_SEEN_KEY = 'toresco_welcome_seen_v1';

function loadCachedMenu(): MenuDatabase {
  try {
    const raw = localStorage.getItem(MENU_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MenuDatabase;
      if (parsed && parsed.storeInfo && Array.isArray(parsed.items)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_MENU_DATA;
}

function loadInitialLang(): Language {
  try {
    const saved = localStorage.getItem(LANG_CACHE_KEY);
    if (saved === 'es' || saved === 'pt' || saved === 'en') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'es';
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [lang, setLang] = useState<Language>(loadInitialLang);
  const [menuData, setMenuData] = useState<MenuDatabase>(loadCachedMenu);
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    if (window.location.pathname.startsWith('/owner')) return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('item')) return false;
    try {
      return sessionStorage.getItem(WELCOME_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [updateBannerVisible, setUpdateBannerVisible] = useState(false);
  const [liveAlert, setLiveAlert] = useState<LiveAlert | null>(null);
  const [stats, setStats] = useState({ connectedClients: 1, pushSubscribers: 0 });

  const isOnline = useOnlineStatus();
  const pwa = usePWAInstall();

  const handleChangeLang = useCallback((nextLang: Language) => {
    setLang(nextLang);
    try {
      localStorage.setItem(LANG_CACHE_KEY, nextLang);
    } catch {
      // ignore
    }
  }, []);

  const persistMenuCache = useCallback((data: MenuDatabase) => {
    setMenuData(data);
    try {
      localStorage.setItem(MENU_CACHE_KEY, JSON.stringify(data));
    } catch {
      // ignore
    }
  }, []);

  // Sync browser navigation
  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((targetPath: string) => {
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setPathname(targetPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Fetch initial authoritative menu + stats
  useEffect(() => {
    let active = true;
    fetch('/api/menu')
      .then((res) => (res.ok ? res.json() : null))
      .then((remote: MenuDatabase | null) => {
        if (!active || !remote) return;
        setMenuData((prev) => {
          if (prev.updatedAt && remote.updatedAt && prev.updatedAt !== remote.updatedAt) {
            setUpdateBannerVisible(true);
          }
          try {
            localStorage.setItem(MENU_CACHE_KEY, JSON.stringify(remote));
          } catch {
            // ignore
          }
          return remote;
        });
      })
      .catch(() => {
        // Offline fallback already loaded
      });

    fetch('/api/stats')
      .then((res) => (res.ok ? res.json() : null))
      .then((s: { connectedClients: number; pushSubscribers: number } | null) => {
        if (active && s) setStats(s);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Subscribe to SSE live events
  useEffect(() => {
    if (!isOnline) return;
    let source: EventSource | null = null;
    try {
      source = new EventSource('/api/events');

      source.addEventListener('menu:updated', (ev) => {
        try {
          const updated = JSON.parse((ev as MessageEvent).data) as MenuDatabase;
          persistMenuCache(updated);
          setUpdateBannerVisible(true);
        } catch {
          // ignore
        }
      });

      source.addEventListener('alert:new', (ev) => {
        try {
          const alert = JSON.parse((ev as MessageEvent).data) as LiveAlert;
          setLiveAlert(alert);
        } catch {
          // ignore
        }
      });

      source.addEventListener('stats', (ev) => {
        try {
          const s = JSON.parse((ev as MessageEvent).data) as {
            connectedClients: number;
            pushSubscribers: number;
          };
          setStats(s);
        } catch {
          // ignore
        }
      });
    } catch {
      // ignore SSE errors
    }

    return () => {
      source?.close();
    };
  }, [isOnline, persistMenuCache]);

  const handleContinueFromWelcome = () => {
    try {
      sessionStorage.setItem(WELCOME_SEEN_KEY, '1');
    } catch {
      // ignore
    }
    setShowWelcome(false);
  };

  if (pathname.startsWith('/owner')) {
    return (
      <OwnerPanel
        menuData={menuData}
        lang={lang}
        onChangeLang={handleChangeLang}
        onMenuUpdated={persistMenuCache}
        onNavigatePublic={() => {
          setShowWelcome(false);
          navigateTo('/');
        }}
        stats={stats}
      />
    );
  }

  if (showWelcome) {
    return (
      <WelcomeScreen
        storeInfo={menuData.storeInfo}
        lang={lang}
        onChangeLang={handleChangeLang}
        onContinue={handleContinueFromWelcome}
        pwa={pwa}
      />
    );
  }

  return (
    <PublicMenu
      menuData={menuData}
      lang={lang}
      onChangeLang={handleChangeLang}
      isOnline={isOnline}
      updateBannerVisible={updateBannerVisible}
      onDismissUpdateBanner={() => setUpdateBannerVisible(false)}
      liveAlert={liveAlert}
      onDismissLiveAlert={() => setLiveAlert(null)}
      pwa={pwa}
    />
  );
}
