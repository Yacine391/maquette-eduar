// ── Éléments communs des pages services et de la page /tarifs ────────
// Fil d'Ariane, encadré de réponse directe (« En bref »), paragraphes,
// listes, date de mise à jour, liens vers les autres langues.
// ────────────────────────────────────────────────────────────────────
import { UI } from '../../content/ui'
import { pageUpdated } from '../../content/updated'
import { formatDate } from '../../utils/formatDate'
import { pagePath } from '../../routes'
import LangVersions from '../LangVersions'

export const P = ({ children }) => <p className="text-silver font-sans font-light leading-relaxed mb-4">{children}</p>
export const H2 = ({ children }) => <h2 className="font-serif text-3xl md:text-4xl text-offwhite mb-6">{children}</h2>

export function List({ items }) {
  return (
    <ul className="space-y-3 mb-5">
      {items.map(item => (
        <li key={item} className="flex gap-3 text-silver font-sans font-light leading-relaxed">
          <span className="mt-2.5 w-1.5 h-1.5 rotate-45 bg-gold/70 flex-shrink-0" aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function Breadcrumb({ lang, label }) {
  return (
    <nav aria-label={UI[lang].breadcrumb} className="mb-8">
      <ol className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-silver-dim">
        <li><a href={pagePath(lang, 'home')} className="hover:text-gold transition-colors duration-300">{UI[lang].home}</a></li>
        <li aria-hidden="true">›</li>
        <li><span aria-current="page" className="text-gold">{label}</span></li>
      </ol>
    </nav>
  )
}

// Encadré de réponse directe, juste sous le h1
export function Brief({ title, text, children }) {
  return (
    <div className="border border-gold/30 border-l-2 border-l-gold bg-canvas-2/80 p-5 md:p-6 mb-8">
      <h2 className="font-sans text-xs font-semibold tracking-[0.2em] uppercase text-gold mb-3">{title}</h2>
      <p className="text-offwhite font-sans leading-relaxed">{text}</p>
      {children}
    </div>
  )
}

// Date de mise à jour (= dateModified du JSON-LD) et autres langues
export function PageInfo({ page, lang }) {
  const date = pageUpdated(page)
  return (
    <>
      <p className="mt-2 text-xs text-silver-dim tracking-wide">{UI[lang].updated} <time dateTime={date}>{formatDate(date, lang)}</time></p>
      <LangVersions lang={lang} page={page} className="mt-2" />
    </>
  )
}
