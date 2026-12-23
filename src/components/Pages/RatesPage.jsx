// ── Page /tarifs ─────────────────────────────────────────────────────
// Textes : src/content/tarifs.js ; prix : rateTable uniquement.
// Structure : fil d'Ariane, H1, réponse directe (« Combien coûte un VTC
// Paris-CDG ? »), tableau par trajet et par véhicule, mise à disposition,
// inclus dans le prix, trajets sur devis, liens vers les services, FAQ,
// formulaire de réservation.
// ────────────────────────────────────────────────────────────────────
import { TARIFS, TRIPS, TARIF_COLS, TARIF_HEADS } from '../../content/tarifs'
import { SERVICE_META_LIST } from '../../content/services/meta'
import { CONDITIONS } from '../../content/conditions'
import { UI } from '../../content/ui'
import { rateTable } from '../../constants/rates'
import { BUSINESS, AREA } from '../../constants/business'
import { pagePath } from '../../routes'
import ServiceRates from '../ServiceRates'
import Faq from '../Faq'
import BookingModule from '../BookingModule'
import { P, H2, List, Breadcrumb, Brief, PageInfo } from './parts'

const SECTION = 'py-12 md:py-14 px-6 border-t border-divider/60'
const LINK = 'underline underline-offset-4 decoration-gold/50 hover:text-gold transition-colors duration-300'

function TripTable({ lang, caption }) {
  const ui = UI[lang]
  return (
    <div className="my-6">
      <div className="border border-divider overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="bg-canvas-3/80">
              <th scope="col" className="py-4 px-3 md:px-4 text-left text-[10px] font-semibold tracking-[0.2em] uppercase text-silver-dim border-b border-divider">{ui.trip}</th>
              {TARIF_COLS.map(c => (
                <th key={c} scope="col" className="py-4 px-1 md:px-4 text-right text-[11px] font-semibold text-gold border-b border-divider">{TARIF_HEADS[lang][c]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TRIPS.map(({ id, rate, page, label }) => {
              const row = rateTable.find(r => r.key === rate)
              return (
                <tr key={id} className="border-b border-divider last:border-b-0">
                  <th scope="row" className="py-4 px-3 md:px-4 text-left font-sans font-medium text-offwhite">
                    {page ? <a href={pagePath(lang, page)} className={LINK}>{label[lang]}</a> : label[lang]}
                  </th>
                  {row
                    ? TARIF_COLS.map(c => <td key={c} className="py-4 px-1 md:px-4 text-right font-serif text-lg font-semibold text-offwhite whitespace-nowrap">{row[c]} €</td>)
                    : <td colSpan={TARIF_COLS.length} className="py-4 px-1 md:px-4 text-right text-xs italic text-silver">{ui.onQuote}</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-silver-dim italic">{ui.ratesNote} {CONDITIONS[lang].vat}</p>
    </div>
  )
}

export default function RatesPage({ lang, t }) {
  const c = TARIFS[lang]
  const ui = UI[lang]
  const cond = CONDITIONS[lang]
  return (
    <>
      <section className="relative pt-36 md:pt-44 pb-14 px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none bg-page-glow" aria-hidden="true" />
        <div className="relative max-w-4xl mx-auto">
          <Breadcrumb lang={lang} label={ui.rates} />
          <h1 className="font-serif text-4xl md:text-5xl text-offwhite leading-tight mb-8">{c.h1}</h1>
          <Brief title={c.question} text={c.answer} />
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mt-8">
            <a href="#booking" className="btn-primary">{ui.book}</a>
            <a href={`tel:${BUSINESS.phoneE164}`} className="btn-outline">{ui.call} <span className="whitespace-nowrap">{BUSINESS.phoneDisplay}</span></a>
          </div>
          <p className="mt-6 text-xs text-silver-dim tracking-wide">{ui.available} · {AREA[lang]}</p>
          <PageInfo page="tarifs" lang={lang} />
        </div>
      </section>

      <section className={SECTION}>
        <div className="max-w-3xl mx-auto">
          <H2>{c.tripsTitle}</H2>
          <TripTable lang={lang} caption={c.tripsTitle} />
        </div>
      </section>

      <section className={SECTION}>
        <div className="max-w-3xl mx-auto">
          <H2>{c.hourlyTitle}</H2>
          <ServiceRates rows={['hourly']} cols={TARIF_COLS} lang={lang} t={t} />
        </div>
      </section>

      <section className={SECTION}>
        <div className="max-w-3xl mx-auto">
          <H2>{c.includedTitle}</H2>
          <List items={[cond.included, cond.waiting, cond.tracking, cond.childSeats, cond.vat]} />
        </div>
      </section>

      <section className={SECTION}>
        <div className="max-w-3xl mx-auto">
          <H2>{c.quoteTitle}</H2>
          <List items={c.quotes} />
          <P>{c.quoteText}</P>
        </div>
      </section>

      <section className={SECTION}>
        <div className="max-w-3xl mx-auto">
          <H2>{c.detailTitle}</H2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            {SERVICE_META_LIST.map(s => (
              <li key={s.slug}><a href={pagePath(lang, s.slug)} className={`text-offwhite font-sans ${LINK}`}>{s.i18n[lang].nav}</a></li>
            ))}
          </ul>
        </div>
      </section>

      <Faq items={c.faq} title={ui.faqTitle} compact />

      <BookingModule t={t} lang={lang} />
    </>
  )
}
