import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  Clock,
  Coffee,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  CartItem,
  ItemTag,
  Language,
  LiveAlert,
  MenuDatabase,
  MenuItem,
} from '../types/menu';
import { getTranslations } from '../i18n/translations';
import { formatPrice, getStoreOpenStatus, normalizeWhatsappLink } from '../utils/menuHelpers';
import {
  DrinkMiniSVG,
  TorescoBikeWave,
  TorescoCapsuleMark,
  TorescoCupLogo,
  VisualDrinkGuide,
  WavyDivider,
} from './TorescoBrand';
import { InstallAppModal } from './InstallAppModal';

interface PublicMenuProps {
  menuData: MenuDatabase;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  isOnline: boolean;
  updateBannerVisible: boolean;
  onDismissUpdateBanner: () => void;
  liveAlert: LiveAlert | null;
  onDismissLiveAlert: () => void;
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

const FILTER_TAGS: ItemTag[] = [
  'cafe',
  'frio',
  'caliente',
  'doce',
  'salgado',
  'infusao',
  'combo',
  'vegano',
  'sem_gluten',
];

const FALLBACK_HERO = '/src/assets/images/toresco_hero_cafecito_1795704558443.jpg';

export const PublicMenu: React.FC<PublicMenuProps> = ({
  menuData,
  lang,
  onChangeLang,
  isOnline,
  updateBannerVisible,
  onDismissUpdateBanner,
  liveAlert,
  onDismissLiveAlert,
  pwa,
}) => {
  const t = getTranslations(lang);
  const { storeInfo, categories, items, promos } = menuData;

  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState<ItemTag | 'all'>('all');
  const [activeCategoryId, setActiveCategoryId] = useState<string>('');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [modalVariationId, setModalVariationId] = useState<string | undefined>(undefined);
  const [modalQty, setModalQty] = useState(1);
  const [copiedItemId, setCopiedItemId] = useState<string | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('toresco_cart');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [orderNotes, setOrderNotes] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [summaryCopied, setSummaryCopied] = useState(false);
  const [wifiCopied, setWifiCopied] = useState(false);

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    try {
      localStorage.setItem('toresco_cart', JSON.stringify(cart));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  // Deep link ?item=<id>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const deepId = params.get('item');
    if (deepId) {
      const found = items.find((i) => i.id === deepId);
      if (found) {
        openItemModal(found);
      }
    }
  }, [items]);

