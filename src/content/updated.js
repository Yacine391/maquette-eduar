// ── Date de dernière mise à jour du contenu des pages ────────────────
// Date réelle de la dernière modification du contenu (AAAA-MM-JJ), à
// changer quand le texte ou les prix d'une page changent. Source unique de
// dateModified (JSON-LD WebPage), du <lastmod> du sitemap et de la date
// affichée sur les pages services et /tarifs. Jamais la date du build.
// ────────────────────────────────────────────────────────────────────
import { LEGAL_SLUGS } from '../routes.js'
import { LEGAL_UPDATED } from './legal/meta.js'

const PAGE_UPDATED = {
  home: '2026-12-23',
  tarifs: '2026-12-23',
  services: '2026-12-23',
}

export const pageUpdated = (page) =>
  LEGAL_SLUGS.includes(page) ? LEGAL_UPDATED : PAGE_UPDATED[page] ?? PAGE_UPDATED.services
