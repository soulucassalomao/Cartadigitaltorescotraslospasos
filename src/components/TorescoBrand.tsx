import React, { useState } from 'react';
import type { Language } from '../types/menu';
import { getTranslations } from '../i18n/translations';

export const TorescoCupLogo: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
    {/* Black & golden steam curls matching Page 2 top-left */}
    <path
      d="M28 36C28 31 38 30 38 24C38 19 29 19 29 13C29 8 36 6 42 7"
      stroke="#1C1B19"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M42 36C42 30 53 29 53 23C53 18 45 17 45 12"
      stroke="#F2B705"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    {/* Cup body */}
    <path
      d="M20 42H54V55C54 63.8366 46.8366 71 38 71H36C27.1634 71 20 63.8366 20 55V42Z"
      stroke="#1C1B19"
      strokeWidth="3"
      strokeLinejoin="round"
      fill="#FFFFFF"
    />
    {/* Handle */}
    <path
      d="M54 46H59C62.866 46 66 49.134 66 53C66 56.866 62.866 60 59 60H54"
      stroke="#1C1B19"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export const TorescoBikeWave: React.FC<{ className?: string }> = ({ className = 'w-full' }) => (
  <svg viewBox="0 0 720 76" fill="none" className={className} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    {/* Bicycle sitting on the golden wave */}
    <g transform="translate(460, 4)" stroke="#1C1B19" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="24" cy="40" r="18" />
      <circle cx="24" cy="40" r="14" strokeWidth="1" strokeDasharray="2 3" />
      <circle cx="96" cy="40" r="18" />
      <circle cx="96" cy="40" r="14" strokeWidth="1" strokeDasharray="2 3" />
      <path d="M24 40L48 40L64 18H38L24 40Z" />
      <path d="M64 18L84 10M84 10H92M84 10L96 40" />
      <path d="M38 18L34 11H28" />
      <circle cx="52" cy="40" r="3" fill="#1C1B19" />
    </g>
    {/* Golden wave */}
    <path
      d="M0 60C30 48 60 72 90 60C120 48 150 72 180 60C210 48 240 72 270 60C300 48 330 72 360 60C390 48 420 72 450 60C480 48 510 72 540 60C570 48 600 72 630 60C660 48 690 72 720 60"
      stroke="#F2B705"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
  </svg>
);

export const WavyDivider: React.FC<{ className?: string; thickness?: number }> = ({
  className = 'w-full h-5',
  thickness = 3,
}) => (
  <svg viewBox="0 0 600 20" fill="none" className={className} preserveAspectRatio="none" aria-hidden="true">
    <path
      d="M0 10C25 2 50 18 75 10C100 2 125 18 150 10C175 2 200 18 225 10C250 2 275 18 300 10C325 2 350 18 375 10C400 2 425 18 450 10C475 2 500 18 525 10C550 2 575 18 600 10"
      stroke="#F2B705"
      strokeWidth={thickness}
      strokeLinecap="round"
    />
  </svg>
);

