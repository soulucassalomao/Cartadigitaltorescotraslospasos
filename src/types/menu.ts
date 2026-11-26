export type Language = 'es' | 'pt' | 'en';

export interface LocalizedText {
  es: string;
  pt: string;
  en: string;
}

export interface ItemVariation {
  id: string;
  label: LocalizedText;
  priceDelta: number; // Added to base item price (0 means included / same price)
}

export type ItemTag =
  | 'cafe'
  | 'frio'
  | 'caliente'
  | 'doce'
  | 'salgado'
  | 'infusao'
  | 'combo'
  | 'sem_gluten'
  | 'vegano'
  | 'vegetariano';

export interface MenuItem {
  id: string;
  categoryId: string;
  name: LocalizedText;
  description: LocalizedText;
  price: number; // ARS integer, 0 if consultPrice is true
  consultPrice?: boolean;
  image: string;
  diagramKey?: string;
  featured?: boolean;
  soldOut?: boolean;
  tags: ItemTag[];
  allergens: LocalizedText;
  variations: ItemVariation[];
  sortOrder: number;
}

export interface MenuCategory {
  id: string;
  group: 'bebidas' | 'comida' | 'especiales';
  name: LocalizedText;
  subtitle?: LocalizedText;
  icon: string;
  sortOrder: number;
  visible: boolean;
}

export interface Promo {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  badgeText: LocalizedText;
  discountPercent?: number;
  promoPrice?: number;
  itemId?: string;
  active: boolean;
  validUntil: string; // YYYY-MM-DD
}

export interface DayShift {
  open: string; // HH:mm
  close: string; // HH:mm
}

export interface DaySchedule {
  day: number; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  closed: boolean;
  shifts: DayShift[];
}

export interface StoreInfo {
  name: string;
  subtitle: LocalizedText;
  slogan: LocalizedText;
  emojiEquation: string;
  communityText: LocalizedText;
  veganGlutenNote: LocalizedText;
  logoUrl: string;
  whatsapp: string;
  deliveryUrl: string;
  address: string;
  mapsUrl: string;
  instagram: string;
  googleReviewsUrl: string;
  wifiNetwork: string;
  wifiPassword: string;
  eventsTitle: LocalizedText;
  eventsServices: LocalizedText[];
  timezone: string;
  currencySymbol: string;
  schedule: DaySchedule[];
}

export type AlertTemplateType = 'dish_of_day' | 'discount' | 'general';

export interface LiveAlert {
  id: string;
  type: AlertTemplateType;
  title: LocalizedText;
  message: LocalizedText;
  itemId?: string;
  itemName?: string;
  price?: number;
  imageUrl?: string;
  createdAt: string;
}

export interface MenuDatabase {
  storeInfo: StoreInfo;
  categories: MenuCategory[];
  items: MenuItem[];
  promos: Promo[];
  recentAlerts: LiveAlert[];
  updatedAt: string;
}

export interface CartItem {
  cartKey: string;
  itemId: string;
  variationId?: string;
  quantity: number;
}
