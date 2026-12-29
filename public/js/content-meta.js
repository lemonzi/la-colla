/**
 * Metadades lleugeres de LA COLLA (sense bases de dades de preguntes)
 * perquè la pantalla d'inici, el lobby dels convidats i el Mode TV espectador
 * no carreguin centenars de KB de contingut fins que faci falta.
 */

export const MODE_ORDER = [
  'caganer',
  'coartada',
  'tio',
  'rauxa',
  'dites',
  'bomba',
  'qui_colla',
  'preu_just'
];

export const DEFAULT_ALLOWED_MODES = ['caganer', 'dites', 'bomba', 'qui_colla', 'preu_just'];
export const MAX_PLAYERS = 10;
export const SOFT_TIMER_MS = 14000;
export const COARTADA_PREP_MS = 65000;
export const TIO_BLITZ_MS = 42000;
export const BOMBA_MIN_MS = 28000;
export const BOMBA_MAX_MS = 44000;
export const BOMBA_DURATION_MS = 36000;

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

export function normalizeModeRounds(modeRounds, legacyCaganerRounds = 1) {
  const clamp = (v) => Math.max(1, Math.min(4, Math.round(Number(v) || 1)));
  const out = {};
  for (const m of MODE_ORDER) {
    out[m] = modeRounds && typeof modeRounds === 'object' && modeRounds[m] !== undefined
      ? clamp(modeRounds[m])
      : 1;
  }
  if (modeRounds && typeof modeRounds === 'object' && modeRounds.caganer !== undefined) {
    out.caganer = clamp(modeRounds.caganer);
  } else {
    out.caganer = clamp(legacyCaganerRounds);
  }
  return out;
}

export function buildRoundQueue(allowedModes, roundsConfig = 1) {
  const isObj = Boolean(roundsConfig && typeof roundsConfig === 'object');
  const seen = new Set();
  const ordered = [];
  if (Array.isArray(allowedModes)) {
    for (const m of allowedModes) {
      if (MODE_ORDER.includes(m) && !seen.has(m)) {
        seen.add(m);
        ordered.push(m);
      }
    }
  }
  const active = ordered.length > 0 ? ordered : [...DEFAULT_ALLOWED_MODES];
  const queue = [];

  if (isObj) {
    const map = normalizeModeRounds(roundsConfig);
    for (const m of active) {
      const count = map[m] || 1;
      for (let i = 0; i < count; i++) queue.push(m);
    }
    return queue;
  }

  // Compatibilitat enrere: si rep un número, repeteix Caganer primer
  const safeCount = Math.max(1, Math.min(4, Math.round(Number(roundsConfig) || 1)));
  if (active.includes('caganer')) {
    for (let i = 0; i < safeCount; i++) queue.push('caganer');
  }
  for (const m of active) {
    if (m !== 'caganer') queue.push(m);
  }
  return queue;
}