export const TorescoCapsuleMark: React.FC<{ className?: string }> = ({ className = 'w-28 h-36' }) => (
  <svg viewBox="0 0 120 156" fill="none" className={className} aria-hidden="true">
    {/* Dotted pattern */}
    <g fill="#1C1B19" fillOpacity="0.28">
      {[0, 1, 2, 3, 4].map((col) =>
        [0, 1, 2, 3, 4, 5, 6].map((row) => (
          <circle key={`${col}-${row}`} cx={62 + col * 10} cy={46 + row * 11} r="1.7" />
        ))
      )}
    </g>
    {/* Vertical capsule outline */}
    <rect x="10" y="14" width="54" height="106" rx="27" stroke="#1C1B19" strokeWidth="3.5" fill="#FAF9F6" />
    {/* Steam inside capsule */}
    <path d="M27 58C27 51 33 48 33 41" stroke="#1C1B19" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M37 58C37 51 43 48 43 41" stroke="#1C1B19" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M47 58C47 51 53 48 53 41" stroke="#1C1B19" strokeWidth="2.4" strokeLinecap="round" />
    {/* Cup inside capsule */}
    <path d="M22 68H48V82C48 89 42.5 94 35 94C27.5 94 22 89 22 82V68Z" stroke="#1C1B19" strokeWidth="2.8" fill="#FFFFFF" />
    <path d="M48 72H52C54.5 72 56.5 74 56.5 76.5C56.5 79 54.5 81 52 81H48" stroke="#1C1B19" strokeWidth="2.5" />
    <path d="M23 79H47V82C47 88 42 93 35 93C28 93 23 88 23 82V79Z" fill="#1C1B19" />
    {/* Bold T */}
    <text x="84" y="96" textAnchor="middle" fontFamily="Outfit, sans-serif" fontWeight="800" fontSize="34" fill="#1C1B19">
      T
    </text>
  </svg>
);

interface DrinkLayerSpec {
  key: string;
  label: { es: string; pt: string; en: string };
  hot: boolean;
  iced: boolean;
  tall?: boolean;
  layers: { color: string; height: number; pattern?: 'dots' | 'stripes' | 'foam' | 'berries' | 'citrus' | 'ice' }[];
}

