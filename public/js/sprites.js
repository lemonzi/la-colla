/**
 * Zero-emoji custom inline SVG Catalan iconography for LA COLLA.
 * Clean Modernisme / risograph woodblock vector craft.
 */

const PATHS = {
  diable: `
    <path d="M5 10 L3 4 L8 7 Q12 5 16 7 L21 4 L19 10 Q20 17 12 21 Q4 17 5 10 Z" fill="currentColor" opacity="0.22"/>
    <path d="M5 10 L3 4 L8 7 Q12 5 16 7 L21 4 L19 10 Q20 17 12 21 Q4 17 5 10 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M8.5 11.5 L10.5 12.8 M15.5 11.5 L13.5 12.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M9 16 Q12 18.2 15 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
  `,
  caganer: `
    <path d="M7 9 Q8 3 16 4 Q19 5 18 8 L7 9 Z" fill="#C82333" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="12" cy="13.5" r="5" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="10.2" cy="12.8" r="0.9" fill="currentColor"/>
    <circle cx="13.8" cy="12.8" r="0.9" fill="currentColor"/>
    <path d="M9.8 15.6 Q12 17.4 14.5 15.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M6 21 Q12 19 18 21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  `,
  tio: `
    <rect x="3.5" y="9" width="17" height="9.5" rx="4.5" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1.8"/>
    <path d="M6 9 Q7.5 4 13 5 Q15 6 14 9 Z" fill="#C82333" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="15.5" cy="13.2" r="0.95" fill="currentColor"/>
    <circle cx="18.2" cy="13.2" r="0.95" fill="currentColor"/>
    <path d="M15.2 15.6 Q16.8 16.9 18.4 15.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M7 18.5 L5.5 21.5 M16.5 18.5 L18 21.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  enxaneta: `
    <path d="M7 12 A5 5 0 0 1 17 12 Z" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="12" cy="14" r="3.8" fill="none" stroke="currentColor" stroke-width="1.7"/>
    <path d="M12 10.2 V6.5 M12 6.5 L15.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M6 21 Q12 17.5 18 21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  drac: `
    <path d="M4 16 Q5 8 12 6 L14 3 L16 6 Q20 7 20 12 L17 13 L19 16 Q15 19 11 19 Q6 19 4 16 Z" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="14.5" cy="10" r="1" fill="currentColor"/>
    <path d="M18.5 11.5 L22 9.5 M19 13.5 L22.5 14" stroke="#F4B942" stroke-width="1.7" stroke-linecap="round"/>
  `,
  porro: `
    <path d="M10 4 H14 L13.5 9 L17 16.5 Q18 20 14 20 H8.5 Q5 20 6.5 16.5 L10 9 Z" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M14.8 14 L20.5 7.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M8 16.5 H15.5" stroke="#C82333" stroke-width="2" stroke-linecap="round"/>
  `,
  calcot: `
    <path d="M12 21 C8.5 21 7.5 17 9 13 L10 4 M12 21 C15.5 21 16.5 17 15 13 L14 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M12 13 V3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M9.5 18.5 Q12 20 14.5 18.5" stroke="#E05A2B" stroke-width="1.8" stroke-linecap="round"/>
  `,
  iaia: `
    <circle cx="12" cy="5.5" r="2.6" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="1.6"/>
    <circle cx="12" cy="13.5" r="5.5" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="1.8"/>
    <rect x="7.5" y="11.4" width="3.8" height="2.6" rx="1" fill="currentColor"/>
    <rect x="12.7" y="11.4" width="3.8" height="2.6" rx="1" fill="currentColor"/>
    <path d="M11.3 12.6 H12.7 M9.8 16.4 Q12 17.8 14.2 16.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>
  `,
  barretina: `
    <path d="M4 17 C4 10 8 5 15 5 C19 5 20.5 8 19.5 11.5 L15.5 10.5 L15 17 Z" fill="#C82333" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M3.5 17 H16.5 V19.5 H3.5 Z" fill="#16111A" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
  `,
  qr: `
    <rect x="3" y="3" width="7" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.9"/>
    <rect x="5.5" y="5.5" width="2" height="2" fill="currentColor"/>
    <rect x="14" y="3" width="7" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.9"/>
    <rect x="16.5" y="5.5" width="2" height="2" fill="currentColor"/>
    <rect x="3" y="14" width="7" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.9"/>
    <rect x="5.5" y="16.5" width="2" height="2" fill="currentColor"/>
    <path d="M14 14 H17 V17 M14 20 H17 M20 14 V20 H19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  camera: `
    <path d="M4 8.5 H7.2 L9 6 H15 L16.8 8.5 H20 A1.5 1.5 0 0 1 21.5 10 V18 A1.5 1.5 0 0 1 20 19.5 H4 A1.5 1.5 0 0 1 2.5 18 V10 A1.5 1.5 0 0 1 4 8.5 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="12" cy="13.8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/>
  `,
  flame: `
    <path d="M12 2.5 C15 6.5 18.5 9.2 18.5 14 A6.5 6.5 0 0 1 5.5 14 C5.5 10.5 7.8 8 9.2 6.5 C9.2 8.8 10.6 9.8 11.4 9.5 C10.8 7 11.2 4.5 12 2.5 Z" fill="currentColor" opacity="0.28" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
  `,
  sound_on: `
    <path d="M4 9.5 H8 L13 5.5 V18.5 L8 14.5 H4 Z" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M16.5 9 Q19 12 16.5 15 M19 6.5 Q22.5 12 19 17.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  sound_off: `
    <path d="M4 9.5 H8 L13 5.5 V18.5 L8 14.5 H4 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M16.5 9.5 L21 14.5 M21 9.5 L16.5 14.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  copy: `
    <rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <path d="M5 15 H4 A1.5 1.5 0 0 1 2.5 13.5 V4.5 A1.5 1.5 0 0 1 4 3 H13 A1.5 1.5 0 0 1 14.5 4.5 V5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  spark: `
    <path d="M12 2 L14.2 9.2 L21.5 12 L14.2 14.8 L12 22 L9.8 14.8 L2.5 12 L9.8 9.2 Z" fill="currentColor"/>
  `,
  senyera: `
    <rect x="3" y="5" width="18" height="14" rx="2" fill="#F4B942" stroke="currentColor" stroke-width="1.4"/>
    <path d="M3.5 8 H20.5 M3.5 10.6 H20.5 M3.5 13.3 H20.5 M3.5 16 H20.5" stroke="#C82333" stroke-width="1.5"/>
  `
};

export function getSpriteSvg(name, { size = 22, className = '' } = {}) {
  const inner = PATHS[name] || PATHS.flame;
  return `<svg class="ico ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`;
}
