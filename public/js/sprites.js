/**
 * Chunky Catalan vinyl-sticker inline SVGs (solid risograph fills + bold #16121A ink outlines).
 * Crisp and unmistakable at every size from 16px to 48px.
 */

const PATHS = {
  diable: `
    <path d="M5 10 L3 3.5 L8.5 7 Q12 5.2 15.5 7 L21 3.5 L19 10 Q19.5 18 12 21 Q4.5 18 5 10 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M8 11.5 L10.6 13 M16 11.5 L13.4 13" stroke="#FFFBF2" stroke-width="2" stroke-linecap="round"/>
    <path d="M9 16.2 Q12 18.4 15 16.2" fill="none" stroke="#F5B700" stroke-width="2" stroke-linecap="round"/>
  `,
  caganer: `
    <circle cx="12" cy="14" r="6" fill="#FAD7B0" stroke="#16121A" stroke-width="1.8"/>
    <path d="M6 10.2 C6.5 4.5 10.5 3 16 4 C19 4.6 19.8 7 18.8 9.2 L14.5 8.8 L14 10.2 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <rect x="5.8" y="9.5" width="9.2" height="2" rx="1" fill="#16121A"/>
    <circle cx="10" cy="13.8" r="1.1" fill="#16121A"/>
    <circle cx="14.2" cy="13.8" r="1.1" fill="#16121A"/>
    <path d="M9.6 16.6 Q12 18.3 14.6 16.4" fill="none" stroke="#16121A" stroke-width="1.6" stroke-linecap="round"/>
  `,
  tio: `
    <rect x="3" y="9.5" width="18" height="9.5" rx="4.5" fill="#C47A35" stroke="#16121A" stroke-width="1.8"/>
    <rect x="3" y="9.5" width="8.5" height="9.5" rx="3" fill="#E03A2B" stroke="#16121A" stroke-width="1.7"/>
    <path d="M6.5 9.5 C7 5 10.5 4.2 14 5.2 L13 9.5 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="15" cy="13.5" r="1.1" fill="#16121A"/>
    <circle cx="18.2" cy="13.5" r="1.1" fill="#16121A"/>
    <path d="M14.8 16 Q16.6 17.5 18.4 16" fill="none" stroke="#16121A" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M6.8 19 L5.2 21.8 M17 19 L18.5 21.8" stroke="#16121A" stroke-width="2" stroke-linecap="round"/>
  `,
  enxaneta: `
    <circle cx="12" cy="14.5" r="5" fill="#FAD7B0" stroke="#16121A" stroke-width="1.8"/>
    <path d="M6.5 13 A5.5 5.5 0 0 1 17.5 13 Z" fill="#1957A6" stroke="#16121A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12 9 V5 M12 5 L16 3" stroke="#16121A" stroke-width="2" stroke-linecap="round"/>
    <circle cx="10.2" cy="15" r="1" fill="#16121A"/>
    <circle cx="13.8" cy="15" r="1" fill="#16121A"/>
    <path d="M10.2 17.4 Q12 18.7 13.8 17.4" fill="none" stroke="#16121A" stroke-width="1.4" stroke-linecap="round"/>
  `,
  drac: `
    <path d="M4 16 Q4.5 8 11.5 6 L14 2.8 L16 6.2 Q20 7.5 20 12.5 L17 13.5 L19 16.5 Q15 19.5 10.5 19.5 Q5.5 19.5 4 16 Z" fill="#197A54" stroke="#16121A" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="14" cy="10.2" r="1.3" fill="#F5B700" stroke="#16121A" stroke-width="0.9"/>
    <path d="M18.8 11.2 L22.2 9.5 M19 13.6 L22.5 14.2" stroke="#E03A2B" stroke-width="2" stroke-linecap="round"/>
  `,
  porro: `
    <path d="M9.5 4 H13.5 L13 9 L16.8 16.5 Q17.8 20.5 13.5 20.5 H8.5 Q4.5 20.5 6 16.5 L9.8 9 Z" fill="#DCEBFF" stroke="#16121A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M6.4 16.2 H16.4 Q16.8 20 13.4 20 H8.6 Q5.6 20 6.4 16.2 Z" fill="#7D2E5E" stroke="#16121A" stroke-width="1.5"/>
    <path d="M14.8 14.5 L21 7.2" stroke="#16121A" stroke-width="2.1" stroke-linecap="round"/>
  `,
  calcot: `
    <path d="M12 21 C8.5 21 7.5 17 9 13 L10 4 H14 L15 13 C16.5 17 15.5 21 12 21 Z" fill="#2A9D65" stroke="#16121A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M8.8 15.5 C8.5 19 9.8 21 12 21 C14.2 21 15.5 19 15.2 15.5 Z" fill="#FFFBF2" stroke="#16121A" stroke-width="1.5"/>
    <path d="M12 12 V3.5" stroke="#16121A" stroke-width="1.6" stroke-linecap="round"/>
  `,
  iaia: `
    <circle cx="12" cy="5.5" r="2.8" fill="#E6E1EB" stroke="#16121A" stroke-width="1.7"/>
    <circle cx="12" cy="14" r="5.8" fill="#FAD7B0" stroke="#16121A" stroke-width="1.8"/>
    <rect x="7" y="11.6" width="4.2" height="3" rx="1" fill="#16121A"/>
    <rect x="12.8" y="11.6" width="4.2" height="3" rx="1" fill="#16121A"/>
    <path d="M11.2 13 H12.8" stroke="#16121A" stroke-width="1.8"/>
    <path d="M9.6 17 Q12 18.6 14.4 17" stroke="#E03A2B" stroke-width="1.8" stroke-linecap="round" fill="none"/>
  `,
  gegant: `
    <circle cx="12" cy="14.2" r="5.8" fill="#FAD7B0" stroke="#16121A" stroke-width="1.8"/>
    <path d="M6.2 9.5 L7.5 4.2 L10.2 7.2 L12 3.5 L13.8 7.2 L16.5 4.2 L17.8 9.5 Z" fill="#F5B700" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M7 16.5 Q12 22.2 17 16.5 Q14.5 18 12 18 Q9.5 18 7 16.5 Z" fill="#5A3825" stroke="#16121A" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="10" cy="13.5" r="1.1" fill="#16121A"/>
    <circle cx="14" cy="13.5" r="1.1" fill="#16121A"/>
  `,
  graller: `
    <path d="M5.5 18.5 L15.5 8.5 L18.5 5.5 L20.5 7.5 L17.5 10.5 L7.5 20.5 Z" fill="#F5B700" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="10.2" cy="15.8" r="0.9" fill="#16121A"/>
    <circle cx="12.6" cy="13.4" r="0.9" fill="#16121A"/>
    <circle cx="15" cy="11" r="0.9" fill="#16121A"/>
    <path d="M4 9.5 C4.5 5 7.8 3.5 12 4.2 L11 8.5 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M16 17.5 Q18.5 15.5 20 17.5" fill="none" stroke="#1957A6" stroke-width="1.8" stroke-linecap="round"/>
  `,
  coartada: `
    <circle cx="10.5" cy="10.5" r="6.2" fill="#DCEBFF" stroke="#16121A" stroke-width="1.9"/>
    <circle cx="10.5" cy="10.5" r="2.6" fill="#F5B700" stroke="#16121A" stroke-width="1.4"/>
    <path d="M15.2 15.2 L20.5 20.5" stroke="#E03A2B" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M15.2 15.2 L20.5 20.5" stroke="#16121A" stroke-width="1.2" stroke-linecap="round"/>
  `,
  rauxa: `
    <path d="M12 2.4 C15.2 6.5 19 9.5 19 14.2 A7 7 0 0 1 5 14.2 C5 10.4 7.6 7.8 9.2 6.2 C9 8.8 10.7 9.8 11.5 9.4 C10.8 6.8 11.1 4.4 12 2.4 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12 11.2 C13.8 13.2 15 14.8 15 16.8 A3 3 0 0 1 9 16.8 C9 14.8 10.2 13.2 12 11.2 Z" fill="#F5B700" stroke="#16121A" stroke-width="1.4" stroke-linejoin="round"/>
  `,
  barretina: `
    <path d="M4 17 C4 9.5 8 4.8 15 4.8 C19.2 4.8 20.6 8 19.6 11.5 L15.5 10.5 L15 17 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <rect x="3.5" y="16.5" width="13" height="3.2" rx="1" fill="#16121A"/>
  `,
  qr: `
    <rect x="3" y="3" width="7" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/>
    <rect x="5.4" y="5.4" width="2.2" height="2.2" fill="currentColor"/>
    <rect x="14" y="3" width="7" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/>
    <rect x="16.4" y="5.4" width="2.2" height="2.2" fill="currentColor"/>
    <rect x="3" y="14" width="7" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/>
    <rect x="5.4" y="16.4" width="2.2" height="2.2" fill="currentColor"/>
    <path d="M14 14 H17 V17 M14 20 H17 M20 14 V20 H19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  camera: `
    <path d="M4 8.5 H7.2 L9 6 H15 L16.8 8.5 H20 A1.5 1.5 0 0 1 21.5 10 V18 A1.5 1.5 0 0 1 20 19.5 H4 A1.5 1.5 0 0 1 2.5 18 V10 A1.5 1.5 0 0 1 4 8.5 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="12" cy="13.8" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/>
  `,
  flame: `
    <path d="M12 2.2 C15.2 6.4 18.8 9.2 18.8 14 A6.8 6.8 0 0 1 5.2 14 C5.2 10.4 7.6 7.8 9.2 6.2 C9.2 8.8 10.8 9.8 11.6 9.4 C11 6.8 11.2 4.4 12 2.2 Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  `,
  sound_on: `
    <path d="M4 9.5 H8 L13 5.5 V18.5 L8 14.5 H4 Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M16.5 9 Q19 12 16.5 15 M19 6.5 Q22.5 12 19 17.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  `,
  sound_off: `
    <path d="M4 9.5 H8 L13 5.5 V18.5 L8 14.5 H4 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    <path d="M16.5 9.5 L21 14.5 M21 9.5 L16.5 14.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  `,
  copy: `
    <rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>
    <path d="M5 15 H4 A1.5 1.5 0 0 1 2.5 13.5 V4.5 A1.5 1.5 0 0 1 4 3 H13 A1.5 1.5 0 0 1 14.5 4.5 V5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  `,
  spark: `
    <path d="M12 2 L14.4 9.2 L21.5 12 L14.4 14.8 L12 22 L9.6 14.8 L2.5 12 L9.6 9.2 Z" fill="currentColor"/>
  `,
  senyera: `
    <rect x="3" y="5" width="18" height="14" rx="2" fill="#F5B700" stroke="#16121A" stroke-width="1.7"/>
    <path d="M3.8 8.1 H20.2 M3.8 10.7 H20.2 M3.8 13.3 H20.2 M3.8 15.9 H20.2" stroke="#E03A2B" stroke-width="1.6"/>
  `,
  tv: `
    <rect x="2.5" y="4.5" width="19" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/>
    <path d="M8 20.5 H16 M12 17.5 V20.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <path d="M5.5 14.5 A3 3 0 0 1 8.5 17.5 M5.5 11.5 A6 6 0 0 1 11.5 17.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  dites: `
    <path d="M3.5 6.5 Q3.5 4.2 5.8 4.2 H15.8 Q18.1 4.2 18.1 6.5 V13.6 Q18.1 15.9 15.8 15.9 H9.4 L5.2 19.6 V15.9 H5.8 Q3.5 15.9 3.5 13.6 Z" fill="#FFF0B8" stroke="#16121A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M6.8 8.6 H13.2 M6.8 11.8 H11.4" stroke="#16121A" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M13.6 15.6 L19.8 6.8 Q21 5 21.8 6.4 Q20.8 9.8 16.4 15.4 L13.8 16.8 Z" fill="#1957A6" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12.9 17.9 L14.4 16.1" stroke="#E03A2B" stroke-width="2" stroke-linecap="round"/>
  `,
  bomba: `
    <path d="M14.2 7.2 Q15.2 3.8 18.2 4.2" fill="none" stroke="#16121A" stroke-width="2" stroke-linecap="round"/>
    <path d="M19.2 2.1 L20.1 4.2 L22.2 4.6 L20.4 6 L20.9 8.1 L19 6.9 L17.1 8 L17.6 5.9 L16 4.4 L18.1 4.1 Z" fill="#F5B700" stroke="#16121A" stroke-width="1.3" stroke-linejoin="round"/>
    <circle cx="19" cy="5.2" r="1.1" fill="#E03A2B"/>
    <rect x="9.3" y="6.3" width="4.4" height="3.2" rx="1" fill="#E03A2B" stroke="#16121A" stroke-width="1.6"/>
    <circle cx="10.8" cy="14.2" r="6.8" fill="#16121A" stroke="#16121A" stroke-width="1.8"/>
    <path d="M4.8 13.8 H16.8" stroke="#E03A2B" stroke-width="2.2"/>
    <path d="M7.6 11.2 Q9.2 9.8 11.2 10" fill="none" stroke="#FFFBF2" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="7.4" cy="16.4" r="1.1" fill="#F5B700"/>
  `,
  qui_colla: `
    <circle cx="8" cy="8.5" r="2.8" fill="#1957A6" stroke="#16121A" stroke-width="1.7"/>
    <path d="M3.2 18.8 C3.4 14.4 5.4 12.6 8 12.6 C10.6 12.6 12.6 14.4 12.8 18.8 Z" fill="#1957A6" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="15.8" cy="7.8" r="2.7" fill="#FAD7B0" stroke="#16121A" stroke-width="1.7"/>
    <path d="M11.6 18.8 C11.8 14.2 13.5 12.2 15.8 12.2 C18.2 12.2 19.9 14.2 20.1 18.8 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="18.2" cy="16.4" r="4.3" fill="#F5B700" stroke="#16121A" stroke-width="1.6"/>
    <path d="M16.9 15 C16.9 13.8 19.5 13.8 19.5 15.1 C19.5 16 18.2 16.1 18.2 17" fill="none" stroke="#16121A" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="18.2" cy="18.6" r="0.85" fill="#16121A"/>
  `,
  preu_just: `
    <path d="M4.2 12.4 L11.4 5.2 Q12.2 4.4 13.4 4.4 H18.2 Q19.6 4.4 19.6 5.8 V10.6 Q19.6 11.8 18.8 12.6 L11.6 19.8 Q10.4 21 9.1 19.7 L4.2 14.8 Q3 13.6 4.2 12.4 Z" fill="#197A54" stroke="#16121A" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="16.3" cy="7.8" r="1.6" fill="#FFFBF2" stroke="#16121A" stroke-width="1.4"/>
    <circle cx="10.2" cy="13.8" r="3.4" fill="#F5B700" stroke="#16121A" stroke-width="1.5"/>
    <path d="M9.1 14.9 L11.3 12.7" stroke="#16121A" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M18.8 4.9 Q21.5 2.4 21.8 5.2" fill="none" stroke="#16121A" stroke-width="1.5" stroke-linecap="round"/>
  `,
  pack_barcelona: `
    <rect x="3.5" y="16.5" width="17" height="4" rx="1" fill="#F5B700" stroke="#16121A" stroke-width="1.6"/>
    <path d="M6 16.5 L7.5 6.8 L9.2 4 L10.8 6.8 L11.5 16.5 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12.5 16.5 L13.2 7.8 L14.8 4.8 L16.5 7.8 L18 16.5 Z" fill="#1957A6" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="9.1" cy="10.8" r="1" fill="#FFFBF2"/>
    <circle cx="14.9" cy="11.2" r="1" fill="#FFFBF2"/>
  `,
  pack_girona: `
    <rect x="3.2" y="6.2" width="5.4" height="10.4" rx="0.8" fill="#E03A2B" stroke="#16121A" stroke-width="1.5"/>
    <rect x="8.6" y="4.5" width="6.2" height="12.1" rx="0.8" fill="#F5B700" stroke="#16121A" stroke-width="1.5"/>
    <rect x="14.8" y="7" width="6" height="9.6" rx="0.8" fill="#E07A2B" stroke="#16121A" stroke-width="1.5"/>
    <path d="M2.8 17 Q7.5 14.8 12 17 Q16.5 19.2 21.2 17 V20.5 H2.8 Z" fill="#1957A6" stroke="#16121A" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M5.6 10.2 H6.4 M11.3 8.8 H12.1 M17.4 10.8 H18.2" stroke="#FFFBF2" stroke-width="1.6" stroke-linecap="round"/>
  `,
  pack_banyoles: `
    <circle cx="17.8" cy="6.2" r="2.6" fill="#F5B700" stroke="#16121A" stroke-width="1.5"/>
    <path d="M4.2 13.8 H19.2 L16.8 16.4 H6.4 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M10.5 13.8 L12.5 8.2 L15 13.8 Z" fill="#FFFBF2" stroke="#16121A" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M2.8 16.8 Q6 14.8 9.2 16.8 Q12.4 18.8 15.6 16.8 Q18.8 14.8 21.2 16.8 V20.5 H2.8 Z" fill="#1957A6" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round"/>
  `,
  pack_costa_brava: `
    <circle cx="16.8" cy="6.4" r="3" fill="#F5B700" stroke="#16121A" stroke-width="1.5"/>
    <path d="M2.8 16.8 L6.2 9.2 L11.5 11.4 L14.4 16.8 Z" fill="#C49A6C" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M7.2 9.8 L8.4 6.2 M5.6 7.4 Q8.4 5 11.2 7" fill="none" stroke="#197A54" stroke-width="2" stroke-linecap="round"/>
    <path d="M2.8 16.4 Q6.4 14.4 10 16.4 Q13.6 18.4 17.2 16.4 Q19.4 15.2 21.2 16.4 V20.5 H2.8 Z" fill="#1957A6" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round"/>
  `,
  pack_sobretaula: `
    <path d="M7 6.5 H17 L15.8 16.2 Q15.4 18.8 12 18.8 Q8.6 18.8 8.2 16.2 Z" fill="#FFFBF2" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M8.1 11.2 H15.9 L15.4 15.8 Q15 18 12 18 Q9 18 8.6 15.8 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.4"/>
    <circle cx="14.2" cy="9.2" r="2.8" fill="#F5B700" stroke="#16121A" stroke-width="1.4"/>
    <path d="M5 19.6 H19" stroke="#16121A" stroke-width="2" stroke-linecap="round"/>
    <circle cx="10.2" cy="14.2" r="1.2" fill="#197A54" stroke="#16121A" stroke-width="1"/>
  `,
  pack_festa: `
    <path d="M3 6.2 Q12 9.4 21 6.2" fill="none" stroke="#16121A" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M4.5 6.8 L7 12.2 L9.4 7.7 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M9.7 7.8 L12 13.2 L14.4 7.8 Z" fill="#F5B700" stroke="#16121A" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M14.7 7.6 L17.1 12.2 L19.5 6.8 Z" fill="#1957A6" stroke="#16121A" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M12 15 L13.1 17.5 L15.8 17.8 L13.8 19.5 L14.3 22 L12 20.6 L9.7 22 L10.2 19.5 L8.2 17.8 L10.9 17.5 Z" fill="#E03A2B" stroke="#16121A" stroke-width="1.3" stroke-linejoin="round"/>
  `,
  pack_nadal: `
    <path d="M12 3.2 L14.1 8.1 L19.4 8.5 L15.3 11.9 L16.6 17.2 L12 14.3 L7.4 17.2 L8.7 11.9 L4.6 8.5 L9.9 8.1 Z" fill="#F5B700" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M6.4 17.8 Q8.2 15.2 11.2 17.2 Q10.2 20.4 6.4 19.8 Z" fill="#197A54" stroke="#16121A" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M17.6 17.8 Q15.8 15.2 12.8 17.2 Q13.8 20.4 17.6 19.8 Z" fill="#197A54" stroke="#16121A" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="12" cy="18.2" r="2.1" fill="#E03A2B" stroke="#16121A" stroke-width="1.4"/>
  `,
  timbaler: `
    <rect x="4.5" y="10" width="15" height="9.2" rx="2.2" fill="#E03A2B" stroke="#16121A" stroke-width="1.8"/>
    <ellipse cx="12" cy="10" rx="7.5" ry="2.6" fill="#FFFBF2" stroke="#16121A" stroke-width="1.8"/>
    <path d="M6 12 L9.5 18 L13 12 L16.5 18 L19 12" fill="none" stroke="#F5B700" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M5.5 4.5 L10.2 9.4 M18.5 4.5 L13.8 9.4" stroke="#16121A" stroke-width="2" stroke-linecap="round"/>
    <circle cx="5" cy="4.2" r="1.4" fill="#F5B700" stroke="#16121A" stroke-width="1"/>
    <circle cx="19" cy="4.2" r="1.4" fill="#F5B700" stroke="#16121A" stroke-width="1"/>
  `,
  pescador: `
    <path d="M3 16.2 Q7.5 13.8 12 16.2 Q16.5 18.6 21 16.2 L19.8 19.6 H4.2 Z" fill="#1957A6" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M8.5 11.2 Q12 4.8 16.2 10.6" fill="#F5B700" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <rect x="6.6" y="10.4" width="10.8" height="2.6" rx="1.2" fill="#E03A2B" stroke="#16121A" stroke-width="1.5"/>
    <path d="M5.2 21 Q9 19.2 12 21 Q15 22.8 18.8 21" fill="none" stroke="#2A6F97" stroke-width="1.8" stroke-linecap="round"/>
  `,
  pack_tarragona: `
    <path d="M3.5 18.5 H20.5 V11.5 Q18.5 11.5 18.5 14 H16 V10.5 Q12 7.5 8 10.5 V14 H5.5 Q5.5 11.5 3.5 11.5 Z" fill="#D48C2E" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M7.5 18.5 V14.8 Q9.8 12.6 12 14.8 V18.5 Z" fill="#FFFBF2" stroke="#16121A" stroke-width="1.4"/>
    <path d="M12 18.5 V14.8 Q14.2 12.6 16.5 14.8 V18.5 Z" fill="#FFFBF2" stroke="#16121A" stroke-width="1.4"/>
    <circle cx="17.8" cy="6.2" r="2.6" fill="#F5B700" stroke="#16121A" stroke-width="1.4"/>
  `,
  pack_lleida: `
    <path d="M12 3.6 Q17 6.8 17 12.6 Q17 17.8 12 19.2 Q7 17.8 7 12.6 Q7 6.8 12 3.6 Z" fill="#F5B700" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M9.4 10.4 Q12 8.2 14.6 10.4" fill="none" stroke="#16121A" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M9 13.8 H15 M10.2 16.2 H13.8" stroke="#16121A" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M6.2 19.8 H17.8" stroke="#E03A2B" stroke-width="2" stroke-linecap="round"/>
  `,
  pack_pirineu: `
    <path d="M2.5 19.2 L9.2 6.8 L14 14.4 L16.8 10.2 L21.5 19.2 Z" fill="#1957A6" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M9.2 6.8 L7 11 L9.2 9.8 L11.4 11 Z" fill="#FFFBF2" stroke="#16121A" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M16.8 10.2 L15.2 13 L16.8 12.2 L18.4 13 Z" fill="#FFFBF2" stroke="#16121A" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M3 19.2 H21" stroke="#16121A" stroke-width="2" stroke-linecap="round"/>
  `,
  pack_valles: `
    <path d="M3.5 18.6 L8.5 9.2 L13.8 14.6 L18 7.6 L21 18.6 Z" fill="#197A54" stroke="#16121A" stroke-width="1.7" stroke-linejoin="round"/>
    <rect x="6.5" y="14.2" width="5" height="4.4" fill="#E03A2B" stroke="#16121A" stroke-width="1.4"/>
    <rect x="12.5" y="12.8" width="5" height="5.8" fill="#1957A6" stroke="#16121A" stroke-width="1.4"/>
    <circle cx="8.8" cy="5.6" r="2.2" fill="#F5B700" stroke="#16121A" stroke-width="1.4"/>
  `,
  pack_cap_dany: `
    <path d="M6.2 4.2 L10.2 3.2 L11.6 10.8 Q12 13 9.8 13.4 Q7.6 13.8 7.2 11.6 Z" fill="#FFF0B8" stroke="#16121A" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M17.8 4.2 L13.8 3.2 L12.4 10.8 Q12 13 14.2 13.4 Q16.4 13.8 16.8 11.6 Z" fill="#FFF0B8" stroke="#16121A" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M9.6 13.4 L8.6 19.6 M6.6 19.6 H10.6 M14.4 13.4 L15.4 19.6 M13.4 19.6 H17.4" stroke="#16121A" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="4.8" cy="6.2" r="1.4" fill="#E03A2B"/>
    <circle cx="19.2" cy="6.2" r="1.4" fill="#1957A6"/>
    <circle cx="12" cy="2.6" r="1.5" fill="#F5B700"/>
  `
};

export function getSpriteSvg(name, { size = 22, className = '' } = {}) {
  const inner = PATHS[name] || PATHS.flame;
  return `<svg class="ico ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`;
}