const DRINK_DIAGRAMS: DrinkLayerSpec[] = [
  {
    key: 'espresso',
    label: { es: 'Espresso', pt: 'Espresso', en: 'Espresso' },
    hot: true,
    iced: false,
    layers: [{ color: '#1C1B19', height: 48 }],
  },
  {
    key: 'americano',
    label: { es: 'Americano', pt: 'Americano', en: 'Americano' },
    hot: true,
    iced: true,
    layers: [
      { color: '#1C1B19', height: 24 },
      { color: '#38BDF8', height: 34, pattern: 'ice' },
    ],
  },
  {
    key: 'doble-espresso',
    label: { es: 'Doble Espresso', pt: 'Espresso Duplo', en: 'Double Espresso' },
    hot: true,
    iced: false,
    layers: [{ color: '#1C1B19', height: 58 }],
  },
  {
    key: 'cortado',
    label: { es: 'Cortado', pt: 'Cortado', en: 'Cortado' },
    hot: true,
    iced: false,
    layers: [
      { color: '#1C1B19', height: 30 },
      { color: '#E5E7EB', height: 24, pattern: 'dots' },
    ],
  },
  {
    key: 'cafe-con-leche',
    label: { es: 'Café con Leche', pt: 'Café com Leite', en: 'Coffee w/ Milk' },
    hot: true,
    iced: false,
    layers: [
      { color: '#1C1B19', height: 28 },
      { color: '#F3F4F6', height: 30, pattern: 'dots' },
    ],
  },
  {
    key: 'latte',
    label: { es: 'Latte', pt: 'Latte', en: 'Latte' },
    hot: true,
    iced: true,
    layers: [
      { color: '#1C1B19', height: 18 },
      { color: '#F3F4F6', height: 30, pattern: 'dots' },
      { color: '#FFFFFF', height: 12, pattern: 'foam' },
    ],
  },
  {
    key: 'flat-white',
    label: { es: 'Flat White', pt: 'Flat White', en: 'Flat White' },
    hot: true,
    iced: true,
    layers: [
      { color: '#1C1B19', height: 28 },
      { color: '#F3F4F6', height: 22, pattern: 'dots' },
      { color: '#FFFFFF', height: 8, pattern: 'foam' },
    ],
  },
  {
    key: 'pistacho-latte',
    label: { es: 'Pistacho Latte', pt: 'Pistache Latte', en: 'Pistachio Latte' },
    hot: true,
    iced: false,
    layers: [
      { color: '#A3E635', height: 16 },
      { color: '#1C1B19', height: 16 },
      { color: '#F3F4F6', height: 18, pattern: 'dots' },
      { color: '#D9F99D', height: 10, pattern: 'foam' },
    ],
  },
  {
    key: 'cafe-marroc',
    label: { es: 'Café Marroc', pt: 'Café Marroc', en: 'Marroc Coffee' },
    hot: true,
    iced: false,
    layers: [
      { color: '#B45309', height: 18, pattern: 'stripes' },
      { color: '#1C1B19', height: 16 },
      { color: '#F3F4F6', height: 18, pattern: 'dots' },
      { color: '#FFFFFF', height: 8, pattern: 'foam' },
    ],
  },
  {
    key: 'caramel-latte',
    label: { es: 'Caramel Latte', pt: 'Caramel Latte', en: 'Caramel Latte' },
    hot: true,
    iced: true,
    layers: [
      { color: '#F59E0B', height: 14 },
      { color: '#1C1B19', height: 16 },
      { color: '#F3F4F6', height: 20, pattern: 'dots' },
      { color: '#FFFFFF', height: 10, pattern: 'foam' },
    ],
  },
  {
    key: 'cappuccino',
    label: { es: 'Cappuccino', pt: 'Cappuccino', en: 'Cappuccino' },
    hot: true,
    iced: false,
    layers: [
      { color: '#451A03', height: 12 },
      { color: '#1C1B19', height: 18 },
      { color: '#F3F4F6', height: 16, pattern: 'dots' },
      { color: '#FFFFFF', height: 14, pattern: 'foam' },
    ],
  },
  {
    key: 'coco-cappuccino',
    label: { es: 'Coco Cappuccino', pt: 'Coco Cappuccino', en: 'Coconut Cappuccino' },
    hot: true,
    iced: false,
    layers: [
      { color: '#78350F', height: 12 },
      { color: '#451A03', height: 10 },
      { color: '#1C1B19', height: 14 },
      { color: '#F3F4F6', height: 14, pattern: 'dots' },
      { color: '#FFFFFF', height: 10, pattern: 'foam' },
    ],
  },
  {
    key: 'matcha-latte',
    label: { es: 'Matcha Latte', pt: 'Matcha Latte', en: 'Matcha Latte' },
    hot: true,
    iced: false,
    layers: [
      { color: '#4D7C0F', height: 28 },
      { color: '#F3F4F6', height: 22, pattern: 'dots' },
      { color: '#FFFFFF', height: 10, pattern: 'foam' },
    ],
  },
  {
    key: 'matcha-caramel-latte',
    label: { es: 'Matcha Caramel', pt: 'Matcha Caramel', en: 'Matcha Caramel' },
    hot: false,
    iced: true,
    tall: true,
    layers: [
      { color: '#F59E0B', height: 14 },
      { color: '#4D7C0F', height: 24 },
      { color: '#F9FAFB', height: 20, pattern: 'ice' },
      { color: '#FFFFFF', height: 10, pattern: 'foam' },
    ],
  },
  {
    key: 'espresso-tonic',
    label: { es: 'Espresso Tonic', pt: 'Espresso Tônica', en: 'Espresso Tonic' },
    hot: false,
    iced: true,
    tall: true,
    layers: [
      { color: '#BAE6FD', height: 34, pattern: 'citrus' },
      { color: '#1C1B19', height: 26 },
    ],
  },
  {
    key: 'pistachoso',
    label: { es: 'Pistachoso', pt: 'Pistachoso', en: 'Pistachoso' },
    hot: false,
    iced: true,
    tall: true,
    layers: [
      { color: '#A3E635', height: 16 },
      { color: '#1C1B19', height: 18 },
      { color: '#F9FAFB', height: 20, pattern: 'ice' },
      { color: '#D9F99D', height: 12, pattern: 'foam' },
    ],
  },
  {
    key: 'infusion-hebras',
    label: { es: 'Infusión en hebras', pt: 'Infusão em folhas', en: 'Loose-Leaf Tea' },
    hot: true,
    iced: true,
    layers: [{ color: '#B91C1C', height: 54 }],
  },
  {
    key: 'chocolatada',
    label: { es: 'Chocolatada', pt: 'Chocolatada', en: 'Chocolate Milk' },
    hot: true,
    iced: true,
    layers: [
      { color: '#92400E', height: 46 },
      { color: '#FFFFFF', height: 12, pattern: 'foam' },
    ],
  },
  {
    key: 'cococcino',
    label: { es: 'Cococcino', pt: 'Cococcino', en: 'Cococcino' },
    hot: false,
    iced: true,
    tall: true,
    layers: [
      { color: '#78350F', height: 14 },
      { color: '#451A03', height: 12 },
      { color: '#1C1B19', height: 16 },
      { color: '#F9FAFB', height: 16 },
      { color: '#FFFFFF', height: 10, pattern: 'foam' },
    ],
  },
  {
    key: 'frappuccino',
    label: { es: 'Frappuccino', pt: 'Frappuccino', en: 'Frappuccino' },
    hot: false,
    iced: true,
    tall: true,
    layers: [
      { color: '#451A03', height: 16 },
      { color: '#1C1B19', height: 32 },
      { color: '#FFFFFF', height: 16, pattern: 'foam' },
    ],
  },
  {
    key: 'submarino',
    label: { es: 'Submarino', pt: 'Submarino', en: 'Submarino' },
    hot: true,
    iced: false,
    tall: true,
    layers: [
      { color: '#451A03', height: 22 },
      { color: '#78350F', height: 30 },
      { color: '#F3F4F6', height: 12 },
    ],
  },
  {
    key: 'jugo-naranja',
    label: { es: 'Jugo de naranja', pt: 'Suco de laranja', en: 'Orange Juice' },
    hot: false,
    iced: true,
    tall: true,
    layers: [{ color: '#FB923C', height: 58, pattern: 'ice' }],
  },
  {
    key: 'licuado-agua',
    label: { es: 'Licuado al agua', pt: 'Vitamina na água', en: 'Water Smoothie' },
    hot: false,
    iced: true,
    tall: true,
    layers: [{ color: '#FDE047', height: 58, pattern: 'ice' }],
  },
  {
    key: 'licuado-leche',
    label: { es: 'Licuado con leche', pt: 'Vitamina com leite', en: 'Milk Smoothie' },
    hot: false,
    iced: true,
    tall: true,
    layers: [{ color: '#FEF08A', height: 58, pattern: 'ice' }],
  },
];

