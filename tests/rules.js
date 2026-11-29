// ── Règles de contenu partagées par les tests (pas un fichier de test) ──
// Mentions non confirmées par le client : interdites dans tous les textes
// (pages, FAQ, blog, toutes langues). Les conditions officielles (attente
// 1 h à l'aéroport / 20 min ailleurs, client absent, annulation 24 h,
// acompte 30 %, TVA 10 %, péages, eau, facture, sièges enfants) sont, elles,
// autorisées : voir src/content/conditions.js et CLAUDE.md.
// ────────────────────────────────────────────────────────────────────
export const FORBIDDEN = [
  /minutes d.avance/i, /minutes early/i, /за 30 минут/i, /minute (în )?avans/i,   // « 30 minutes d'avance »
  /banalis/i, /unmarked/i, /без опознават/i, /nemarcat/i, /vehicule discrete/i,  // « véhicule banalisé »
  /Model Y/i,                                                                    // écrire « Tesla »
  /attente illimitée/i, /unlimited waiting/i,                                    // attente : 1 h incluse seulement
  // Anciennes règles remplacées (nov. 2026) : gare = 20 min, paiement = acompte
  /1 h(?:eure)? (?:d.attente )?après l.arrivée du train/i, /1 hour (?:of waiting )?after (?:landing or after )?the train arrives/i,
  /1 часа? (?:ожидания )?после (?:посадки самолёта или |посадки или )?прибытия поезда/i, /1 or[ăa] (?:de așteptare )?după (?:aterizare sau (?:după )?)?sosirea trenului/i,
  /aucun paiement n.est demandé/i, /no payment is taken/i, /site-ul nu cere nicio plat/i, /оплата не взимается/i,
  /modalités de paiement (?:sont )?précisées/i, /conditions d.attente sont précisées/i,
]
