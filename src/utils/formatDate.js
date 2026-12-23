// ── Date affichée en toutes lettres (4 langues) ──────────────────────
// « 2026-12-23 » → « 23 décembre 2026 ». Sans Intl : même texte au build
// et dans le navigateur (hydratation).
// ────────────────────────────────────────────────────────────────────
const MONTHS = {
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  ro: ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'],
}
export function formatDate(iso, lang) {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[lang][m - 1]} ${y}`
}
