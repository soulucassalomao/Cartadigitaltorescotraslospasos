import type { Language, StoreInfo } from '../types/menu';

export function formatPrice(
  price: number,
  currencySymbol = '$',
  consultLabel = 'Consultar',
  consultPrice = false
): string {
  if (consultPrice || price <= 0) {
    return consultLabel;
  }
  return `${currencySymbol}${price.toLocaleString('es-AR')}`;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number(n));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function getStoreOpenStatus(storeInfo: StoreInfo, lang: Language) {
  const now = new Date();
  let localDay = now.getDay();
  let localMinutes = now.getHours() * 60 + now.getMinutes();

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: storeInfo.timezone || 'America/Argentina/Buenos_Aires',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const wk = parts.find((p) => p.type === 'weekday')?.value;
    const hr = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
    const mn = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    if (wk && wk in weekdayMap) localDay = weekdayMap[wk];
    if (!Number.isNaN(hr) && !Number.isNaN(mn)) {
      localMinutes = (hr === 24 ? 0 : hr) * 60 + mn;
    }
  } catch {
    // Fallback to device clock
  }

  const todaySchedule = storeInfo.schedule.find((d) => d.day === localDay);
  if (!todaySchedule || todaySchedule.closed || todaySchedule.shifts.length === 0) {
    return {
      isOpen: false,
      todayHoursText:
        lang === 'pt' ? 'Fechado hoje' : lang === 'en' ? 'Closed today' : 'Hoy cerrado',
    };
  }

  const isOpen = todaySchedule.shifts.some((s) => {
    const start = parseMinutes(s.open);
    const end = parseMinutes(s.close);
    return localMinutes >= start && localMinutes < end;
  });

  const formattedShifts = todaySchedule.shifts
    .map((s) => `${s.open}–${s.close}`)
    .join(' · ');

  return {
    isOpen,
    todayHoursText: `${formattedShifts} hs.`,
  };
}

export function normalizeWhatsappLink(phone: string, text?: string): string {
  const rawDigits = phone.replace(/[^\d]/g, '');
  const digits = rawDigits.length === 10 ? `549${rawDigits}` : rawDigits;
  const base = `https://wa.me/${digits}`;
  if (!text) return base;
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function optimizeImageFile(file: File, maxDim = 900, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}
