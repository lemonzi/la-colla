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
import {
  BOMBA_PROMPTS_DB as BASE_BOMBA_PROMPTS_DB,
  DITES_DB as BASE_DITES_DB,
  PREU_JUST_DB as BASE_PREU_JUST_DB,
  QUI_COLLA_DB as BASE_QUI_COLLA_DB
} from './new-modes-db.js';
import {
  EXTRA_BOMBA_PROMPTS_DB,
  EXTRA_CAGANER_SPECTRUMS,
  EXTRA_COARTADA_CASES,
  EXTRA_DITES_DB,
  EXTRA_PREU_JUST_DB,
  EXTRA_QUI_COLLA_DB,
  EXTRA_RAUXA_DILEMMAS,
  EXTRA_TIO_CONTROLS
} from './extra-packs-db.js';

export const BOMBA_PROMPTS_DB = [...BASE_BOMBA_PROMPTS_DB, ...EXTRA_BOMBA_PROMPTS_DB];
export const DITES_DB = [...BASE_DITES_DB, ...EXTRA_DITES_DB];
export const PREU_JUST_DB = [...BASE_PREU_JUST_DB, ...EXTRA_PREU_JUST_DB];
export const QUI_COLLA_DB = [...BASE_QUI_COLLA_DB, ...EXTRA_QUI_COLLA_DB];

export const CAGANER_SPECTRUMS = [...CAGANER_SPECTRUMS_DB, ...EXTRA_CAGANER_SPECTRUMS];
export const COARTADA_CASES = [...COARTADA_CASES_DB, ...EXTRA_COARTADA_CASES];
export const TIO_CONTROLS = [...TIO_CONTROLS_DB, ...EXTRA_TIO_CONTROLS];
export const RAUXA_DILEMMAS = [...RAUXA_DILEMMAS_DB, ...EXTRA_RAUXA_DILEMMAS];

