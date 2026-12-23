// ── « Cette page existe aussi en : English · Русский · Română » ──────
// Liens visibles vers la même page dans les autres langues (nom complet de
// la langue), en plus des codes de l'en-tête : les moteurs découvrent ainsi
// chaque version par un lien interne explicite. Pied de page des pages du
// site (hors blog) et en-tête des pages services et /tarifs. Police du
// système (font-system) : « Русский » et « Română » ne font pas télécharger
// les sous-ensembles cyrillique et latin étendu sur les autres langues.
// ────────────────────────────────────────────────────────────────────
import { Fragment } from 'react'
import { UI } from '../content/ui'
import { LANGS, LANG_NAMES, pagePath } from '../routes'

export default function LangVersions({ lang, page, className = '' }) {
  return (
    <p className={`text-xs text-silver-dim font-sans tracking-wide leading-loose ${className}`}>
      {UI[lang].alsoIn}{' '}
      {LANGS.filter(l => l !== lang).map((l, i) => (
        <Fragment key={l}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          <a href={pagePath(l, page)} hrefLang={l} lang={l}
            className="font-system text-silver underline underline-offset-4 decoration-gold/50 hover:text-gold transition-colors duration-300">{LANG_NAMES[l]}</a>
        </Fragment>
      ))}
    </p>
  )
}