const REFERENCES_LEGEND = [
  { color: '#1C1B19', label: { es: 'Espresso', pt: 'Espresso', en: 'Espresso' } },
  { color: '#B91C1C', label: { es: 'Infusión en hebras', pt: 'Infusão em folhas', en: 'Loose-leaf tea' } },
  { color: '#4D7C0F', label: { es: 'Matcha', pt: 'Matcha', en: 'Matcha' } },
  { color: '#FFFFFF', border: true, label: { es: 'Leche', pt: 'Leite', en: 'Milk' } },
  { color: '#E5E7EB', label: { es: 'Leche vaporizada', pt: 'Leite vaporizado', en: 'Steamed milk' } },
  { color: '#92400E', label: { es: 'Chocolatada', pt: 'Achocolatado', en: 'Cocoa milk' } },
  { color: '#BAE6FD', label: { es: 'Agua Tónica', pt: 'Água Tônica', en: 'Tonic water' } },
  { color: '#38BDF8', label: { es: 'Agua', pt: 'Água', en: 'Water' } },
  { color: '#FB923C', label: { es: 'Jugo de naranja', pt: 'Suco de laranja', en: 'Orange juice' } },
  { color: '#FDE047', label: { es: 'Licuado al agua', pt: 'Vitamina na água', en: 'Water smoothie' } },
  { color: '#FEF08A', label: { es: 'Licuado con leche', pt: 'Vitamina com leite', en: 'Milk smoothie' } },
  { color: '#B45309', label: { es: 'Bombón Marroc', pt: 'Bombom Marroc', en: 'Marroc praline' } },
  { color: '#A3E635', label: { es: 'Pistacho', pt: 'Pistache', en: 'Pistachio' } },
  { color: '#F59E0B', label: { es: 'Caramelo', pt: 'Caramelo', en: 'Caramel' } },
  { color: '#451A03', label: { es: 'Chocolate', pt: 'Chocolate', en: 'Chocolate' } },
  { color: '#78350F', label: { es: 'Coco', pt: 'Coco', en: 'Coconut' } },
  { color: '#D9F99D', label: { es: 'Salsa de pistacho', pt: 'Calda de pistache', en: 'Pistachio drizzle' } },
  { color: '#F3F4F6', border: true, label: { es: 'Espuma de leche', pt: 'Espuma de leite', en: 'Milk foam' } },
  { color: '#FACC15', label: { es: 'Rodajas de cítricos', pt: 'Rodelas cítricas', en: 'Citrus slices' } },
];

