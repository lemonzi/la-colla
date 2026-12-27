/**
 * Configuració de personatges, modes, textos d'interfície i connexió amb la base de dades
 * de contingut aleatori de LA COLLA (100% en català).
 */

import {
  CAGANER_SPECTRUMS_DB,
  COARTADA_CASES_DB,
  RAUXA_DILEMMAS_DB,
  ROUND_HEADLINES_DB,
  TIO_CONTROLS_DB
} from './content-db.js';

export const CAGANER_SPECTRUMS = CAGANER_SPECTRUMS_DB;
export const COARTADA_CASES = COARTADA_CASES_DB;
export const TIO_CONTROLS = TIO_CONTROLS_DB;
export const RAUXA_DILEMMAS = RAUXA_DILEMMAS_DB;
export const ROUND_HEADLINES = ROUND_HEADLINES_DB;

export const AVATARS = [
  { id: 'diable', name: { ca: 'Diable' }, color: '#E03A2B' },
  { id: 'gegant', name: { ca: 'Gegant' }, color: '#D48C2E' },
  { id: 'graller', name: { ca: 'Graller' }, color: '#1957A6' },
  { id: 'enxaneta', name: { ca: 'Enxaneta' }, color: '#2A6F97' },
  { id: 'drac', name: { ca: 'El Drac' }, color: '#197A54' },
  { id: 'porro', name: { ca: 'El Porró' }, color: '#7D2E5E' },
  { id: 'calcot', name: { ca: 'Calçot' }, color: '#2A9D65' },
  { id: 'iaia', name: { ca: 'La Iaia' }, color: '#B56576' }
];

export const BOT_ROSTER = [
  { id: 'bot_laia', name: 'Laia', avatar: 'diable', isBot: true },
  { id: 'bot_oriol', name: 'Oriol', avatar: 'gegant', isBot: true },
  { id: 'bot_nuria', name: 'Núria', avatar: 'enxaneta', isBot: true }
];

export const SPICE_LEVELS = [
  { id: 'vermut', label: { ca: 'Vermut' }, tagline: { ca: 'Pica-pica picantó' } },
  { id: 'correfoc', label: { ca: 'Correfoc' }, tagline: { ca: 'Espurnes, escàndol i caos' } },
  { id: 'raval', label: { ca: 'Raval 4 AM' }, tagline: { ca: 'Rauxa sense frens' } }
];

export const MODE_META = {
  caganer: {
    id: 'caganer',
    icon: 'caganer',
    title: { ca: 'El Caganer Amagat' },
    subtitle: { ca: 'Un jugador veu la diana secreta i deixa anar una pista. La colla ajusta l’agulla del Porró.' }
  },
  coartada: {
    id: 'coartada',
    icon: 'coartada',
    title: { ca: 'Coartada de Festa Major' },
    subtitle: { ca: 'Cada mòbil té pistes secretes diferents. Quadreu una sola excusa en veu alta i coincidiu a l’interrogatori!' },
    briefingSteps: [
      'Cada mòbil rebrà 2 pistes secretes DIFERENTS — no ensenyeu la pantalla als altres!',
      'Teniu 65 segons per parlar en veu alta i posar-vos d’acord en UNA sola coartada (qui, com, on i què portàveu).',
      'Quan comenci l’interrogatori, us faran 3 preguntes: heu de triar TOTS la mateixa resposta!'
    ],
    durationSec: 65
  },
  tio: {
    id: 'tio',
    icon: 'tio',
    title: { ca: 'Caga Tió! Blitz' },
    subtitle: { ca: 'La teva pantalla mostra ordres per al mòbil d’UN ALTRE! Crideu fort i aguanteu la PINYA junts!' },
    briefingSteps: [
      'L’ordre negra de dalt NO és per a tu: crida-la ben fort al company que hi posa!',
      'Escolta què et criden els altres i prem els botons, interruptors o nivells del teu tauler.',
      'Quan surti l’alerta PINYA!, premeu TOTS el botó groc alhora per guanyar punts extra!'
    ],
    durationSec: 42
  },
  rauxa: {
    id: 'rauxa',
    icon: 'rauxa',
    title: { ca: 'Veritat o Rauxa' },
    subtitle: { ca: 'Un amic passa pel Foc amb un dilema. Debatiu en veu alta i endevineu què faria de veritat!' }
  }
};

export const COLLA_RANKS = [
  { minTier: 9, title: { ca: 'LLEGENDES DE LA MERCÈ' }, blurb: { ca: 'Castell carregat i descarregat! Fins i tot la iaia aplaudeix amb un porró.' } },
  { minTier: 6, title: { ca: 'DIABLES DE PRIMERA' }, blurb: { ca: 'Espurnes i decisions dubtoses: Barcelona parlarà d’aquesta nit.' } },
  { minTier: 3, title: { ca: 'SOBREMESA CAÒTICA' }, blurb: { ca: 'Una mica tremolosos, però encara convidats a la pròxima calçotada.' } },
  { minTier: 0, title: { ca: 'LLENYA TOTAL!' }, blurb: { ca: 'El castell ha fet llenya entre vermut vessat. Culpeu Rodalies i torneu-hi!' } }
];

export const UI_STRINGS = {
  ca: {
    appTitle: 'LA COLLA',
    appSub: 'Caos de Festa Major • Connexió per QR',
    yourName: 'El teu sobrenom',
    pickPersona: 'Tria el teu personatge',
    spiceLabel: 'Nivell de Rauxa',
    hostBtn: 'Crear Colla (QR)',
    joinBtn: 'Unir-se per QR',
    soloBtn: 'Jugar Ara (Amb Bots)',
    tabDemoBtn: 'Prova en 2 Pestanyes',
    howToPlay: 'Normes',
    roomLabel: 'COLLA',
    addFriendQr: '+ Afegir Amic per QR',
    scanAnswerBtn: 'Escaneja el QR de Resposta',
    startGame: 'Encén el Correfoc!',
    waitingHost: 'Esperant que el Cap de Colla encengui la festa…',
    connectedPeers: 'La Colla Connectada',
    tierLabel: 'CASTELL',
    livesLabel: 'BARRETINES',
    heatLabel: 'ESCÀNDOL',
    roundLabel: 'RONDA',
    lockIn: 'Confirmar',
    nextRound: 'Següent Ronda',
    playAgain: 'Una Altra Nit!',
    backLobby: 'Tornar a l’Inici',
    copyCode: 'Copiar Codi',
    pasteCode: 'Enganxar Codi',
    scanCamera: 'Escanejar amb Càmera',
    scanPhoto: 'Escanejar Foto QR',
    pinyaHold: 'PINYA! AGUANTEU JUNTS!'
  }
};

export function t(obj, lang = 'ca') {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj.ca || obj[lang] || obj.en || '';
}

export function filterBySpice(items, spice) {
  const rank = { vermut: 0, correfoc: 1, raval: 2 };
  const maxRank = rank[spice] ?? 1;
  const eligible = items.filter((item) => (rank[item.spice] ?? 0) <= maxRank);
  return eligible.length > 0 ? eligible : items;
}

export function pickHeadline(key, rng = Math.random) {
  const list = ROUND_HEADLINES_DB[key];
  if (!Array.isArray(list) || list.length === 0) return { ca: 'RONDA COMPLETADA!' };
  return { ca: list[Math.floor(rng() * list.length)] };
}
