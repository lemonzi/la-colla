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

export {
  AVATARS,
  BOT_ROSTER,
  COLLA_RANKS,
  MODE_META,
  PACKS,
  PACK_IDS,
  SPICE_LEVELS,
  UI_STRINGS,
  t
} from './content-meta.js';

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