  const visibleCategories = useMemo(
    () =>
      [...categories]
        .filter((c) => c.visible)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  useEffect(() => {
    if (!activeCategoryId && visibleCategories.length > 0) {
      setActiveCategoryId(visibleCategories[0].id);
    }
  }, [visibleCategories, activeCategoryId]);

  const openStatus = useMemo(
    () => getStoreOpenStatus(storeInfo, lang),
    [storeInfo, lang]
  );

  const activePromos = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return promos.filter((p) => p.active && (!p.validUntil || p.validUntil >= today));
  }, [promos]);

  const featuredItems = useMemo(
    () => items.filter((i) => i.featured && !i.soldOut),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedTag !== 'all' && !item.tags.includes(selectedTag)) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.name[lang],
        item.name.es,
        item.description[lang],
        item.allergens[lang],
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, search, selectedTag, lang]);

  const itemsByCategory = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const cat of visibleCategories) {
      const list = filteredItems
        .filter((i) => i.categoryId === cat.id)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      if (list.length > 0) {
        map.set(cat.id, list);
      }
    }
    return map;
  }, [visibleCategories, filteredItems]);

  const openItemModal = (item: MenuItem) => {
    setSelectedItem(item);
    setModalVariationId(item.variations[0]?.id);
    setModalQty(1);
  };

  const addToCart = (item: MenuItem, variationId?: string, qty = 1) => {
    if (item.soldOut) return;
    const chosenVarId = variationId || item.variations[0]?.id;
    const cartKey = `${item.id}::${chosenVarId || 'base'}`;
    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === cartKey);
      if (existing) {
        return prev.map((c) =>
          c.cartKey === cartKey ? { ...c, quantity: c.quantity + qty } : c
        );
      }
      return [...prev, { cartKey, itemId: item.id, variationId: chosenVarId, quantity: qty }];
    });
  };

  const updateCartQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartKey === cartKey ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const cartDetails = useMemo(() => {
    let total = 0;
    let totalCount = 0;
    const resolved = cart
      .map((entry) => {
        const item = items.find((i) => i.id === entry.itemId);
        if (!item) return null;
        const variation = item.variations.find((v) => v.id === entry.variationId);
        const unitPrice = item.consultPrice ? 0 : item.price + (variation?.priceDelta || 0);
        const subtotal = unitPrice * entry.quantity;
        total += subtotal;
        totalCount += entry.quantity;
        return { ...entry, item, variation, unitPrice, subtotal };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    return { resolved, total, totalCount };
  }, [cart, items]);

  const buildOrderMessage = () => {
    const lines: string[] = [];
    lines.push(`*${storeInfo.name}* — ${t.cart.title}`);
    if (customerName.trim()) {
      lines.push(`👤 ${customerName.trim()}`);
    }
    lines.push('');
    for (const row of cartDetails.resolved) {
      const varLabel = row.variation ? ` (${row.variation.label[lang]})` : '';
      const priceStr = row.item.consultPrice
        ? t.menu.consult
        : formatPrice(row.subtotal, storeInfo.currencySymbol);
      lines.push(`• ${row.quantity}x ${row.item.name[lang]}${varLabel} — ${priceStr}`);
    }
    lines.push('');
    lines.push(`*${t.cart.total}:* ${formatPrice(cartDetails.total, storeInfo.currencySymbol)}`);
    if (orderNotes.trim()) {
      lines.push(`📝 ${orderNotes.trim()}`);
    }
    return lines.join('\n');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildOrderMessage());
      setSummaryCopied(true);
      setTimeout(() => setSummaryCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleShareItem = async (item: MenuItem) => {
    const shareUrl = `${window.location.origin}/?item=${encodeURIComponent(item.id)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${storeInfo.name} · ${item.name[lang]}`,
          text: item.description[lang],
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedItemId(item.id);
      setTimeout(() => setCopiedItemId(null), 2000);
    } catch {
      // ignore
    }
  };

  const scrollToCategory = (catId: string) => {
    setActiveCategoryId(catId);
    const el = sectionRefs.current[catId];
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 78;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const handleCopyWifi = async () => {
    try {
      await navigator.clipboard.writeText(storeInfo.wifiPassword);
      setWifiCopied(true);
      setTimeout(() => setWifiCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleInstallAction = async () => {
    if (pwa.canNativeInstall) {
      const ok = await pwa.triggerInstall();
      if (ok) return;
    }
    setInstallModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1B19] pb-24">
      {/* Compact Sticky Top Category Bar (within 15% mobile height cap) */}
      <nav
        aria-label="Categorías del menú"
        className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#1C1B19]/10"
      >
        <div className="max-w-7xl mx-auto px-4 h-13 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <TorescoCupLogo className="w-7 h-7" />
            <span className="font-display font-extrabold text-base tracking-tight text-[#1C1B19] whitespace-nowrap">
              {storeInfo.name}
            </span>
          </div>

          {/* Horizontal scrollable category tabs */}
          <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar py-1">
            {visibleCategories.map((cat) => {
              const hasItems = itemsByCategory.has(cat.id);
              if (!hasItems && (search || selectedTag !== 'all')) return null;
              const isActive = activeCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => scrollToCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1C1B19] text-white'
                      : 'text-[#57534E] hover:text-[#1C1B19] hover:bg-[#1C1B19]/5'
                  }`}
                >
                  <span className="mr-1" aria-hidden="true">{cat.icon}</span>
                  {cat.name[lang]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!pwa.isInstalled && (
              <button
                type="button"
                onClick={handleInstallAction}
                className="min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#F2B705] bg-[#FEF6D8] hover:bg-[#F2B705]/35 text-[#1C1B19] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                aria-label={t.header.downloadApp}
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">{lang === 'pt' ? 'Baixar' : lang === 'en' ? 'Get app' : 'Descargar'}</span>
                <span className="hidden sm:inline">{t.header.downloadApp}</span>
              </button>
            )}

            {/* Compact ES | PT | EN switch */}
            <div className="hidden sm:inline-flex items-center rounded-lg border border-[#1C1B19]/12 bg-white p-0.5">
              {(['es', 'pt', 'en'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`px-2 py-1 text-[11px] font-bold rounded-md uppercase cursor-pointer transition-colors ${
                    lang === code ? 'bg-[#F2B705] text-[#1C1B19]' : 'text-[#57534E] hover:text-[#1C1B19]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              aria-label={t.cart.title}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">{cartDetails.totalCount}</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Offline / Updated discrete banners */}
      {!isOnline && (
        <div className="bg-[#1C1B19] text-white text-xs py-2 px-4 text-center flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5 text-[#F2B705]" />
          <span>{t.menu.offlineBanner}</span>
        </div>
      )}
      {updateBannerVisible && isOnline && (
        <div className="bg-[#FEF6D8] border-b border-[#F2B705]/40 text-[#1C1B19] text-xs py-2 px-4 flex items-center justify-center gap-3">
          <span>{t.menu.updatedBanner}</span>
          <button
            type="button"
            onClick={onDismissUpdateBanner}
            className="underline font-semibold cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {/* Brand Hero & Info Header */}
      <header className="max-w-7xl mx-auto px-4 pt-6 pb-4">
        <TorescoBikeWave className="w-full h-12 md:h-16 mb-3" />

        <div className="rounded-3xl bg-white border border-[#1C1B19]/10 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Brand & Actions */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  {/* Real-time status + hours */}
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#57534E]">
                    <Clock className="w-3.5 h-3.5 text-[#1C1B19]" />
                    <span className={openStatus.isOpen ? 'text-emerald-700 font-bold' : 'text-[#57534E] font-bold'}>
                      {openStatus.isOpen ? t.header.openNow : t.header.closedNow}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {t.header.todayHours}: {openStatus.todayHoursText}
                    </span>
                  </div>

                  {/* Mobile language toggle */}
                  <div className="sm:hidden inline-flex items-center rounded-lg border border-[#1C1B19]/12 bg-[#FAF9F6] p-0.5">
                    {(['es', 'pt', 'en'] as Language[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onChangeLang(code)}
                        className={`px-2 py-1 text-[11px] font-bold rounded-md uppercase cursor-pointer ${
                          lang === code ? 'bg-[#F2B705] text-[#1C1B19]' : 'text-[#57534E]'
                        }`}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Circular Logo + Title + Slogan */}
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#FAF9F6] border border-[#1C1B19]/12 flex items-center justify-center shrink-0">
                    {storeInfo.logoUrl && storeInfo.logoUrl !== '/icon.svg' ? (
                      <img
                        src={storeInfo.logoUrl}
                        alt={storeInfo.name}
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <TorescoCupLogo className="w-12 h-12 sm:w-14 sm:h-14" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1C1B19]">
                        {storeInfo.name}
                      </h1>
                      <span className="px-3 py-1 rounded-lg bg-[#F2B705]/30 text-xs sm:text-sm font-semibold text-[#1C1B19]">
                        {storeInfo.subtitle[lang]}
                      </span>
                    </div>
                    <p className="mt-2 font-serif italic text-lg sm:text-xl text-[#1C1B19] text-balance">
                      {storeInfo.slogan[lang]}
                    </p>
                    <p className="mt-1 text-xs text-[#57534E]">
                      {storeInfo.emojiEquation} <span aria-hidden="true">·</span> @{storeInfo.instagram}
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick action buttons: WhatsApp, Delivery, Map, Google Reviews, App Download, Notifications */}
              <div className="mt-6 pt-5 border-t border-[#1C1B19]/10 flex flex-wrap items-center gap-2">
                <a
                  href={normalizeWhatsappLink(storeInfo.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#1C1B19] text-white hover:bg-[#33312E] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#F2B705]" />
                  <span>{t.header.whatsapp}</span>
                </a>

                {storeInfo.deliveryUrl && (
                  <a
                    href={storeInfo.deliveryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#1C1B19]/15 bg-[#FAF9F6] hover:bg-[#F2B705]/20 text-[#1C1B19] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>{t.header.delivery}</span>
                  </a>
                )}

                {storeInfo.mapsUrl && (
                  <a
                    href={storeInfo.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#1C1B19]/15 bg-[#FAF9F6] hover:bg-[#F2B705]/20 text-[#1C1B19] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{t.header.directions}</span>
                  </a>
                )}

                {storeInfo.googleReviewsUrl && (
                  <a
                    href={storeInfo.googleReviewsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#1C1B19]/15 bg-[#FAF9F6] hover:bg-[#F2B705]/20 text-[#1C1B19] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Star className="w-3.5 h-3.5 text-[#D9A204]" />
                    <span>{t.header.reviews}</span>
                  </a>
                )}

                {!pwa.isInstalled && (
                  <button
                    type="button"
                    onClick={handleInstallAction}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#F2B705] bg-[#FEF6D8] hover:bg-[#F2B705]/35 text-[#1C1B19] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.header.downloadApp}</span>
                  </button>
                )}

                {pwa.pushStatus !== 'granted' && pwa.pushStatus !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={pwa.enableNotifications}
                    disabled={pwa.isPushSubscribing}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#1C1B19]/15 bg-white hover:bg-[#FAF9F6] text-[#1C1B19] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>{t.header.enableNotifications}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right Editorial Hero Photo */}
            <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-[#F3F1EC]">
              <img
                src={FALLBACK_HERO}
                alt="TORESCO Cafecito en Tras los Pasos"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent flex items-end p-5">
                <p className="text-white text-xs sm:text-sm font-medium leading-snug max-w-sm">
                  {storeInfo.communityText[lang]}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 space-y-10">
        {/* Active Promos Section */}
        {activePromos.length > 0 && (
          <section aria-label={t.menu.promosTitle}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activePromos.map((promo) => {
                const linkedItem = promo.itemId
                  ? items.find((i) => i.id === promo.itemId)
                  : undefined;
                return (
                  <div
                    key={promo.id}
                    className="rounded-2xl bg-[#FEF6D8] border border-[#F2B705]/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#926B00] mb-1">
                        {promo.badgeText[lang]} <span aria-hidden="true">·</span> {t.menu.validUntil}{' '}
                        <span className="tabular-nums">{promo.validUntil}</span>
                      </div>
                      <h2 className="font-display text-lg font-bold text-[#1C1B19]">
                        {promo.title[lang]}
                      </h2>
                      <p className="text-sm text-[#57534E] mt-1">{promo.description[lang]}</p>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      {typeof promo.promoPrice === 'number' && promo.promoPrice > 0 && (
                        <span className="font-display text-xl font-extrabold text-[#1C1B19] tabular-nums">
                          {formatPrice(promo.promoPrice, storeInfo.currencySymbol)}
                        </span>
                      )}
                      {linkedItem && !linkedItem.soldOut && (
                        <button
                          type="button"
                          onClick={() => openItemModal(linkedItem)}
                          className="px-4 py-2 rounded-xl bg-[#1C1B19] text-white text-xs font-semibold hover:bg-[#33312E] cursor-pointer whitespace-nowrap"
                        >
                          {t.menu.addToOrder}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Featured Specialties */}
        {featuredItems.length > 0 && !search && selectedTag === 'all' && (
          <section aria-labelledby="featured-heading">
            <div className="flex items-center justify-between mb-4">
              <h2 id="featured-heading" className="font-serif italic text-2xl text-[#1C1B19] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#D9A204]" />
                {t.menu.featuredTitle}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {featuredItems.slice(0, 4).map((item) => (
                <article
                  key={`feat-${item.id}`}
                  onClick={() => openItemModal(item)}
                  className="group rounded-2xl bg-white border border-[#1C1B19]/10 overflow-hidden hover:border-[#F2B705] transition-all cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3] bg-[#F3F1EC] relative overflow-hidden">
                    <img
                      src={item.image || FALLBACK_HERO}
                      alt={item.name[lang]}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display font-bold text-base text-[#1C1B19] leading-snug">
                        {item.name[lang]}
                      </h3>
                      <p className="text-xs text-[#57534E] mt-1 line-clamp-2">
                        {item.description[lang]}
                      </p>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-[#1C1B19]/8 flex items-center justify-between">
                      <span className="font-display font-bold text-base text-[#1C1B19] tabular-nums">
                        {formatPrice(item.price, storeInfo.currencySymbol, t.menu.consult, item.consultPrice)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (item.variations.length > 0) {
                            openItemModal(item);
                          } else {
                            addToCart(item);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] text-xs font-bold cursor-pointer"
                      >
                        + {t.menu.addToOrder}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Search & Tag Filters */}
        <section aria-label="Filtros del menú" className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#57534E] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.menu.searchPlaceholder}
              className="w-full min-h-[46px] pl-11 pr-4 py-2.5 rounded-xl bg-white border border-[#1C1B19]/12 text-sm text-[#1C1B19] placeholder:text-[#57534E] focus:outline-none focus:border-[#F2B705]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedTag('all')}
              className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedTag === 'all'
                  ? 'bg-[#1C1B19] text-white'
                  : 'bg-white border border-[#1C1B19]/10 text-[#57534E] hover:text-[#1C1B19]'
              }`}
            >
              {t.menu.allTags}
            </button>
            {FILTER_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag === selectedTag ? 'all' : tag)}
                className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedTag === tag
                    ? 'bg-[#F2B705] text-[#1C1B19]'
                    : 'bg-white border border-[#1C1B19]/10 text-[#57534E] hover:text-[#1C1B19]'
                }`}
              >
                {t.tags[tag]}
              </button>
            ))}
          </div>
        </section>

        {/* Empty filter state */}
        {itemsByCategory.size === 0 && (
          <div className="rounded-2xl bg-white border border-[#1C1B19]/10 p-10 text-center">
            <Coffee className="w-8 h-8 mx-auto text-[#57534E] mb-3" />
            <p className="text-sm font-medium text-[#1C1B19]">{t.menu.noResults}</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedTag('all');
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-[#1C1B19] text-white text-xs font-semibold cursor-pointer"
            >
              {t.menu.clearFilters}
            </button>
          </div>
        )}

        {/* Categorized Menu Sections */}
        <div className="space-y-12">
          {visibleCategories.map((cat) => {
            const catItems = itemsByCategory.get(cat.id);
            if (!catItems || catItems.length === 0) return null;

            return (
              <section
                key={cat.id}
                ref={(el) => {
                  sectionRefs.current[cat.id] = el;
                }}
                aria-labelledby={`heading-${cat.id}`}
                className="scroll-mt-20"
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 mb-5 border-b border-[#1C1B19]/12">
                  <div>
                    <h2
                      id={`heading-${cat.id}`}
                      className="font-serif italic text-2xl sm:text-3xl text-[#1C1B19] flex items-center gap-2.5"
                    >
                      <span aria-hidden="true">{cat.icon}</span>
                      <span>{cat.name[lang]}</span>
                    </h2>
                    {cat.subtitle && (
                      <p className="text-xs sm:text-sm text-[#57534E] mt-1">{cat.subtitle[lang]}</p>
                    )}
                  </div>
                  <span className="text-xs text-[#57534E] tabular-nums">
                    {catItems.length} {t.cart.itemsCount}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {catItems.map((item) => (
                    <article
                      key={item.id}
                      onClick={() => openItemModal(item)}
                      className={`rounded-2xl bg-white border border-[#1C1B19]/10 overflow-hidden transition-all cursor-pointer flex flex-col ${
                        item.soldOut
                          ? 'opacity-70'
                          : 'hover:border-[#F2B705] hover:-translate-y-0.5'
                      }`}
                    >
                      {/* Photo */}
                      <div className="aspect-[4/3] bg-[#F3F1EC] relative overflow-hidden">
                        <img
                          src={item.image || FALLBACK_HERO}
                          alt={item.name[lang]}
                          className={`w-full h-full object-cover ${item.soldOut ? 'grayscale' : ''}`}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                        {item.soldOut && (
                          <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                            <span className="px-3.5 py-1.5 rounded-lg bg-white text-[#1C1B19] text-xs font-bold uppercase tracking-wide">
                              {t.menu.soldOut}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Body */}
                      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="font-display font-bold text-base sm:text-lg text-[#1C1B19] leading-snug">
                              {item.name[lang]}
                            </h3>
                            {item.diagramKey && (
                              <DrinkMiniSVG diagramKey={item.diagramKey} size="sm" />
                            )}
                          </div>

                          <p className="mt-1.5 text-sm text-[#57534E] leading-relaxed line-clamp-2">
                            {item.description[lang]}
                          </p>

                          {/* Unboxed metadata with middot separator (Zero-Pill Rule) */}
                          {(item.variations.length > 0 || item.tags.length > 0) && (
                            <div className="mt-2.5 text-xs text-[#57534E] flex flex-wrap items-center gap-x-2 gap-y-1">
                              {item.variations.length > 0 && (
                                <span className="font-medium text-[#1C1B19]">
                                  {item.variations.map((v) => v.label[lang]).join(' · ')}
                                </span>
                              )}
                              {item.variations.length > 0 && item.tags.length > 0 && (
                                <span aria-hidden="true">/</span>
                              )}
                              <span>
                                {item.tags
                                  .slice(0, 3)
                                  .map((tg) => t.tags[tg])
                                  .join(' · ')}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 pt-3 border-t border-[#1C1B19]/8 flex items-center justify-between gap-3">
                          <span className="font-display text-lg font-extrabold text-[#1C1B19] tabular-nums">
                            {formatPrice(
                              item.price,
                              storeInfo.currencySymbol,
                              t.menu.consult,
                              item.consultPrice
                            )}
                          </span>

                          <button
                            type="button"
                            disabled={item.soldOut}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (item.variations.length > 0) {
                                openItemModal(item);
                              } else {
                                addToCart(item);
                              }
                            }}
                            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F2B705] hover:bg-[#D9A204] disabled:bg-[#E5E5E0] disabled:text-[#78716C] text-[#1C1B19] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {item.soldOut ? t.menu.soldOut : `+ ${t.menu.addToOrder}`}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <WavyDivider className="w-full h-5 my-4" />

        {/* SPECIAL SECTIONS FROM PAGE 1 & PAGE 2 */}
        <div className="space-y-8">
          {/* 1. Visual Drink Guide & Referencias */}
          <VisualDrinkGuide lang={lang} />

          {/* 2. Events, Wi-Fi, Vegan/GF Notice & Opening Hours */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Toresco en tus eventos */}
            <section className="rounded-2xl bg-white border border-[#1C1B19]/10 p-6 flex flex-col justify-between">
              <div>
                <h2 className="font-serif italic text-2xl text-[#1C1B19]">
                  {storeInfo.eventsTitle[lang]}
                </h2>
                <p className="text-sm text-[#57534E] mt-2">{t.menu.eventsSubtitle}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {storeInfo.eventsServices.map((srv, idx) => (
                    <span
                      key={idx}
                      className="px-3.5 py-1.5 rounded-xl bg-[#F2B705] text-[#1C1B19] text-xs font-bold"
                    >
                      {srv[lang]}
                    </span>
                  ))}
                </div>
              </div>
              <a
                href={normalizeWhatsappLink(
                  storeInfo.whatsapp,
                  `Hola TORESCO! Quisiera consultar por ${storeInfo.eventsTitle[lang]} ☕`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 min-h-[42px] px-4 py-2.5 rounded-xl bg-[#1C1B19] hover:bg-[#33312E] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#F2B705]" />
                <span>{t.menu.bookEvents} · {storeInfo.whatsapp}</span>
              </a>
            </section>

            {/* Wi-Fi & Dietary Note */}
            <section className="rounded-2xl bg-white border border-[#1C1B19]/10 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 mb-3">
                  <Wifi className="w-5 h-5 text-[#1C1B19]" />
                  <h2 className="font-display font-bold text-lg text-[#1C1B19]">
                    {t.menu.wifiTitle}
                  </h2>
                </div>
                <div className="rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/10 p-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#57534E]">{t.menu.wifiNetwork}:</span>
                    <span className="font-bold text-[#1C1B19]">{storeInfo.wifiNetwork}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#57534E]">{t.menu.wifiPassword}:</span>
                    <span className="font-mono font-bold text-[#1C1B19]">{storeInfo.wifiPassword}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyWifi}
                  className="mt-3 w-full min-h-[40px] px-4 py-2 rounded-xl border border-[#1C1B19]/15 bg-[#FAF9F6] hover:bg-[#F2B705]/25 text-xs font-semibold text-[#1C1B19] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {wifiCopied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{wifiCopied ? t.menu.copied : t.menu.copyWifi}</span>
                </button>
              </div>

              <div className="mt-5 pt-4 border-t border-[#1C1B19]/10 text-xs text-[#57534E]">
                <strong className="text-[#1C1B19]">{storeInfo.veganGlutenNote[lang]}</strong>
              </div>
            </section>

            {/* Opening Hours */}
            <section className="rounded-2xl bg-white border border-[#1C1B19]/10 p-6">
              <h2 className="font-display font-bold text-lg text-[#1C1B19] mb-3">
                {t.menu.hoursTitle}
              </h2>
              <ul className="space-y-2 text-xs">
                {storeInfo.schedule.map((day) => (
                  <li
                    key={day.day}
                    className="flex items-center justify-between gap-2 py-1 border-b border-[#1C1B19]/6 last:border-0"
                  >
                    <span className="font-semibold text-[#1C1B19]">
                      {t.menu.days[day.day]}
                    </span>
                    <span className="text-[#57534E] tabular-nums text-right">
                      {day.closed || day.shifts.length === 0
                        ? t.menu.closedLabel
                        : day.shifts.map((s) => `${s.open}–${s.close}`).join(' / ')}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* 3. Editorial Slogan & Google Reviews Card (Page 2 right-side layout) */}
          <section className="rounded-3xl bg-white border border-[#1C1B19]/10 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <TorescoCapsuleMark className="w-24 h-32 shrink-0" />
              <div className="text-center sm:text-left">
                <p className="font-serif italic text-2xl sm:text-3xl text-[#1C1B19] leading-snug text-balance">
                  {storeInfo.slogan[lang]}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-3 text-sm text-[#57534E]">
                  <a
                    href={`https://instagram.com/${storeInfo.instagram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#1C1B19] hover:underline"
                  >
                    <Instagram className="w-4 h-4" />
                    @{storeInfo.instagram}
                  </a>
                  <span aria-hidden="true">·</span>
                  <span>{storeInfo.emojiEquation}</span>
                </div>
                <p className="mt-2 text-xs text-[#57534E]">{storeInfo.communityText[lang]}</p>
              </div>
            </div>

            {/* Golden oval Gracias por visitarnos card */}
            <div className="rounded-[2.5rem] border-2 border-[#F2B705] bg-[#FAF9F6] p-6 sm:p-8 text-center flex flex-col items-center">
              <h2 className="font-serif italic text-2xl font-semibold text-[#1C1B19]">
                {t.menu.thanksTitle}
              </h2>
              <p className="text-sm font-medium text-[#1C1B19] mt-1">{t.menu.thanksQuestion}</p>
              <p className="text-xs text-[#57534E] mt-1">{t.menu.thanksCta}</p>
              {storeInfo.googleReviewsUrl && (
                <a
                  href={storeInfo.googleReviewsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] text-xs font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <Star className="w-4 h-4" />
                  <span>{t.menu.leaveReview}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 mt-12 pt-6">
        <WavyDivider className="w-full h-5 mb-6" thickness={4} />
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#57534E]">
          <div>
            <strong className="text-[#1C1B19]">{storeInfo.name}</strong> · {storeInfo.address}
          </div>
          <a
            href="/owner"
            className="text-[#57534E] hover:text-[#1C1B19] underline underline-offset-4"
          >
            {t.header.ownerAccess}
          </a>
        </div>
      </footer>

      {/* Floating "Meu pedido" bottom bar when cart has items */}
      {cartDetails.totalCount > 0 && !cartOpen && (
        <div className="fixed bottom-4 left-4 right-4 z-30 flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="pointer-events-auto w-full max-w-md min-h-[52px] px-5 py-3 rounded-2xl bg-[#1C1B19] hover:bg-[#33312E] text-white shadow-xl flex items-center justify-between gap-4 cursor-pointer transition-transform active:scale-[0.99]"
          >
            <span className="inline-flex items-center gap-2.5 text-sm font-bold">
              <span className="w-7 h-7 rounded-lg bg-[#F2B705] text-[#1C1B19] flex items-center justify-center text-xs font-extrabold tabular-nums">
                {cartDetails.totalCount}
              </span>
              <span>{t.cart.title}</span>
            </span>
            <span className="font-display text-base font-extrabold tabular-nums text-[#F2B705]">
              {formatPrice(cartDetails.total, storeInfo.currencySymbol)}
            </span>
          </button>
        </div>
      )}

      {/* Real-time Live Alert Toast from Owner Panel */}
      {liveAlert && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 right-4 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-[#1C1B19] text-white border border-[#F2B705] p-4 shadow-2xl"
        >
          <div className="flex items-start gap-3">
            {liveAlert.imageUrl ? (
              <img
                src={liveAlert.imageUrl}
                alt={liveAlert.title[lang] || liveAlert.title.es}
                className="w-14 h-14 rounded-xl object-cover shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-11 h-11 rounded-xl bg-[#F2B705] text-[#1C1B19] flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-sm font-bold text-[#F2B705] leading-snug">
                  {liveAlert.title[lang] || liveAlert.title.es}
                </p>
                <button
                  type="button"
                  onClick={onDismissLiveAlert}
                  className="text-white/70 hover:text-white cursor-pointer"
                  aria-label="Cerrar aviso"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-white/90 mt-1 leading-relaxed">
                {liveAlert.message[lang] || liveAlert.message.es}
              </p>
              {typeof liveAlert.price === 'number' && liveAlert.price > 0 && (
                <p className="text-xs font-bold text-[#F2B705] mt-1 tabular-nums">
                  {formatPrice(liveAlert.price, storeInfo.currencySymbol)}
                </p>
              )}
              {liveAlert.itemId && (
                <button
                  type="button"
                  onClick={() => {
                    const found = items.find((i) => i.id === liveAlert.itemId);
                    if (found) openItemModal(found);
                    onDismissLiveAlert();
                  }}
                  className="mt-2 text-xs font-bold underline text-[#F2B705] cursor-pointer"
                >
                  {lang === 'pt' ? 'Ver prato' : lang === 'en' ? 'View item' : 'Ver plato'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Item Detail Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden max-h-[90vh] flex flex-col border border-[#1C1B19]/10 shadow-2xl"
          >
            <div className="aspect-[16/10] bg-[#F3F1EC] relative shrink-0">
              <img
                src={selectedItem.image || FALLBACK_HERO}
                alt={selectedItem.name[lang]}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 text-[#1C1B19] flex items-center justify-center shadow-md cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-[#1C1B19]">
                    {selectedItem.name[lang]}
                  </h2>
                  <p className="text-sm text-[#57534E] mt-1.5 leading-relaxed">
                    {selectedItem.description[lang]}
                  </p>
                </div>
                {selectedItem.diagramKey && (
                  <DrinkMiniSVG diagramKey={selectedItem.diagramKey} size="md" />
                )}
              </div>

              {selectedItem.allergens[lang] && (
                <div className="text-xs text-[#57534E] pt-2 border-t border-[#1C1B19]/10">
                  <span className="font-semibold text-[#1C1B19]">{t.menu.allergensLabel}:</span>{' '}
                  {selectedItem.allergens[lang]}
                </div>
              )}

              {/* Variations selector */}
              {selectedItem.variations.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#1C1B19] mb-2">{t.menu.variations}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedItem.variations.map((v) => {
                      const active = modalVariationId === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setModalVariationId(v.id)}
                          className={`px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold text-left border transition-colors cursor-pointer flex items-center justify-between ${
                            active
                              ? 'border-[#1C1B19] bg-[#F2B705]/25 text-[#1C1B19]'
                              : 'border-[#1C1B19]/12 bg-[#FAF9F6] text-[#57534E]'
                          }`}
                        >
                          <span>{v.label[lang]}</span>
                          {v.priceDelta !== 0 && (
                            <span className="tabular-nums">
                              +{formatPrice(v.priceDelta, storeInfo.currencySymbol)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Share dish link */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => handleShareItem(selectedItem)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#1C1B19] cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{copiedItemId === selectedItem.id ? t.menu.linkCopied : t.menu.shareDish}</span>
                </button>
                <span className="font-display text-2xl font-extrabold text-[#1C1B19] tabular-nums">
                  {formatPrice(
                    selectedItem.price +
                      (selectedItem.variations.find((v) => v.id === modalVariationId)?.priceDelta || 0),
                    storeInfo.currencySymbol,
                    t.menu.consult,
                    selectedItem.consultPrice
                  )}
                </span>
              </div>
            </div>

            <div className="p-4 sm:p-6 border-t border-[#1C1B19]/10 bg-[#FAF9F6] flex items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-[#1C1B19]/15 bg-white">
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#1C1B19] cursor-pointer"
                  aria-label="Restar"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-bold tabular-nums">{modalQty}</span>
                <button
                  type="button"
                  onClick={() => setModalQty((q) => q + 1)}
                  className="w-11 h-11 flex items-center justify-center text-[#1C1B19] cursor-pointer"
                  aria-label="Sumar"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={selectedItem.soldOut}
                onClick={() => {
                  addToCart(selectedItem, modalVariationId, modalQty);
                  setSelectedItem(null);
                }}
                className="flex-1 min-h-[46px] px-5 py-3 rounded-xl bg-[#F2B705] hover:bg-[#D9A204] disabled:bg-[#E5E5E0] text-[#1C1B19] text-sm font-extrabold cursor-pointer"
              >
                {selectedItem.soldOut ? t.menu.soldOut : t.menu.addToOrder}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cart / "Meu pedido" Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex justify-end"
          onClick={() => setCartOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#FAF9F6] h-full flex flex-col border-l border-[#1C1B19]/10 shadow-2xl"
          >
            <div className="p-5 bg-white border-b border-[#1C1B19]/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#1C1B19]" />
                <h2 className="font-display text-xl font-extrabold text-[#1C1B19]">
                  {t.cart.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="w-10 h-10 rounded-full hover:bg-[#FAF9F6] flex items-center justify-center cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cartDetails.resolved.length === 0 ? (
                <div className="text-center py-12 text-sm text-[#57534E]">
                  <Coffee className="w-10 h-10 mx-auto mb-3 text-[#57534E]/60" />
                  <p>{t.cart.empty}</p>
                </div>
              ) : (
                <>
                  {cartDetails.resolved.map((row) => (
                    <div
                      key={row.cartKey}
                      className="rounded-2xl bg-white border border-[#1C1B19]/10 p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-sm text-[#1C1B19] truncate">
                          {row.item.name[lang]}
                        </h3>
                        {row.variation && (
                          <p className="text-xs text-[#57534E]">{row.variation.label[lang]}</p>
                        )}
                        <p className="text-xs font-bold text-[#1C1B19] mt-1 tabular-nums">
                          {row.item.consultPrice
                            ? t.menu.consult
                            : formatPrice(row.subtotal, storeInfo.currencySymbol)}
                        </p>
                      </div>

                      <div className="inline-flex items-center rounded-xl border border-[#1C1B19]/12 bg-[#FAF9F6] shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(row.cartKey, -1)}
                          className="w-9 h-9 flex items-center justify-center cursor-pointer"
                          aria-label="Restar"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold tabular-nums">
                          {row.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(row.cartKey, 1)}
                          className="w-9 h-9 flex items-center justify-center cursor-pointer"
                          aria-label="Sumar"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="space-y-3 pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#1C1B19] mb-1">
                        {t.cart.customerName}
                      </label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1C1B19]/12 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1C1B19] mb-1">
                        {t.cart.notesLabel}
                      </label>
                      <textarea
                        rows={2}
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder={t.cart.notesPlaceholder}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1C1B19]/12 text-sm"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {cartDetails.resolved.length > 0 && (
              <div className="p-5 bg-white border-t border-[#1C1B19]/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#57534E]">{t.cart.total}</span>
                  <span className="font-display text-2xl font-extrabold text-[#1C1B19] tabular-nums">
                    {formatPrice(cartDetails.total, storeInfo.currencySymbol)}
                  </span>
                </div>

                <a
                  href={normalizeWhatsappLink(storeInfo.whatsapp, buildOrderMessage())}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.cart.sendWhatsapp}</span>
                </a>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-[#1C1B19]/15 bg-[#FAF9F6] text-xs font-semibold text-[#1C1B19] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {summaryCopied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{summaryCopied ? t.cart.copiedSummary : t.cart.copySummary}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-[#1C1B19]/15 bg-[#FAF9F6] text-xs font-semibold text-[#57534E] hover:text-[#1C1B19] cursor-pointer"
                  >
                    {t.cart.clearOrder}
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
      <InstallAppModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        lang={lang}
        pwa={pwa}
      />
    </div>
  );
};