export const NEW_MODE_HEADLINES = {
  dites_win: [
    'LÈXIC DE PRIMERA! LA COLLA HO HA ENCERTAT TOT!',
    'NO US LA COLA NINGÚ! QUINA SAVIESA POPULAR!',
    'PLE ABSOLUT! PODEU FER EL DICCIONARI DE LA COLLA!',
    'CLAVAT! NI L’ÀVIA US POT DESPISTAR!'
  ],
  dites_partial: [
    'BONES TROLADES I BONA LECTURA DE LA COLLA!',
    'LA MAJORIA HA TROBAT LA VERITAT ENTRE TANT DE CONTE!',
    'BON EQUILIBRI ENTRE ENGINY I CULTURA DE CARRER!',
    'US HAN VOLGUT ENGANYAR, PERÒ HEU SALVAT LA RONDA!'
  ],
  dites_fail: [
    'QUINS MENTIROSOS! HEU CAIGUT TOTS DE QUATRE POTES!',
    'LA INVENTADA HA GUANYAT PER GOLEJADA!',
    'US HEU DESPISTAT TOTS! PASSA EL VERMUT PER RECUPERAR-SE!',
    'CATALÀ D’IMPROVISACIÓ TOTAL! LA REALITAT HA PASSAT DESAPERCEBUDA!'
  ],
  bomba_win: [
    'DESACTIVADA! QUINS REFLEXOS MÉS BESTIALS!',
    'NI UNA ESPURNA! LA COLLA HA PASSAT LA BOMBA EN RÈCORD!',
    'SALVATS PELS PÈLS! AIRE, RIURES I +2 PISOS!',
    'MÀ RÀPIDA I CAP FRED! LA BOMBA SE N’HA ANAT A FER PUNYETES!'
  ],
  bomba_survive: [
    'HA PETAT, PERÒ JA HAVÍEU FET BONA FEINA!',
    'ENSURT FINAL, PERÒ SUPEREU LA MEITAT DEL REPTE!',
    'SOFLAMA DE FESTA MAJOR: US SALVEU PELS PÈLS!',
    'QUINA TENSIÓ! SURTIU ENFUMATS PERÒ AMB LA RONDA GUANYADA!'
  ],
  bomba_boom: [
    'BUM! US HA PETAT A LES MANS!',
    'MASSA DUBTES I LA METXA NO PERDONA!',
    'NÚVOL DE PÓLVORA I RIURES! AQUESTA HA PETAT FORT!',
    'AQUESTA BOMBA SE US HA ENGANXAT COM UN XICLET!'
  ],
  qui_colla_consensus: [
    'VEREDICTE CLAR! LA COLLA HO TÉ BEN CLAR!',
    'CONSENS TOTAL! NINGÚ NO S’ESCAPA DE LA SEVA FAMA!',
    'ASSENYALAT EN PÚBLIC! HI HA ACORD DE SOBRETAULA!',
    'PROU CLAR! TOTHOM HA PENSAT EN LA MATEIXA PERSONA!'
  ],
  qui_colla_split: [
    'EMPAT CAÒTIC! NINGÚ ES POSA D’ACORD!',
    'CADASCÚ APUNTA A UN LLOC DIFERENT! QUIN DESORDRE!',
    'NO HI HA MAJORIA! AQUESTA COLLA ÉS IMPREVISIBLE!',
    'DEBATEU-HO MILLOR AL BAR, QUE AQUÍ HI HA DIVISIÓ!'
  ],
  preu_just_bullseye: [
    'ULL CLÍNIC! QUINA ESTIMACIÓ MÉS MIL·LIMÈTRICA!',
    'EL PREU JUST CLAVAT! SOU UNES CALCULADORES HUMANES!',
    'DIANA NUMÈRICA! NI ELS DE L’ESTACIÓ HO SABEN TAN BÉ!',
    'BRODAT AL DETALL! LA COLLA CONEIX EL TERRITORI!'
  ],
  preu_just_close: [
    'PROU A PROP! BON OLFACTE DE CARRER!',
    'PASSABLE I BEN CALCULAT! RONDA SUPERADA!',
    'NO ÉS EXACTAMENT, PERÒ GAIREBÉ TOQUEU LA XIFRA!',
    'BON CÀLCUL A ULL! US SALVEU SOBRADAMENT!'
  ],
  preu_just_miss: [
    'QUINA DESVIACIÓ! US HEU PASSAT DE LLARG!',
    'CÀLCUL A LA BARRA DEL BAR… I HA SORTIT FATAL!',
    'LLUNYÍSSIM! US CAL UNA EXCURSIÓ PER REPASSAR XIFRES!',
    'UIX, QUIN DESCOMPTAT! A LA PRÒXIMA LA CLAVEU!'
  ]
};

export const ROUND_HEADLINES = (() => {
  const merged = {};
  const keys = new Set([...Object.keys(NEW_MODE_HEADLINES), ...Object.keys(ROUND_HEADLINES_DB)]);
  for (const key of keys) {
    const dbList = Array.isArray(ROUND_HEADLINES_DB[key]) ? ROUND_HEADLINES_DB[key] : [];
    const fallbackList = Array.isArray(NEW_MODE_HEADLINES[key]) ? NEW_MODE_HEADLINES[key] : [];
    merged[key] = Array.from(new Set([...dbList, ...fallbackList]));
  }
  return merged;
})();

export const AVATARS = [
  { id: 'diable', name: { ca: 'Diable' }, color: '#E03A2B' },
  { id: 'gegant', name: { ca: 'Gegant' }, color: '#D48C2E' },
  { id: 'graller', name: { ca: 'Graller' }, color: '#1957A6' },
  { id: 'enxaneta', name: { ca: 'Enxaneta' }, color: '#2A6F97' },
  { id: 'drac', name: { ca: 'El Drac' }, color: '#197A54' },
  { id: 'porro', name: { ca: 'El Porró' }, color: '#7D2E5E' },
  { id: 'calcot', name: { ca: 'Calçot' }, color: '#2A9D65' },
  { id: 'iaia', name: { ca: 'La Iaia' }, color: '#B56576' },
  { id: 'timbaler', name: { ca: 'Timbaler' }, color: '#D95D39' },
  { id: 'pescador', name: { ca: 'Pescador' }, color: '#2B7A78' }
];

