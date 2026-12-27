// ── Tableau des tarifs ───────────────────────────────────────────────
// Tarifs réels du client, affichés dans la section Tarifs.
// SOURCE UNIQUE : l'estimation du formulaire (priceEstimates ci-dessous)
// est calculée à partir de ce tableau.
// Les pages services, le JSON-LD (offres, priceRange = min / max) et
// llms.txt sont aussi générés à partir de ce tableau. Si un prix change,
// vérifier les FAQ qui citent des prix (tests/seo.test.js les contrôle).
// Ligne `unit: 'hour'` : mise à disposition, prix par heure (conditions :
// HOURLY ci-dessous) ; c'est aussi le tarif de l'attente au-delà du temps
// inclus (WAITING) et de l'attente demandée par un client en retard.
// Tous les prix sont TTC, TVA 10 % incluse (PAYMENT.vatRate).
// ────────────────────────────────────────────────────────────────────

// Montants : rates-data.json (valeurs par défaut versionnées ; au build sur
// Vercel, scripts/sync-rates.mjs les remplace par les tarifs enregistrés dans
// l'espace d'administration).
import DATA from './rates-data.json' with { type: 'json' }
const R = DATA.rates

export const rateTable = [
  {
    key:  'airport',
    zone: { fr: 'CDG / Orly → Paris', en: 'CDG / Orly → Paris', ru: 'CDG / Орли → Париж', ro: 'CDG / Orly → Paris' },
    business: R.airport.business,
    luxe:     R.airport.luxe,
    van:      R.airport.van,
    eco:      R.airport.eco,
  },
  {
    key:  'city',
    zone: { fr: 'Paris Centre-ville', en: 'Paris City Centre', ru: 'Центр Парижа', ro: 'Centrul Parisului' },
    business: R.city.business,
    luxe:     R.city.luxe,
    van:      R.city.van,
    eco:      R.city.eco,
  },
  {
    key:  'beauvais',
    zone: { fr: 'Beauvais / Paris', en: 'Beauvais / Paris', ru: 'Бове / Париж', ro: 'Beauvais / Paris' },
    business: R.beauvais.business,
    luxe:     R.beauvais.luxe,
    van:      R.beauvais.van,
    eco:      R.beauvais.eco,
  },
  {
    key:  'hourly',
    unit: 'hour',
    zone: { fr: 'Mise à disposition, à l’heure', en: 'Chauffeur by the hour', ru: 'Водитель на час, почасово', ro: 'Șofer la dispoziție, cu ora' },
    business: R.hourly.business,
    luxe:     R.hourly.luxe,
    van:      R.hourly.van,
    eco:      R.hourly.eco,
  },
  {
    key:  'long',
    zone: { fr: 'Longue distance (> 100 km)', en: 'Long distance (> 100 km)', ru: 'Дальние поездки (> 100 км)', ro: 'Distanță lungă (> 100 km)' },
    business: 'Sur devis',
    luxe:     'Sur devis',
    van:      'Sur devis',
    eco:      'Sur devis',
  },
]

// ── Mise à disposition : conditions (données du client) ──────────────
// Minimum 3 h ; 20 km inclus par heure réservée (ex. 5 h → 100 km), quelle
// que soit la catégorie ; au-delà : sur devis.
export const HOURLY = { minHours: 3, kmPerHour: 20 }

// ── Attente incluse (données du client) ──────────────────────────────
// Aéroports : 1 h après l'atterrissage (vol suivi, retard jamais facturé).
// Hôtel, domicile, gare : 20 min après l'heure prévue. Au-delà : tarif
// horaire de la catégorie (ligne « Mise à disposition »).
// Client absent : sans nouvelles 20 min après l'heure prévue → course due à
// 100 % ; s'il demande d'attendre, attente au tarif horaire.
export const WAITING = { airportHours: 1, otherMinutes: 20, noShowMinutes: 20 }

// ── TVA et paiement (données du client) ──────────────────────────────
// Prix TTC, TVA 10 % incluse. Réservation confirmée seulement après un
// acompte d'au moins 30 % (virement ou lien de paiement envoyé par le
// chauffeur) ; solde à bord en espèces ou par carte, ou totalité à l'avance.
// Futur paiement en ligne (Stripe, non codé) : acompte de 30 % ou total,
// montants calculés à partir de ces valeurs — voir CLAUDE.md « Paiement ».
export const PAYMENT = { vatRate: 10, depositRate: 30 }

// Suffixe des prix à l'heure, par langue (« 70 €/h »)
export const PER_HOUR = { fr: '/h', en: '/h', ru: '/ч', ro: '/oră' }

// ── Table d'estimation des prix (BookingModule) ──────────────────────
// Calculée à partir de rateTable : vehicleId → zone → prix (€) ou 'Sur devis'.
// Zones : voir src/utils/priceZone.js (CDG et Orly = forfait aéroport unifié).
const row = (key) => rateTable.find(r => r.key === key)

export const priceEstimates = Object.fromEntries(
  ['business', 'luxe', 'van', 'eco'].map(v => [v, {
    cdg:      row('airport')[v],
    orly:     row('airport')[v],
    city:     row('city')[v],
    beauvais: row('beauvais')[v],
    quote:    'Sur devis',
  }])
)
