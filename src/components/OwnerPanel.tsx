import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Image as ImageIcon,
  Layers,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type {
  AlertTemplateType,
  ItemTag,
  Language,
  MenuCategory,
  MenuDatabase,
  MenuItem,
  Promo,
  StoreInfo,
} from '../types/menu';
import { getTranslations } from '../i18n/translations';
import { formatPrice, optimizeImageFile } from '../utils/menuHelpers';
import { TorescoCupLogo, WavyDivider } from './TorescoBrand';

interface OwnerPanelProps {
  menuData: MenuDatabase;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onMenuUpdated: (next: MenuDatabase) => void;
  onNavigatePublic: () => void;
  stats: { connectedClients: number; pushSubscribers: number };
}

type OwnerTab = 'items' | 'notifications' | 'promos' | 'categories' | 'store' | 'backup';

const ALL_TAGS: ItemTag[] = [
  'cafe',
  'frio',
  'caliente',
  'doce',
  'salgado',
  'infusao',
  'combo',
  'vegano',
  'sem_gluten',
  'vegetariano',
];

export const OwnerPanel: React.FC<OwnerPanelProps> = ({
  menuData,
  lang,
  onChangeLang,
  onMenuUpdated,
  onNavigatePublic,
  stats,
}) => {
  const t = getTranslations(lang);

  // Auth state (Bearer token kept strictly in JS memory, never localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isConfigured, setIsConfigured] = useState(true);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<OwnerTab>('items');
  const [linkCopied, setLinkCopied] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Items tab state
  const [itemSearch, setItemSearch] = useState('');
  const [itemCatFilter, setItemCatFilter] = useState<string>('all');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isNewItem, setIsNewItem] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [inlinePrices, setInlinePrices] = useState<Record<string, string>>({});

  // Notifications tab state
  const [notifType, setNotifType] = useState<AlertTemplateType>('dish_of_day');
  const [notifDishId, setNotifDishId] = useState<string>('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifImage, setNotifImage] = useState('');
  const [notifPrice, setNotifPrice] = useState<number | undefined>(undefined);
  const [notifSending, setNotifSending] = useState(false);

  // Promos tab state
  const [editingPromo, setEditingPromo] = useState<Promo | null>(null);

  // Categories tab state
  const [newCatNameEs, setNewCatNameEs] = useState('');
  const [newCatNamePt, setNewCatNamePt] = useState('');
  const [newCatNameEn, setNewCatNameEn] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('☕');
  const [newCatGroup, setNewCatGroup] = useState<'bebidas' | 'comida' | 'especiales'>('bebidas');

  // Store Info draft
  const [storeDraft, setStoreDraft] = useState<StoreInfo>(menuData.storeInfo);
  useEffect(() => {
    setStoreDraft(menuData.storeInfo);
  }, [menuData.storeInfo]);

  // Backup restore confirmation
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  useEffect(() => {
    fetch('/api/owner/auth-status')
      .then((r) => r.json())
      .then((data: { isConfigured: boolean }) => {
        setIsConfigured(data.isConfigured);
      })
      .catch(() => {})
      .finally(() => setAuthLoading(false));
  }, []);

  // Pre-fill notification template
  useEffect(() => {
    applyNotificationTemplate(notifType, notifDishId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifType, lang]);

  const applyNotificationTemplate = (type: AlertTemplateType, dishId: string) => {
    const item = menuData.items.find((i) => i.id === dishId);
    if (item) {
      setNotifImage(item.image);
      setNotifPrice(item.consultPrice ? undefined : item.price);
    } else {
      setNotifImage('');
      setNotifPrice(undefined);
    }

    const itemName = item ? item.name[lang] : '';
    const itemPrice = item && !item.consultPrice ? formatPrice(item.price, menuData.storeInfo.currencySymbol) : '';

    if (type === 'dish_of_day') {
      setNotifTitle(
        lang === 'pt'
          ? 'Prato do dia na TORESCO ☕'
          : lang === 'en'
          ? 'Dish of the day at TORESCO ☕'
          : 'Plato del día en TORESCO ☕'
      );
      setNotifMessage(
        item
          ? lang === 'pt'
            ? `Hoje recomendamos ${itemName} por ${itemPrice}. Esperamos você!`
            : lang === 'en'
            ? `Today’s pick: ${itemName} for ${itemPrice}. Come visit us!`
            : `Hoy te recomendamos ${itemName} a ${itemPrice}. ¡Te esperamos!`
          : lang === 'pt'
          ? 'Temos uma delícia recém-preparada esperando por você hoje.'
          : lang === 'en'
          ? 'We have a freshly prepared house special waiting for you today.'
          : 'Tenemos una especialidad recién preparada esperándote hoy.'
      );
    } else if (type === 'discount') {
      setNotifTitle(
        lang === 'pt'
          ? 'Desconto especial hoje ✨'
          : lang === 'en'
          ? 'Special discount today ✨'
          : 'Descuento especial hoy ✨'
      );
      setNotifMessage(
        item
          ? lang === 'pt'
            ? `Aproveite ${itemName} (${itemPrice}) com condição especial hoje!`
            : lang === 'en'
            ? `Enjoy ${itemName} (${itemPrice}) with a special offer today!`
            : `¡Aprovechá ${itemName} (${itemPrice}) con promo especial hoy!`
          : lang === 'pt'
          ? 'Passe no cafecito hoje e aproveite nossa promoção especial.'
          : lang === 'en'
          ? 'Stop by the café today and enjoy our special discount.'
          : 'Pasá por el cafecito hoy y aprovechá nuestro descuento especial.'
      );
    } else {
      setNotifTitle(
        lang === 'pt'
          ? 'Aviso da TORESCO 📖'
          : lang === 'en'
          ? 'Update from TORESCO 📖'
          : 'Aviso de TORESCO 📖'
      );
      setNotifMessage(
        lang === 'pt'
          ? 'Novidades no cafecito em Tras los Pasos. Venha tomar um café!'
          : lang === 'en'
          ? 'Fresh news from the café at Tras los Pasos. Come grab a coffee!'
          : 'Novedades en el cafecito de Tras los Pasos. ¡Vení por un café!'
      );
    }
  };

  const authedFetch = async (url: string, options: RequestInit = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
        Authorization: `Bearer ${token || ''}`,
      },
    });
    if (res.status === 401) {
      setToken(null);
      throw new Error('Session expired');
    }
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Request failed');
    }
    return res.json();
  };

  const handleSetupPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passwordInput.length < 4 || passwordInput !== confirmInput) {
      setAuthError(t.owner.passwordMismatch);
      return;
    }
    try {
      const res = await fetch('/api/owner/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || t.owner.wrongPassword);
        return;
      }
      setToken(data.token);
      setIsConfigured(true);
      setPasswordInput('');
      setConfirmInput('');
    } catch {
      setAuthError('Connection error');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/owner/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(t.owner.wrongPassword);
        return;
      }
      setToken(data.token);
      setPasswordInput('');
    } catch {
      setAuthError('Connection error');
    }
  };

  const handleCopyPanelLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/owner`);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  // === ITEMS CRUD ===
  const saveItemsList = async (nextItems: MenuItem[]) => {
    const updated = (await authedFetch('/api/owner/items', {
      method: 'PUT',
      body: JSON.stringify({ items: nextItems }),
    })) as MenuDatabase;
    onMenuUpdated(updated);
  };

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return [...menuData.items]
      .filter((item) => {
        if (itemCatFilter !== 'all' && item.categoryId !== itemCatFilter) return false;
        if (!q) return true;
        return (
          item.name.es.toLowerCase().includes(q) ||
          item.name.pt.toLowerCase().includes(q) ||
          item.name.en.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.categoryId !== b.categoryId) return a.categoryId.localeCompare(b.categoryId);
        return a.sortOrder - b.sortOrder;
      });
  }, [menuData.items, itemSearch, itemCatFilter]);

  const handleInlinePriceBlur = async (item: MenuItem) => {
    const raw = inlinePrices[item.id];
    if (raw === undefined) return;
    const parsed = Math.max(0, Math.round(Number(raw) || 0));
    if (parsed === item.price) return;
    const nextItems = menuData.items.map((i) =>
      i.id === item.id ? { ...i, price: parsed, consultPrice: parsed === 0 ? i.consultPrice : false } : i
    );
    await saveItemsList(nextItems);
    showToast(t.owner.items.save);
  };

  const toggleItemFlag = async (itemId: string, flag: 'featured' | 'soldOut') => {
    const nextItems = menuData.items.map((i) =>
      i.id === itemId ? { ...i, [flag]: !i[flag] } : i
    );
    await saveItemsList(nextItems);
  };

  const moveItem = async (item: MenuItem, dir: -1 | 1) => {
    const sameCat = [...menuData.items]
      .filter((i) => i.categoryId === item.categoryId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = sameCat.findIndex((i) => i.id === item.id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sameCat.length) return;
    const swapped = [...sameCat];
    [swapped[idx], swapped[targetIdx]] = [swapped[targetIdx], swapped[idx]];
    const reorderedMap = new Map(swapped.map((s, i) => [s.id, i + 1]));
    const nextItems = menuData.items.map((i) =>
      reorderedMap.has(i.id) ? { ...i, sortOrder: reorderedMap.get(i.id)! } : i
    );
    await saveItemsList(nextItems);
  };

  const openCreateItem = () => {
    setIsNewItem(true);
    setEditingItem({
      id: `item-${Date.now()}`,
      categoryId: menuData.categories[0]?.id || 'cat-cafe',
      name: { es: '', pt: '', en: '' },
      description: { es: '', pt: '', en: '' },
      price: 5000,
      consultPrice: false,
      image: '/src/assets/images/toresco_specialty_coffee_1795704556188.jpg',
      featured: false,
      soldOut: false,
      tags: ['cafe'],
      allergens: { es: '', pt: '', en: '' },
      variations: [],
      sortOrder: menuData.items.length + 1,
    });
  };

  const handleSaveEditingItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    const normalized: MenuItem = {
      ...editingItem,
      name: {
        es: editingItem.name.es || editingItem.name.pt || editingItem.name.en,
        pt: editingItem.name.pt || editingItem.name.es || editingItem.name.en,
        en: editingItem.name.en || editingItem.name.es || editingItem.name.pt,
      },
      description: {
        es: editingItem.description.es || editingItem.description.pt || editingItem.description.en,
        pt: editingItem.description.pt || editingItem.description.es || editingItem.description.en,
        en: editingItem.description.en || editingItem.description.es || editingItem.description.pt,
      },
    };
    const nextItems = isNewItem
      ? [...menuData.items, normalized]
      : menuData.items.map((i) => (i.id === normalized.id ? normalized : i));
    await saveItemsList(nextItems);
    setEditingItem(null);
    showToast(t.owner.items.save);
  };

  const handleDeleteItem = async (id: string) => {
    const nextItems = menuData.items.filter((i) => i.id !== id);
    await saveItemsList(nextItems);
    setDeleteConfirmId(null);
  };

  const handleItemPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingItem) return;
    try {
      const optimized = await optimizeImageFile(file, 900, 0.82);
      setEditingItem({ ...editingItem, image: optimized });
    } catch {
      // ignore invalid file
    }
  };

  // === NOTIFICATIONS ===
  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMessage.trim()) return;
    setNotifSending(true);
    try {
      const linkedItem = menuData.items.find((i) => i.id === notifDishId);
      const res = await authedFetch('/api/owner/notify', {
        method: 'POST',
        body: JSON.stringify({
          type: notifType,
          title: { es: notifTitle, pt: notifTitle, en: notifTitle },
          message: { es: notifMessage, pt: notifMessage, en: notifMessage },
          itemId: linkedItem?.id,
          itemName: linkedItem?.name[lang],
          price: notifPrice,
          imageUrl: notifImage,
        }),
      });
      if (res.alert) {
        onMenuUpdated({
          ...menuData,
          recentAlerts: [res.alert, ...(menuData.recentAlerts || [])].slice(0, 15),
        });
      }
      showToast(t.owner.notifications.sentSuccess);
    } finally {
      setNotifSending(false);
    }
  };

  // === PROMOS ===
  const savePromosList = async (nextPromos: Promo[]) => {
    const updated = (await authedFetch('/api/owner/promos', {
      method: 'PUT',
      body: JSON.stringify({ promos: nextPromos }),
    })) as MenuDatabase;
    onMenuUpdated(updated);
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPromo) return;
    const exists = menuData.promos.some((p) => p.id === editingPromo.id);
    const next = exists
      ? menuData.promos.map((p) => (p.id === editingPromo.id ? editingPromo : p))
      : [...menuData.promos, editingPromo];
    await savePromosList(next);
    setEditingPromo(null);
    showToast(t.owner.promos.savePromo);
  };

  // === CATEGORIES ===
  const saveCategoriesList = async (nextCategories: MenuCategory[]) => {
    const updated = (await authedFetch('/api/owner/categories', {
      method: 'PUT',
      body: JSON.stringify({ categories: nextCategories }),
    })) as MenuDatabase;
    onMenuUpdated(updated);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatNameEs.trim()) return;
    const cat: MenuCategory = {
      id: `cat-${Date.now()}`,
      group: newCatGroup,
      icon: newCatIcon || '☕',
      sortOrder: menuData.categories.length + 1,
      visible: true,
      name: {
        es: newCatNameEs.trim(),
        pt: newCatNamePt.trim() || newCatNameEs.trim(),
        en: newCatNameEn.trim() || newCatNameEs.trim(),
      },
    };
    await saveCategoriesList([...menuData.categories, cat]);
    setNewCatNameEs('');
    setNewCatNamePt('');
    setNewCatNameEn('');
  };

  const moveCategory = async (idx: number, dir: -1 | 1) => {
    const sorted = [...menuData.categories].sort((a, b) => a.sortOrder - b.sortOrder);
    const target = idx + dir;
    if (target < 0 || target >= sorted.length) return;
    [sorted[idx], sorted[target]] = [sorted[target], sorted[idx]];
    await saveCategoriesList(sorted);
  };

  // === STORE INFO ===
  const handleSaveStoreInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = (await authedFetch('/api/owner/store-info', {
      method: 'PUT',
      body: JSON.stringify({ storeInfo: storeDraft }),
    })) as MenuDatabase;
    onMenuUpdated(updated);
    showToast(t.owner.store.savedMsg);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const optimized = await optimizeImageFile(file, 400, 0.88);
      setStoreDraft({ ...storeDraft, logoUrl: optimized });
    } catch {
      // ignore
    }
  };

  // === BACKUP ===
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(menuData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `toresco-menu-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as MenuDatabase;
      const updated = (await authedFetch('/api/owner/import', {
        method: 'POST',
        body: JSON.stringify({ menu: parsed }),
      })) as MenuDatabase;
      onMenuUpdated(updated);
      showToast(t.owner.backup.importedOk);
    } catch {
      showToast(t.owner.backup.invalidFile);
    }
  };

  const handleRestoreDefaults = async () => {
    const updated = (await authedFetch('/api/owner/restore-default', {
      method: 'POST',
    })) as MenuDatabase;
    onMenuUpdated(updated);
    setRestoreConfirmOpen(false);
    showToast(t.owner.backup.importedOk);
  };

  // === AUTH GATE ===
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <TorescoCupLogo className="w-14 h-14 animate-pulse" />
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#1C1B19] flex flex-col justify-between p-4">
        <div className="max-w-4xl mx-auto w-full pt-2">
          <WavyDivider />
        </div>

        <main className="flex-1 flex items-center justify-center py-8">
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#1C1B19]/10 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#1C1B19]/10">
              <div className="inline-flex items-center gap-2">
                <TorescoCupLogo className="w-9 h-9" />
                <div>
                  <h1 className="font-display text-xl font-extrabold text-[#1C1B19]">
                    {menuData.storeInfo.name}
                  </h1>
                  <p className="text-xs text-[#57534E]">{t.owner.panelSubtitle}</p>
                </div>
              </div>
              <div className="inline-flex items-center rounded-lg border border-[#1C1B19]/12 bg-[#FAF9F6] p-0.5">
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

            <form
              onSubmit={isConfigured ? handleLogin : handleSetupPassword}
              className="mt-6 space-y-4"
            >
              <div className="flex items-center gap-2.5 text-[#1C1B19]">
                <Lock className="w-5 h-5 text-[#D9A204]" />
                <h2 className="font-display text-lg font-bold">
                  {isConfigured ? t.owner.loginTitle : t.owner.setupTitle}
                </h2>
              </div>
              <p className="text-xs text-[#57534E] leading-relaxed">
                {isConfigured ? t.owner.loginDesc : t.owner.setupDesc}
              </p>

              <div>
                <label className="block text-xs font-semibold text-[#1C1B19] mb-1">
                  {t.owner.passwordLabel}
                </label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/15 text-sm"
                />
              </div>

              {!isConfigured && (
                <div>
                  <label className="block text-xs font-semibold text-[#1C1B19] mb-1">
                    {t.owner.confirmPasswordLabel}
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmInput}
                    onChange={(e) => setConfirmInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/15 text-sm"
                  />
                </div>
              )}

              {authError && (
                <p className="text-xs font-semibold text-red-600">{authError}</p>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] font-extrabold text-sm cursor-pointer transition-colors"
              >
                {isConfigured ? t.owner.loginBtn : t.owner.createPasswordBtn}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-[#1C1B19]/10 text-center">
              <button
                type="button"
                onClick={onNavigatePublic}
                className="text-xs font-semibold text-[#57534E] hover:text-[#1C1B19] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t.owner.viewMenu}</span>
              </button>
            </div>
          </div>
        </main>

        <div className="max-w-4xl mx-auto w-full pb-2">
          <WavyDivider />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1B19] pb-16">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#1C1B19]/10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#FAF9F6] border border-[#1C1B19]/12 flex items-center justify-center shrink-0">
              <TorescoCupLogo className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-xl font-extrabold text-[#1C1B19]">
                  {menuData.storeInfo.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-md bg-[#F2B705]/30 text-[11px] font-bold text-[#1C1B19]">
                  {t.owner.panelSubtitle}
                </span>
              </div>
              <p className="text-xs text-[#57534E]">{menuData.storeInfo.subtitle[lang]}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* ES | PT | EN */}
            <div className="inline-flex items-center rounded-lg border border-[#1C1B19]/12 bg-[#FAF9F6] p-0.5">
              {(['es', 'pt', 'en'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md uppercase cursor-pointer ${
                    lang === code ? 'bg-[#F2B705] text-[#1C1B19]' : 'text-[#57534E]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyPanelLink}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#1C1B19]/15 bg-[#FAF9F6] hover:bg-[#F2B705]/20 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {linkCopied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{t.owner.copyPanelLink}</span>
            </button>

            <button
              type="button"
              onClick={onNavigatePublic}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#1C1B19] hover:bg-[#33312E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#F2B705]" />
              <span>{t.owner.viewMenu}</span>
            </button>

            <button
              type="button"
              onClick={() => setToken(null)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#1C1B19]/15 text-xs font-semibold text-[#57534E] hover:text-[#1C1B19] inline-flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.owner.logout}</span>
            </button>
          </div>
        </div>

        {/* 6 Management Tabs */}
        <div className="max-w-7xl mx-auto px-4 border-t border-[#1C1B19]/8 flex items-center gap-1 overflow-x-auto no-scrollbar py-2">
          {(
            [
              { id: 'items', label: t.owner.tabs.items, icon: Flame },
              { id: 'notifications', label: t.owner.tabs.notifications, icon: Bell },
              { id: 'promos', label: t.owner.tabs.promos, icon: Tag },
              { id: 'categories', label: t.owner.tabs.categories, icon: Layers },
              { id: 'store', label: t.owner.tabs.store, icon: Store },
              { id: 'backup', label: t.owner.tabs.backup, icon: Download },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#F2B705] text-[#1C1B19]'
                    : 'text-[#57534E] hover:text-[#1C1B19] hover:bg-[#FAF9F6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-[#1C1B19] text-white text-xs font-bold shadow-xl border border-[#F2B705]">
          {toastMsg}
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 pt-6">
        {/* === TAB 1: ITEMS === */}
        {activeTab === 'items' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    placeholder={t.owner.items.searchPlaceholder}
                    className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl bg-white border border-[#1C1B19]/12 text-sm"
                  />
                </div>
                <select
                  value={itemCatFilter}
                  onChange={(e) => setItemCatFilter(e.target.value)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#1C1B19]/12 text-sm font-medium"
                >
                  <option value="all">{t.owner.items.allCategories}</option>
                  {menuData.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.icon} {c.name[lang]}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={openCreateItem}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{t.owner.items.addBtn}</span>
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-[#1C1B19]/10 overflow-hidden">
              <div className="divide-y divide-[#1C1B19]/8">
                {filteredItems.map((item) => {
                  const cat = menuData.categories.find((c) => c.id === item.categoryId);
                  const draftPrice =
                    inlinePrices[item.id] !== undefined
                      ? inlinePrices[item.id]
                      : String(item.price);

                  return (
                    <div
                      key={item.id}
                      className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[#FAF9F6]/60"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.image}
                          alt={item.name[lang]}
                          className="w-14 h-12 rounded-xl object-cover bg-[#F3F1EC] shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <h3 className="font-display font-bold text-sm text-[#1C1B19] truncate">
                            {item.name[lang]}
                          </h3>
                          <p className="text-xs text-[#57534E] truncate">
                            {cat ? `${cat.icon} ${cat.name[lang]}` : item.categoryId}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Quick inline price editor */}
                        <div className="inline-flex items-center rounded-xl border border-[#1C1B19]/15 bg-[#FAF9F6] px-2.5 py-1">
                          <span className="text-xs text-[#57534E] mr-1">
                            {menuData.storeInfo.currencySymbol}
                          </span>
                          <input
                            type="number"
                            value={draftPrice}
                            onChange={(e) =>
                              setInlinePrices((p) => ({ ...p, [item.id]: e.target.value }))
                            }
                            onBlur={() => handleInlinePriceBlur(item)}
                            className="w-20 bg-transparent text-xs font-bold tabular-nums focus:outline-none"
                            aria-label={t.owner.items.price}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleItemFlag(item.id, 'featured')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                            item.featured
                              ? 'bg-[#F2B705]/30 border-[#F2B705] text-[#1C1B19]'
                              : 'bg-white border-[#1C1B19]/12 text-[#57534E]'
                          }`}
                        >
                          <Sparkles className="w-3 h-3 inline mr-1" />
                          {t.owner.items.featured}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleItemFlag(item.id, 'soldOut')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                            item.soldOut
                              ? 'bg-red-50 border-red-300 text-red-700'
                              : 'bg-white border-[#1C1B19]/12 text-[#57534E]'
                          }`}
                        >
                          {t.owner.items.soldOut}
                        </button>

                        <button
                          type="button"
                          onClick={() => moveItem(item, -1)}
                          className="w-8 h-8 rounded-lg border border-[#1C1B19]/12 flex items-center justify-center hover:bg-[#FAF9F6] cursor-pointer"
                          aria-label="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(item, 1)}
                          className="w-8 h-8 rounded-lg border border-[#1C1B19]/12 flex items-center justify-center hover:bg-[#FAF9F6] cursor-pointer"
                          aria-label="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIsNewItem(false);
                            setEditingItem(JSON.parse(JSON.stringify(item)));
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#1C1B19] text-white text-xs font-semibold cursor-pointer"
                        >
                          {t.owner.items.edit}
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(item.id)}
                          className="w-8 h-8 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                          aria-label={t.owner.items.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* === TAB 2: NOTIFICATIONS === */}
        {activeTab === 'notifications' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-5">
              {/* Live counters */}
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white border border-[#1C1B19]/10 p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#57534E]">
                    <Users className="w-4 h-4 text-[#D9A204]" />
                    <span>{t.owner.notifications.connectedClients}</span>
                  </div>
                  <p className="font-display text-3xl font-extrabold text-[#1C1B19] mt-2 tabular-nums">
                    {stats.connectedClients}
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-[#1C1B19]/10 p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#57534E]">
                    <Bell className="w-4 h-4 text-[#D9A204]" />
                    <span>{t.owner.notifications.pushSubscribers}</span>
                  </div>
                  <p className="font-display text-3xl font-extrabold text-[#1C1B19] mt-2 tabular-nums">
                    {stats.pushSubscribers}
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleSendNotification}
                className="rounded-2xl bg-white border border-[#1C1B19]/10 p-6 space-y-4"
              >
                <div>
                  <label className="block text-xs font-bold text-[#1C1B19] mb-2">
                    {t.owner.notifications.templatesTitle}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['dish_of_day', 'discount', 'general'] as AlertTemplateType[]).map(
                      (tpl) => (
                        <button
                          key={tpl}
                          type="button"
                          onClick={() => {
                            setNotifType(tpl);
                            applyNotificationTemplate(tpl, notifDishId);
                          }}
                          className={`py-2.5 px-3 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                            notifType === tpl
                              ? 'bg-[#F2B705] border-[#F2B705] text-[#1C1B19]'
                              : 'bg-[#FAF9F6] border-[#1C1B19]/12 text-[#57534E]'
                          }`}
                        >
                          {t.owner.notifications.templates[tpl]}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1C1B19] mb-1">
                    {t.owner.notifications.pickDish}
                  </label>
                  <select
                    value={notifDishId}
                    onChange={(e) => {
                      setNotifDishId(e.target.value);
                      applyNotificationTemplate(notifType, e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  >
                    <option value="">{t.owner.notifications.noDish}</option>
                    {menuData.items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name[lang]} —{' '}
                        {formatPrice(
                          item.price,
                          menuData.storeInfo.currencySymbol,
                          t.menu.consult,
                          item.consultPrice
                        )}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1C1B19] mb-1">
                    {t.owner.notifications.alertTitle}
                  </label>
                  <input
                    type="text"
                    required
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1C1B19] mb-1">
                    {t.owner.notifications.alertMessage}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={notifMessage}
                    onChange={(e) => setNotifMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={notifSending}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#1C1B19] hover:bg-[#33312E] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4 text-[#F2B705]" />
                  <span>{t.owner.notifications.sendNow}</span>
                </button>
              </form>
            </div>

            {/* Sent History */}
            <div className="lg:col-span-5 rounded-2xl bg-white border border-[#1C1B19]/10 p-6">
              <h2 className="font-display font-bold text-base text-[#1C1B19] mb-4">
                {t.owner.notifications.historyTitle}
              </h2>
              {menuData.recentAlerts.length === 0 ? (
                <p className="text-xs text-[#57534E]">{t.owner.notifications.noHistory}</p>
              ) : (
                <div className="space-y-3">
                  {menuData.recentAlerts.map((al) => (
                    <div
                      key={al.id}
                      className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/8 flex items-start gap-3"
                    >
                      {al.imageUrl && (
                        <img
                          src={al.imageUrl}
                          alt=""
                          className="w-11 h-11 rounded-lg object-cover shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-[#1C1B19]">
                          {al.title[lang] || al.title.es}
                        </p>
                        <p className="text-xs text-[#57534E] mt-0.5">
                          {al.message[lang] || al.message.es}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* === TAB 3: PROMOS === */}
        {activeTab === 'promos' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setEditingPromo({
                    id: `promo-${Date.now()}`,
                    title: { es: '', pt: '', en: '' },
                    description: { es: '', pt: '', en: '' },
                    badgeText: { es: 'Promo especial', pt: 'Promo especial', en: 'Special offer' },
                    promoPrice: 10000,
                    active: true,
                    validUntil: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
                  })
                }
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.owner.promos.newPromo}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {menuData.promos.map((promo) => (
                <div
                  key={promo.id}
                  className="rounded-2xl bg-white border border-[#1C1B19]/10 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#926B00]">
                        {promo.badgeText[lang]} · {promo.validUntil}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          savePromosList(
                            menuData.promos.map((p) =>
                              p.id === promo.id ? { ...p, active: !p.active } : p
                            )
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          promo.active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-[#FAF9F6] text-[#57534E] border border-[#1C1B19]/12'
                        }`}
                      >
                        {t.owner.promos.active}: {promo.active ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#1C1B19] mt-2">
                      {promo.title[lang]}
                    </h3>
                    <p className="text-xs text-[#57534E] mt-1">{promo.description[lang]}</p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#1C1B19]/8">
                    <span className="font-display font-extrabold text-base tabular-nums">
                      {promo.promoPrice
                        ? formatPrice(promo.promoPrice, menuData.storeInfo.currencySymbol)
                        : ''}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingPromo(JSON.parse(JSON.stringify(promo)))}
                        className="px-3 py-1.5 rounded-lg bg-[#1C1B19] text-white text-xs font-semibold cursor-pointer"
                      >
                        {t.owner.items.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          savePromosList(menuData.promos.filter((p) => p.id !== promo.id))
                        }
                        className="w-8 h-8 rounded-lg border border-red-200 text-red-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === TAB 4: CATEGORIES === */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 rounded-2xl bg-white border border-[#1C1B19]/10 divide-y divide-[#1C1B19]/8">
              {[...menuData.categories]
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((cat, idx, arr) => (
                  <div
                    key={cat.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{cat.icon}</span>
                      <div>
                        <input
                          type="text"
                          value={cat.name[lang]}
                          onChange={(e) => {
                            const val = e.target.value;
                            const next = arr.map((c) =>
                              c.id === cat.id
                                ? { ...c, name: { ...c.name, [lang]: val } }
                                : c
                            );
                            onMenuUpdated({ ...menuData, categories: next });
                          }}
                          onBlur={() => saveCategoriesList(menuData.categories)}
                          className="font-display font-bold text-sm text-[#1C1B19] bg-transparent border-b border-transparent focus:border-[#F2B705] focus:outline-none"
                        />
                        <p className="text-xs text-[#57534E]">
                          {t.owner.categories.groups[cat.group]}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          saveCategoriesList(
                            arr.map((c) =>
                              c.id === cat.id ? { ...c, visible: !c.visible } : c
                            )
                          )
                        }
                        className="px-3 py-1.5 rounded-lg border border-[#1C1B19]/12 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {cat.visible ? (
                          <Eye className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-[#57534E]" />
                        )}
                        <span>{t.owner.categories.visible}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => moveCategory(idx, -1)}
                        className="w-8 h-8 rounded-lg border border-[#1C1B19]/12 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCategory(idx, 1)}
                        className="w-8 h-8 rounded-lg border border-[#1C1B19]/12 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>

            <form
              onSubmit={handleAddCategory}
              className="lg:col-span-4 rounded-2xl bg-white border border-[#1C1B19]/10 p-5 space-y-3 h-fit"
            >
              <h2 className="font-display font-bold text-base text-[#1C1B19]">
                {t.owner.categories.newCategory}
              </h2>
              <div>
                <label className="block text-xs font-semibold mb-1">{t.owner.items.nameEs}</label>
                <input
                  type="text"
                  required
                  value={newCatNameEs}
                  onChange={(e) => setNewCatNameEs(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t.owner.items.namePt}</label>
                <input
                  type="text"
                  value={newCatNamePt}
                  onChange={(e) => setNewCatNamePt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t.owner.items.nameEn}</label>
                <input
                  type="text"
                  value={newCatNameEn}
                  onChange={(e) => setNewCatNameEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {t.owner.categories.icon}
                  </label>
                  <input
                    type="text"
                    value={newCatIcon}
                    onChange={(e) => setNewCatIcon(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {t.owner.categories.group}
                  </label>
                  <select
                    value={newCatGroup}
                    onChange={(e) =>
                      setNewCatGroup(e.target.value as 'bebidas' | 'comida' | 'especiales')
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  >
                    <option value="bebidas">{t.owner.categories.groups.bebidas}</option>
                    <option value="comida">{t.owner.categories.groups.comida}</option>
                    <option value="especiales">{t.owner.categories.groups.especiales}</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full min-h-[42px] rounded-xl bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] text-xs font-extrabold cursor-pointer"
              >
                {t.owner.categories.newCategory}
              </button>
            </form>
          </div>
        )}

        {/* === TAB 5: STORE INFO === */}
        {activeTab === 'store' && (
          <form
            onSubmit={handleSaveStoreInfo}
            className="rounded-2xl bg-white border border-[#1C1B19]/10 p-6 space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.brandName}</label>
                <input
                  type="text"
                  value={storeDraft.name}
                  onChange={(e) => setStoreDraft({ ...storeDraft, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.logoUpload}</label>
                <div className="flex items-center gap-3">
                  <label className="px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/15 text-xs font-semibold cursor-pointer inline-flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" />
                    <span>{t.owner.store.logoUpload}</span>
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={() => setStoreDraft({ ...storeDraft, logoUrl: '/icon.svg' })}
                    className="text-xs underline text-[#57534E] cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.sloganEs}</label>
                <input
                  type="text"
                  value={storeDraft.slogan.es}
                  onChange={(e) =>
                    setStoreDraft({
                      ...storeDraft,
                      slogan: { ...storeDraft.slogan, es: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.sloganPt}</label>
                <input
                  type="text"
                  value={storeDraft.slogan.pt}
                  onChange={(e) =>
                    setStoreDraft({
                      ...storeDraft,
                      slogan: { ...storeDraft.slogan, pt: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.sloganEn}</label>
                <input
                  type="text"
                  value={storeDraft.slogan.en}
                  onChange={(e) =>
                    setStoreDraft({
                      ...storeDraft,
                      slogan: { ...storeDraft.slogan, en: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.whatsapp}</label>
                <input
                  type="text"
                  value={storeDraft.whatsapp}
                  onChange={(e) => setStoreDraft({ ...storeDraft, whatsapp: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.deliveryUrl}</label>
                <input
                  type="url"
                  value={storeDraft.deliveryUrl}
                  onChange={(e) => setStoreDraft({ ...storeDraft, deliveryUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.address}</label>
                <input
                  type="text"
                  value={storeDraft.address}
                  onChange={(e) => setStoreDraft({ ...storeDraft, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.mapsUrl}</label>
                <input
                  type="url"
                  value={storeDraft.mapsUrl}
                  onChange={(e) => setStoreDraft({ ...storeDraft, mapsUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.instagram}</label>
                <input
                  type="text"
                  value={storeDraft.instagram}
                  onChange={(e) => setStoreDraft({ ...storeDraft, instagram: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.reviewsUrl}</label>
                <input
                  type="url"
                  value={storeDraft.googleReviewsUrl}
                  onChange={(e) =>
                    setStoreDraft({ ...storeDraft, googleReviewsUrl: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.wifiNetwork}</label>
                <input
                  type="text"
                  value={storeDraft.wifiNetwork}
                  onChange={(e) => setStoreDraft({ ...storeDraft, wifiNetwork: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.store.wifiPassword}</label>
                <input
                  type="text"
                  value={storeDraft.wifiPassword}
                  onChange={(e) => setStoreDraft({ ...storeDraft, wifiPassword: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
            </div>

            {/* Weekly Hours Editor */}
            <div className="pt-4 border-t border-[#1C1B19]/10">
              <h2 className="font-display font-bold text-base mb-3">
                {t.owner.store.hoursSection}
              </h2>
              <div className="space-y-2.5">
                {storeDraft.schedule.map((dayRow, idx) => (
                  <div
                    key={dayRow.day}
                    className="p-3 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/8 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-[140px]">
                      <input
                        type="checkbox"
                        checked={!dayRow.closed}
                        onChange={(e) => {
                          const next = [...storeDraft.schedule];
                          const isOpen = e.target.checked;
                          next[idx] = {
                            ...dayRow,
                            closed: !isOpen,
                            shifts:
                              isOpen && dayRow.shifts.length === 0
                                ? [{ open: '08:30', close: '12:30' }]
                                : dayRow.shifts,
                          };
                          setStoreDraft({ ...storeDraft, schedule: next });
                        }}
                      />
                      <span className="text-xs font-bold text-[#1C1B19]">
                        {t.menu.days[dayRow.day]}
                      </span>
                    </div>

                    {!dayRow.closed && (
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="text-[#57534E]">{t.owner.store.shift1}:</span>
                          <input
                            type="time"
                            value={dayRow.shifts[0]?.open || '08:30'}
                            onChange={(e) => {
                              const next = [...storeDraft.schedule];
                              const s0 = { ...(dayRow.shifts[0] || { open: '08:30', close: '12:30' }), open: e.target.value };
                              next[idx] = { ...dayRow, shifts: [s0, ...(dayRow.shifts.slice(1))] };
                              setStoreDraft({ ...storeDraft, schedule: next });
                            }}
                            className="px-2 py-1 rounded-lg bg-white border border-[#1C1B19]/12"
                          />
                          <span>-</span>
                          <input
                            type="time"
                            value={dayRow.shifts[0]?.close || '12:30'}
                            onChange={(e) => {
                              const next = [...storeDraft.schedule];
                              const s0 = { ...(dayRow.shifts[0] || { open: '08:30', close: '12:30' }), close: e.target.value };
                              next[idx] = { ...dayRow, shifts: [s0, ...(dayRow.shifts.slice(1))] };
                              setStoreDraft({ ...storeDraft, schedule: next });
                            }}
                            className="px-2 py-1 rounded-lg bg-white border border-[#1C1B19]/12"
                          />
                        </div>

                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="text-[#57534E]">{t.owner.store.shift2}:</span>
                          <input
                            type="time"
                            value={dayRow.shifts[1]?.open || ''}
                            onChange={(e) => {
                              const next = [...storeDraft.schedule];
                              const s0 = dayRow.shifts[0] || { open: '08:30', close: '12:30' };
                              const s1 = { open: e.target.value, close: dayRow.shifts[1]?.close || '21:00' };
                              next[idx] = { ...dayRow, shifts: e.target.value ? [s0, s1] : [s0] };
                              setStoreDraft({ ...storeDraft, schedule: next });
                            }}
                            className="px-2 py-1 rounded-lg bg-white border border-[#1C1B19]/12"
                          />
                          <span>-</span>
                          <input
                            type="time"
                            value={dayRow.shifts[1]?.close || ''}
                            onChange={(e) => {
                              const next = [...storeDraft.schedule];
                              const s0 = dayRow.shifts[0] || { open: '08:30', close: '12:30' };
                              const s1 = { open: dayRow.shifts[1]?.open || '16:30', close: e.target.value };
                              next[idx] = { ...dayRow, shifts: e.target.value ? [s0, s1] : [s0] };
                              setStoreDraft({ ...storeDraft, schedule: next });
                            }}
                            className="px-2 py-1 rounded-lg bg-white border border-[#1C1B19]/12"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[46px] px-6 py-3 rounded-xl bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{t.owner.store.saveStore}</span>
            </button>
          </form>
        )}

        {/* === TAB 6: BACKUP === */}
        {activeTab === 'backup' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-2xl bg-white border border-[#1C1B19]/10 p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-base text-[#1C1B19]">
                  {t.owner.backup.exportJson}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleExportJson}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1C1B19] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#F2B705]" />
                <span>{t.owner.backup.exportJson}</span>
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-[#1C1B19]/10 p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-base text-[#1C1B19]">
                  {t.owner.backup.importJson}
                </h2>
              </div>
              <label className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{t.owner.backup.importJson}</span>
                <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
              </label>
            </div>

            <div className="rounded-2xl bg-white border border-red-200 p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-base text-red-700">
                  {t.owner.backup.restoreDefaults}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRestoreConfirmOpen(true)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.owner.backup.restoreDefaults}</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* === MODAL: EDIT / CREATE ITEM === */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditingItem}
            className="w-full max-w-2xl bg-white rounded-3xl border border-[#1C1B19]/10 max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="p-5 border-b border-[#1C1B19]/10 flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-[#1C1B19]">
                {isNewItem ? t.owner.items.addBtn : editingItem.name[lang]}
              </h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="w-9 h-9 rounded-full hover:bg-[#FAF9F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">{t.owner.items.nameEs}</label>
                  <input
                    type="text"
                    required
                    value={editingItem.name.es}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        name: { ...editingItem.name, es: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.owner.items.namePt}</label>
                  <input
                    type="text"
                    value={editingItem.name.pt}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        name: { ...editingItem.name, pt: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.owner.items.nameEn}</label>
                  <input
                    type="text"
                    value={editingItem.name.en}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        name: { ...editingItem.name, en: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">{t.owner.items.descEs}</label>
                  <textarea
                    rows={2}
                    value={editingItem.description.es}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        description: { ...editingItem.description, es: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.owner.items.descPt}</label>
                  <textarea
                    rows={2}
                    value={editingItem.description.pt}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        description: { ...editingItem.description, pt: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.owner.items.descEn}</label>
                  <textarea
                    rows={2}
                    value={editingItem.description.en}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        description: { ...editingItem.description, en: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-bold mb-1">{t.owner.items.category}</label>
                  <select
                    value={editingItem.categoryId}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, categoryId: e.target.value })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                  >
                    {menuData.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.name[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">{t.owner.items.price}</label>
                  <input
                    type="number"
                    min={0}
                    value={editingItem.price}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, price: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm tabular-nums"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold pb-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingItem.consultPrice)}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, consultPrice: e.target.checked })
                    }
                  />
                  <span>{t.owner.items.consultPrice}</span>
                </label>
              </div>

              {/* Photo Upload + Optimization */}
              <div>
                <label className="block text-xs font-bold mb-1">{t.owner.items.photo}</label>
                <div className="flex items-center gap-3">
                  <img
                    src={editingItem.image}
                    alt=""
                    className="w-20 h-16 rounded-xl object-cover bg-[#F3F1EC]"
                    referrerPolicy="no-referrer"
                  />
                  <label className="px-4 py-2 rounded-xl border border-[#1C1B19]/15 bg-[#FAF9F6] text-xs font-semibold cursor-pointer inline-flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    <span>{t.owner.items.uploadPhoto}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleItemPhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="block text-xs font-bold mb-2">{t.owner.items.tags}</label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_TAGS.map((tg) => {
                    const checked = editingItem.tags.includes(tg);
                    return (
                      <button
                        key={tg}
                        type="button"
                        onClick={() => {
                          const nextTags = checked
                            ? editingItem.tags.filter((x) => x !== tg)
                            : [...editingItem.tags, tg];
                          setEditingItem({ ...editingItem, tags: nextTags });
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                          checked
                            ? 'bg-[#F2B705] border-[#F2B705] text-[#1C1B19]'
                            : 'bg-[#FAF9F6] border-[#1C1B19]/12 text-[#57534E]'
                        }`}
                      >
                        {t.tags[tg]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Allergens */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">{t.owner.items.allergensEs}</label>
                  <input
                    type="text"
                    value={editingItem.allergens.es}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        allergens: { ...editingItem.allergens, es: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.owner.items.allergensPt}</label>
                  <input
                    type="text"
                    value={editingItem.allergens.pt}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        allergens: { ...editingItem.allergens, pt: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.owner.items.allergensEn}</label>
                  <input
                    type="text"
                    value={editingItem.allergens.en}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        allergens: { ...editingItem.allergens, en: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-xs"
                  />
                </div>
              </div>

              {/* Variations */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold">{t.owner.items.variations}</label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingItem({
                        ...editingItem,
                        variations: [
                          ...editingItem.variations,
                          {
                            id: `var-${Date.now()}`,
                            label: { es: '', pt: '', en: '' },
                            priceDelta: 0,
                          },
                        ],
                      })
                    }
                    className="text-xs font-bold underline cursor-pointer"
                  >
                    + {t.owner.items.addVariation}
                  </button>
                </div>
                <div className="space-y-2">
                  {editingItem.variations.map((v, idx) => (
                    <div key={v.id} className="grid grid-cols-4 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="ES"
                        value={v.label.es}
                        onChange={(e) => {
                          const next = [...editingItem.variations];
                          next[idx] = { ...v, label: { ...v.label, es: e.target.value } };
                          setEditingItem({ ...editingItem, variations: next });
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#FAF9F6] border border-[#1C1B19]/12 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="PT"
                        value={v.label.pt}
                        onChange={(e) => {
                          const next = [...editingItem.variations];
                          next[idx] = { ...v, label: { ...v.label, pt: e.target.value } };
                          setEditingItem({ ...editingItem, variations: next });
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#FAF9F6] border border-[#1C1B19]/12 text-xs"
                      />
                      <input
                        type="number"
                        placeholder="+Precio"
                        value={v.priceDelta}
                        onChange={(e) => {
                          const next = [...editingItem.variations];
                          next[idx] = { ...v, priceDelta: Number(e.target.value) || 0 };
                          setEditingItem({ ...editingItem, variations: next });
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#FAF9F6] border border-[#1C1B19]/12 text-xs tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingItem({
                            ...editingItem,
                            variations: editingItem.variations.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-xs text-red-600 font-semibold cursor-pointer"
                      >
                        {t.owner.items.delete}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#1C1B19]/10 bg-[#FAF9F6] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-xl border border-[#1C1B19]/15 text-xs font-semibold cursor-pointer"
              >
                {t.owner.items.cancel}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#F2B705] hover:bg-[#D9A204] text-[#1C1B19] text-xs font-extrabold cursor-pointer"
              >
                {t.owner.items.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* === MODAL: EDIT PROMO === */}
      {editingPromo && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePromo}
            className="w-full max-w-lg bg-white rounded-3xl border border-[#1C1B19]/10 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold">{t.owner.promos.newPromo}</h2>
              <button
                type="button"
                onClick={() => setEditingPromo(null)}
                className="w-8 h-8 rounded-full hover:bg-[#FAF9F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder={t.owner.promos.titleEs}
                value={editingPromo.title.es}
                onChange={(e) =>
                  setEditingPromo({
                    ...editingPromo,
                    title: { ...editingPromo.title, es: e.target.value },
                  })
                }
                className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-xs"
              />
              <input
                type="text"
                placeholder={t.owner.promos.titlePt}
                value={editingPromo.title.pt}
                onChange={(e) =>
                  setEditingPromo({
                    ...editingPromo,
                    title: { ...editingPromo.title, pt: e.target.value },
                  })
                }
                className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-xs"
              />
              <input
                type="text"
                placeholder={t.owner.promos.titleEn}
                value={editingPromo.title.en}
                onChange={(e) =>
                  setEditingPromo({
                    ...editingPromo,
                    title: { ...editingPromo.title, en: e.target.value },
                  })
                }
                className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-xs"
              />
            </div>

            <textarea
              rows={2}
              placeholder={t.owner.promos.descEs}
              value={editingPromo.description.es}
              onChange={(e) =>
                setEditingPromo({
                  ...editingPromo,
                  description: {
                    es: e.target.value,
                    pt: editingPromo.description.pt || e.target.value,
                    en: editingPromo.description.en || e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-xs"
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t.owner.promos.promoPrice}
                </label>
                <input
                  type="number"
                  value={editingPromo.promoPrice || 0}
                  onChange={(e) =>
                    setEditingPromo({
                      ...editingPromo,
                      promoPrice: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t.owner.promos.validUntil}
                </label>
                <input
                  type="date"
                  value={editingPromo.validUntil}
                  onChange={(e) =>
                    setEditingPromo({ ...editingPromo, validUntil: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/12 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPromo(null)}
                className="px-4 py-2 rounded-xl border border-[#1C1B19]/15 text-xs font-semibold cursor-pointer"
              >
                {t.owner.items.cancel}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#F2B705] text-[#1C1B19] text-xs font-extrabold cursor-pointer"
              >
                {t.owner.promos.savePromo}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* === CONFIRM DELETE ITEM === */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 space-y-4">
            <p className="text-sm font-bold text-[#1C1B19]">{t.owner.items.confirmDelete}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 rounded-xl border border-[#1C1B19]/15 text-xs font-semibold cursor-pointer"
              >
                {t.owner.items.cancel}
              </button>
              <button
                type="button"
                onClick={() => handleDeleteItem(deleteConfirmId)}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
              >
                {t.owner.items.delete}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === CONFIRM RESTORE DEFAULTS === */}
      {restoreConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 space-y-4">
            <p className="text-sm font-bold text-[#1C1B19]">{t.owner.backup.restoreConfirm}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRestoreConfirmOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#1C1B19]/15 text-xs font-semibold cursor-pointer"
              >
                {t.owner.items.cancel}
              </button>
              <button
                type="button"
                onClick={handleRestoreDefaults}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
              >
                {t.owner.backup.restoreDefaults}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