export const BOT_ROSTER = [
  { id: 'bot_laia', name: 'Laia', avatar: 'diable', isBot: true },
  { id: 'bot_oriol', name: 'Oriol', avatar: 'gegant', isBot: true },
  { id: 'bot_nuria', name: 'Núria', avatar: 'enxaneta', isBot: true }
];

export const SPICE_LEVELS = [
  { id: 'vermut', label: { ca: 'Vermut' }, tagline: { ca: 'Pica-pica picantó' } },
  { id: 'correfoc', label: { ca: 'Correfoc' }, tagline: { ca: 'Espurnes, escàndol i caos' } },
  { id: 'raval', label: { ca: 'Raval 4 AM (18+)' }, tagline: { ca: 'Rauxa sense frens · Només +18' }, adult: true }
];

export const PACKS = [
  { id: 'barcelona', label: { ca: 'Barcelona' }, tagline: { ca: 'Barris, places i vida urbana' } },
  { id: 'girona', label: { ca: 'Girona' }, tagline: { ca: 'Barri Vell, Onyar i temps de flors' } },
  { id: 'banyoles', label: { ca: 'Banyoles' }, tagline: { ca: 'L’Estany, rem i històries del Pla' } },
  { id: 'costa_brava', label: { ca: 'Costa Brava' }, tagline: { ca: 'Caletes, tramuntana i camí de ronda' } },
  { id: 'tarragona', label: { ca: 'Tarragona' }, tagline: { ca: 'Reus, calçots, Delta i amfiteatre' } },
  { id: 'lleida', label: { ca: 'Lleida' }, tagline: { ca: 'Caragols, boira i accent de Ponent' } },
  { id: 'pirineu', label: { ca: 'Pirineu' }, tagline: { ca: 'Esquí, bolets, Cadí i Andorra' } },
  { id: 'valles', label: { ca: 'Vallès' }, tagline: { ca: 'Sabadell, Terrassa, FGC i C-58' } },
  { id: 'sobretaula', label: { ca: 'Bar i sobretaula' }, tagline: { ca: 'Vermut, braves, WhatsApp i vida quotidiana' } },
  { id: 'festa', label: { ca: 'Festa Major' }, tagline: { ca: 'Concerts, places i matinades' } },
  { id: 'nadal', label: { ca: 'Nadal' }, tagline: { ca: 'Tió, escudella i sobremeses eternes' } },
  { id: 'cap_dany', label: { ca: 'Cap d’Any' }, tagline: { ca: '12 raïms, cava, cotilló i xurros' } }
];

export const PACK_IDS = PACKS.map((p) => p.id);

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
    title: { ca: 'La Coartada' },
    subtitle: { ca: 'Tots teniu el mateix cas, però cada mòbil rep 2 detalls diferents. Poseu-los en comú en veu alta i pacteu UNA sola versió!' },
    briefingSteps: [
      'Llegiu l’escenari de dalt («QUÈ HA PASSAT?»): és el mateix cas per a tota la colla.',
      'Quan comenci el temps, cada mòbil mostrarà 2 detalls diferents. Expliqueu-los en veu alta i quadreu UNA sola història oficial!',
      'Després arribarà l’interrogatori (3 preguntes): heu de marcar TOTS la mateixa resposta!'
    ],
    durationSec: 65
  },
  tio: {
    id: 'tio',
    icon: 'tio',
    title: { ca: 'Caga Tió! Blitz' },
    subtitle: { ca: 'La teva pantalla mostra ordres per al mòbil d’UN ALTRE! Crideu fort i aguanteu junts!' },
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
  },
  dites: {
    id: 'dites',
    icon: 'dites',
    title: { ca: 'Dites i Mots' },
    subtitle: { ca: 'Inventa un final o significat creïble per despistar la colla i encerta la resposta autèntica!' }
  },
  bomba: {
    id: 'bomba',
    icon: 'bomba',
    title: { ca: 'Passa la Bomba!' },
    subtitle: { ca: 'Digues una paraula de la categoria en veu alta i passa la bomba abans que la metxa s’acabi!' },
    briefingSteps: [
      'Quan tinguis la bomba, digues en veu alta una resposta vàlida de la categoria que surt a pantalla.',
      'Prem el botó de passar per enviar-la a un altre company abans que la metxa s’encengui del tot.',
      'Si arribeu al nombre de passades abans de l’explosió, la colla guanya la ronda!'
    ],
    durationSec: 36
  },
  qui_colla: {
    id: 'qui_colla',
    icon: 'qui_colla',
    title: { ca: 'Qui de la Colla…?' },
    subtitle: { ca: 'Voteu en secret qui encaixa millor amb la pregunta. Si hi ha consens, la colla suma!' }
  },
  preu_just: {
    id: 'preu_just',
    icon: 'preu_just',
    title: { ca: 'El Preu Just' },
    subtitle: { ca: 'Calculeu a ull preus, distàncies i xifres de casa nostra. Com més a prop, més punts!' }
  }
};