export const DrinkMiniSVG: React.FC<{ diagramKey?: string; size?: 'sm' | 'md' }> = ({
  diagramKey,
  size = 'sm',
}) => {
  const spec = DRINK_DIAGRAMS.find((d) => d.key === diagramKey);
  if (!spec) return null;

  const totalH = spec.layers.reduce((acc, l) => acc + l.height, 0);
  let yCursor = 16;

  return (
    <svg
      viewBox="0 0 64 82"
      className={size === 'sm' ? 'w-12 h-14 shrink-0' : 'w-16 h-20 shrink-0'}
      aria-hidden="true"
    >
      {/* Glass/Cup clip path */}
      <defs>
        <clipPath id={`cup-${spec.key}-${size}`}>
          {spec.tall ? (
            <path d="M16 14H48L44 72H20L16 14Z" />
          ) : (
            <path d="M14 20H46V52C46 62 39 68 30 68C21 68 14 62 14 52V20Z" />
          )}
        </clipPath>
      </defs>

      <g clipPath={`url(#cup-${spec.key}-${size})`}>
        {(() => {
          const usableHeight = spec.tall ? 58 : 48;
          yCursor = spec.tall ? 14 : 20;
          return spec.layers.map((layer, idx) => {
            const h = (layer.height / totalH) * usableHeight;
            const rectY = yCursor;
            yCursor += h;
            return (
              <g key={idx}>
                <rect x="10" y={rectY} width="46" height={h + 0.5} fill={layer.color} />
                {layer.pattern === 'foam' && (
                  <g fill="none" stroke="#1C1B19" strokeWidth="1.2" opacity="0.55">
                    <circle cx="24" cy={rectY + h / 2} r="2.2" />
                    <circle cx="31" cy={rectY + h / 2} r="2.2" />
                    <circle cx="38" cy={rectY + h / 2} r="2.2" />
                  </g>
                )}
                {layer.pattern === 'ice' && (
                  <g fill="none" stroke="#1C1B19" strokeWidth="1.2" opacity="0.55">
                    <rect x="24" y={rectY + 6} width="8" height="8" rx="1.5" transform={`rotate(12 28 ${rectY + 10})`} />
                    <rect x="33" y={rectY + 16} width="7" height="7" rx="1.5" transform={`rotate(-15 36 ${rectY + 19})`} />
                  </g>
                )}
              </g>
            );
          });
        })()}
      </g>

      {/* Cup outline */}
      {spec.tall ? (
        <path d="M16 14H48L44 72H20L16 14Z" stroke="#1C1B19" strokeWidth="2.4" fill="none" strokeLinejoin="round" />
      ) : (
        <>
          <path
            d="M14 20H46V52C46 62 39 68 30 68C21 68 14 62 14 52V20Z"
            stroke="#1C1B19"
            strokeWidth="2.4"
            fill="none"
            strokeLinejoin="round"
          />
          <path d="M46 26H50C53 26 55 28.5 55 31.5C55 34.5 53 37 50 37H46" stroke="#1C1B19" strokeWidth="2.4" fill="none" />
        </>
      )}

      {/* Hot / Cold badge circle */}
      {spec.hot && (
        <g transform="translate(8, 6)">
          <circle cx="8" cy="8" r="7.5" fill="#FFFFFF" stroke="#1C1B19" strokeWidth="1.4" />
          <path d="M6 11C6 8.5 8 8 8 5.5M10 11C10 8.5 12 8 12 5.5" stroke="#1C1B19" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )}
      {spec.iced && (
        <g transform={`translate(${spec.hot ? 25 : 8}, 6)`}>
          <circle cx="8" cy="8" r="7.5" fill="#E0F2FE" stroke="#1C1B19" strokeWidth="1.4" />
          <path d="M8 3.5V12.5M4 6L12 10M12 6L4 10" stroke="#0284C7" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};

export const VisualDrinkGuide: React.FC<{ lang: Language }> = ({ lang }) => {
  const t = getTranslations(lang);
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? DRINK_DIAGRAMS : DRINK_DIAGRAMS.slice(0, 12);

  return (
    <section className="rounded-2xl border border-[#1C1B19]/10 bg-white p-6 md:p-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-serif italic text-2xl md:text-3xl text-[#1C1B19]">
            {t.menu.visualGuideTitle}
          </h2>
          <p className="text-sm text-[#57534E] mt-1">{t.menu.visualGuideSubtitle}</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#57534E]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full border border-[#1C1B19] inline-flex items-center justify-center text-[9px]">♨</span>
            {t.menu.hotIcon}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full border border-[#1C1B19] bg-[#E0F2FE] inline-flex items-center justify-center text-[9px] text-[#0284C7]">❄</span>
            {t.menu.icedIcon}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
        {shown.map((drink) => (
          <div
            key={drink.key}
            className="flex flex-col items-center text-center p-2.5 rounded-xl bg-[#FAF9F6] border border-[#1C1B19]/6"
          >
            <DrinkMiniSVG diagramKey={drink.key} size="sm" />
            <span className="mt-2 text-xs font-medium text-[#1C1B19] leading-tight">
              {drink.label[lang]}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 flex justify-center">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#1C1B19]/15 bg-[#FAF9F6] hover:bg-[#F2B705]/20 text-[#1C1B19] transition-colors cursor-pointer whitespace-nowrap"
        >
          {expanded
            ? lang === 'pt'
              ? 'Ver menos preparos'
              : lang === 'en'
              ? 'Show fewer diagrams'
              : 'Ver menos preparaciones'
            : lang === 'pt'
            ? `Ver todos os ${DRINK_DIAGRAMS.length} preparos`
            : lang === 'en'
            ? `View all ${DRINK_DIAGRAMS.length} drink diagrams`
            : `Ver las ${DRINK_DIAGRAMS.length} preparaciones`}
        </button>
      </div>

      {/* Referencias key */}
      <div className="mt-8 pt-6 border-t border-[#1C1B19]/10">
        <h3 className="font-serif italic text-lg text-[#1C1B19] mb-4">{t.menu.referencesTitle}</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
          {REFERENCES_LEGEND.map((ref, idx) => (
            <div key={idx} className="flex items-center gap-2 text-xs text-[#57534E]">
              <span
                className={`w-5 h-3.5 rounded-sm shrink-0 ${ref.border ? 'border border-[#1C1B19]/30' : ''}`}
                style={{ backgroundColor: ref.color }}
              />
              <span className="truncate">{ref.label[lang]}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
