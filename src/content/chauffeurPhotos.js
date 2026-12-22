// ── Photos du chauffeur : emplacements et textes alternatifs ─────────
// Fichiers générés par scripts/optimize-chauffeur-images.py
// (src/constants/chauffeur-photos.json). Textes alternatifs descriptifs,
// 4 langues ; les personnes visibles à côté du chauffeur ne sont jamais
// présentées comme des clients.
// ────────────────────────────────────────────────────────────────────
import FILES from '../constants/chauffeur-photos.json' with { type: 'json' }

export const CHAUFFEUR_ALT = {
  'chauffeur-accueil-aeroport-pancarte': {
    fr: 'Chauffeur privé en costume tenant une pancarte d’accueil dans le hall d’un aéroport',
    en: 'Private chauffeur in a suit holding a welcome sign in an airport terminal',
    ru: 'Частный водитель в костюме с табличкой встречи в зале аэропорта',
    ro: 'Șofer privat în costum, cu o pancartă de întâmpinare în holul unui aeroport',
  },
  'chauffeur-valises-aeroport-cdg': {
    fr: 'Chauffeur en costume plaçant une valise dans le coffre d’une berline Mercedes noire devant un terminal d’aéroport',
    en: 'Chauffeur in a suit loading a suitcase into the boot of a black Mercedes saloon outside an airport terminal',
    ru: 'Водитель в костюме кладёт чемодан в багажник чёрного седана Mercedes у терминала аэропорта',
    ro: 'Șofer în costum care pune o valiză în portbagajul unei berline Mercedes negre, în fața unui terminal de aeroport',
  },
  'chauffeur-mercedes-aeroport-orly': {
    fr: 'Chauffeur privé en costume à côté d’une berline Mercedes noire garée devant un terminal d’aéroport',
    en: 'Private chauffeur in a suit next to a black Mercedes saloon parked outside an airport terminal',
    ru: 'Частный водитель в костюме рядом с чёрным седаном Mercedes у терминала аэропорта',
    ro: 'Șofer privat în costum lângă o berlină Mercedes neagră parcată în fața unui terminal de aeroport',
  },
  'chauffeur-mercedes-tour-eiffel': {
    fr: 'Chauffeur en costume à côté d’une berline Mercedes noire au Trocadéro, la tour Eiffel illuminée en arrière-plan',
    en: 'Chauffeur in a suit beside a black Mercedes saloon at the Trocadéro, with the illuminated Eiffel Tower in the background',
    ru: 'Водитель в костюме рядом с чёрным седаном Mercedes на Трокадеро, на заднем плане — освещённая Эйфелева башня',
    ro: 'Șofer în costum lângă o berlină Mercedes neagră la Trocadéro, cu Turnul Eiffel iluminat în fundal',
  },
  'portrait-chauffeur-prive': {
    fr: 'Portrait du chauffeur privé en costume bleu marine et cravate, dans une rue parisienne',
    en: 'Portrait of the private chauffeur in a navy suit and tie, on a Paris street',
    ru: 'Портрет частного водителя в тёмно-синем костюме и галстуке на парижской улице',
    ro: 'Portretul șoferului privat în costum bleumarin și cravată, pe o stradă din Paris',
  },
  'chauffeur-bouteille-eau-interieur': {
    fr: 'Chauffeur au volant d’une Mercedes tendant une bouteille d’eau vers la banquette arrière',
    en: 'Chauffeur at the wheel of a Mercedes handing a bottle of water towards the back seat',
    ru: 'Водитель за рулём Mercedes протягивает бутылку воды в сторону заднего сиденья',
    ro: 'Șofer la volanul unui Mercedes întinzând o sticlă de apă spre bancheta din spate',
  },
  'chauffeur-ouvre-porte-client': {
    fr: 'Chauffeur en costume tenant ouverte la portière arrière d’une berline Mercedes noire dans une rue parisienne',
    en: 'Chauffeur in a suit holding open the rear door of a black Mercedes saloon on a Paris street',
    ru: 'Водитель в костюме придерживает открытую заднюю дверь чёрного седана Mercedes на парижской улице',
    ro: 'Șofer în costum ținând deschisă portiera din spate a unei berline Mercedes negre, pe o stradă din Paris',
  },
}

// Photo principale par page (image de la page + og:image / twitter:image)
export const PAGE_PHOTO = {
  home: 'chauffeur-accueil-aeroport-pancarte',
  'vtc-aeroport-cdg': 'chauffeur-valises-aeroport-cdg',
  'vtc-aeroport-orly': 'chauffeur-mercedes-aeroport-orly',
  'mise-a-disposition-chauffeur': 'chauffeur-mercedes-tour-eiffel',
  'vtc-gares-paris': 'chauffeur-ouvre-porte-client',
}
export const PORTRAIT = 'portrait-chauffeur-prive'
export const WATER = 'chauffeur-bouteille-eau-interieur'

// Hero de l'accueil : sizes partagé par <picture> et le préchargement.
// Mobile : bandeau pleine largeur (800 px). À partir de 768 px : photo
// recadrée sur toute la hauteur du hero (largeur affichée ≈ 1,8 × la
// hauteur d'écran) → version 1600 px.
export const HERO_SIZES = '(min-width: 768px) 180vh, 100vw'

export function chauffeurPhoto(name, lang = 'fr') {
  const f = FILES[name]
  if (!f || !CHAUFFEUR_ALT[name]) throw new Error(`Photo chauffeur inconnue : ${name}`)
  const set = (list) => list.map(([w, url]) => `${url} ${w}w`).join(', ')
  return {
    ...f,
    alt: CHAUFFEUR_ALT[name][lang] ?? CHAUFFEUR_ALT[name].fr,
    avifSet: set(f.avif),
    webpSet: set(f.webp),
    src: f.webp[0][1],
  }
}