export const COLLA_RANKS = [
  { minTier: 9, title: { ca: 'LLEGENDES DE LA COLLA' }, blurb: { ca: 'Nivell màxim! Fins i tot la iaia us convida a una altra ronda de vermut.' } },
  { minTier: 6, title: { ca: 'REIS DE LA SOBRETAULA' }, blurb: { ca: 'Bones pistes, riures forts i zero vergonya: nit memorable.' } },
  { minTier: 3, title: { ca: 'COLLISTES DE FESTA MAJOR' }, blurb: { ca: 'Una mica tremolosos, però sempre a punt per a la pròxima escapada.' } },
  { minTier: 0, title: { ca: 'QUINS TROSSOS DE QUÒNIAM!' }, blurb: { ca: 'El castell ha fet una mica de ballaruca. Culpeu Rodalies i torneu-hi!' } }
];

export const UI_STRINGS = {
  ca: {
    appTitle: 'LA COLLA',
    appSub: 'Festa, pistes i caos • Connexió per QR',
    yourName: 'El teu sobrenom',
    pickPersona: 'Tria el teu personatge',
    spiceLabel: 'Nivell de Rauxa',
    packsLabel: 'Temàtiques',
    hostBtn: 'Crear Colla (QR)',
    joinBtn: 'Unir-se per QR',
    soloBtn: 'Jugar Ara (Amb Bots)',
    tabDemoBtn: 'Prova en 2 Pestanyes',
    howToPlay: 'Normes',
    roomLabel: 'COLLA',
    addFriendQr: '+ Afegir Amic per QR',
    scanAnswerBtn: 'Escaneja el QR de Resposta',
    startGame: 'Som-hi, Colla!',
    waitingHost: 'Esperant que el Cap de Colla doni el tret de sortida…',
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

export function filterByPacks(items, allowedPacks) {
  if (!Array.isArray(items) || items.length === 0) return [];
  if (!Array.isArray(allowedPacks) || allowedPacks.length === 0) return items;
  const eligible = items.filter((item) => item && allowedPacks.includes(item.pack));
  return eligible.length > 0 ? eligible : items;
}

export function filterBySpice(items, spice) {
  const rank = { vermut: 0, correfoc: 1, raval: 2 };
  const maxRank = rank[spice] ?? 1;
  const eligible = items.filter((item) => (rank[item.spice] ?? 0) <= maxRank);
  return eligible.length > 0 ? eligible : items;
}

export function pickHeadline(key, rng = Math.random) {
  const list = ROUND_HEADLINES[key] || ROUND_HEADLINES_DB[key] || NEW_MODE_HEADLINES[key];
  if (!Array.isArray(list) || list.length === 0) return { ca: 'RONDA COMPLETADA!' };
  return { ca: list[Math.floor(rng() * list.length)] };
}
