// ── Libellés et petits composants partagés de l'administration ───────
import { useEffect, useState } from 'react'
import { STATUS_LABEL } from '../../api/_lib/booking-rules.js'

export const VEHICLE_LABEL = { business: 'Classe E', luxe: 'Classe S', van: 'Classe V', eco: 'Tesla' }
export const STATUS_COLOR = {
  new: 'border-sky-500 text-sky-300', confirmed: 'border-amber-500 text-amber-300', deposit_paid: 'border-emerald-500 text-emerald-300',
  completed: 'border-silver text-silver', cancelled: 'border-red-700 text-red-300 line-through',
}
export const euros = (c) => (c == null ? '—' : `${(c / 100).toLocaleString('fr-FR', { minimumFractionDigits: c % 100 ? 2 : 0 })} €`)
export const dFr = (iso) => iso.split('-').reverse().join('/')

// Largeurs d'écran : cartes à la place du tableau sous 1024 px, vues
// compactes (calendrier, tarifs) sous 640 px
export const COMPACT = '(max-width: 1023px)'
export const PHONE = '(max-width: 639px)'
export function useMedia(query) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const on = () => setMatch(m.matches)
    on(); m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [query])
  return match
}

// Besoins particuliers signalés (animal, fauteuil, mineur) : libellés courts
export function SpecialNeeds({ b }) {
  const items = [
    b.animal && b.animal !== 'Non' && ['Animal', b.animal],
    b.wheelchair === 'Oui' && ['Fauteuil', 'Fauteuil roulant pliant'],
    b.unaccompanied_minor && b.unaccompanied_minor !== 'Non' && ['Mineur seul', b.unaccompanied_minor],
  ].filter(Boolean)
  if (!items.length) return null
  return (
    <span className="ml-1 inline-flex flex-wrap gap-1 align-middle">
      {items.map(([label, title]) => <span key={label} title={title} className="rounded bg-gold/15 text-gold-light px-1 text-[10px]">{label}</span>)}
    </span>
  )
}

export function StatusBadge({ s }) {
  return <span className={`inline-block rounded border px-1.5 text-xs ${STATUS_COLOR[s]}`}>{STATUS_LABEL[s]}</span>
}

// Numéro cliquable : ouvre l'application Téléphone
export function PhoneLink({ phone, className = '' }) {
  return <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className={`text-gold underline underline-offset-2 whitespace-nowrap ${className}`}>{phone}</a>
}

// Liste des courses sur téléphone : une carte par course
export function BookingCards({ list, onOpen }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {list.map(b => (
        <li key={b.id} className="card min-w-0 p-3 text-sm [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">{dFr(b.ride_date)} · {b.ride_time}</span>
            <StatusBadge s={b.status} />
          </div>
          <p className="mt-2">{b.name}</p>
          <PhoneLink phone={b.phone} className="inline-block py-1.5" />
          <p>{b.pickup} → {b.dropoff}</p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <span>{VEHICLE_LABEL[b.vehicle]} · <strong>{euros(b.price_cents)}</strong><SpecialNeeds b={b} /></span>
            <button type="button" className="btn btn-gold py-2.5 px-5" onClick={() => onOpen(b.id)} aria-label={`Fiche de ${b.name}`}>Fiche</button>
          </div>
        </li>
      ))}
    </ul>
  )
}

// Paiements reçus hors Stripe. Reste ouvert après la course : le solde est
// souvent réglé à bord, une fois la course terminée.
//   awaiting : acompte attendu → « Acompte payé »
//   sinon    : « Solde reçu » (complète en un clic) + total corrigeable
export function ManualPayment({ awaiting, value, onChange, busy, rest, onSubmit, onBalance }) {
  return (
    <div className="mb-4">
      {!awaiting && rest > 0 && (
        <button type="button" className="btn btn-gold mb-3" disabled={busy} onClick={onBalance}>Solde reçu : {euros(rest)}</button>
      )}
      <form className="flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); onSubmit() }}>
        <div><label className="label" htmlFor="manual">{awaiting ? 'Acompte reçu (virement, espèces) — €' : 'Total reçu hors Stripe, acompte compris (virement, espèces, carte à bord) — €'}</label><input id="manual" className="input w-32" inputMode="decimal" value={value} onChange={e => onChange(e.target.value)} /></div>
        <button className={`btn ${awaiting ? 'btn-gold' : ''}`} disabled={busy}>{awaiting ? 'Acompte payé' : 'Enregistrer'}</button>
      </form>
    </div>
  )
}
