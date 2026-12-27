// ── Espace d'administration CDG TRANSFERT VTC ────────────────────────
// Connexion → courses (liste filtrée ou calendrier jour / semaine / mois)
// → fiche course (statut, prix sur devis, liens de paiement Stripe,
// export / suppression RGPD) ; page Tarifs (tarifs, acompte, attente,
// historique, redéploiement du site).
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { api, setCsrf } from './api.js'
import { PASSWORD_MIN, PASSWORD_MAX, passwordError } from '../../api/_lib/password-rules.js'
import { STATUS_LABEL, STATUSES, nextStatuses, remainingCents, VEHICLES } from '../../api/_lib/booking-rules.js'
import { VEHICLE_LABEL, STATUS_COLOR, euros, dFr, useMedia, COMPACT, PHONE, SpecialNeeds, StatusBadge, PhoneLink, BookingCards, ManualPayment } from './ui.jsx'

const ZONE_LABEL = { city: 'Paris ↔ Paris', cdg: 'Paris ↔ CDG', orly: 'Paris ↔ Orly', beauvais: 'Paris ↔ Beauvais', quote: 'Sur devis' }
const ROW_LABEL = { airport: 'CDG / Orly ↔ Paris', city: 'Paris Centre-ville', beauvais: 'Beauvais ↔ Paris', hourly: 'Mise à disposition (€/h)' }
const pad = (n) => String(n).padStart(2, '0')
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const startOfWeek = (d) => addDays(d, -((d.getDay() + 6) % 7))   // lundi
const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

// Jeton du lien reçu par e-mail (/admin#lien=…) : lu puis retiré aussitôt de
// la barre d'adresse et de l'historique, gardé seulement en mémoire
function takeToken() {
  const token = window.location.hash.match(/^#lien=([A-Za-z0-9_-]+)$/)?.[1] ?? ''
  if (token) window.history.replaceState(null, '', window.location.pathname)
  return token
}

export default function App() {
  const [token, setToken] = useState(takeToken)
  const [firstLogin, setFirstLogin] = useState(false)
  const [state, setState] = useState('loading')   // loading | off | down | login | in
  const [features, setFeatures] = useState({})
  const [tab, setTab] = useState('list')
  const [openId, setOpenId] = useState(null)
  const [refresh, setRefresh] = useState(0)

  const check = useCallback(async () => {
    try {
      const s = await api('/api/admin/session')
      setCsrf(s.csrf); setFeatures(s.features); setState('in')
    } catch (e) {
      setFirstLogin(!!e.data?.firstLogin)
      setState(e.data?.configured === false ? 'off' : e.status === 401 ? 'login' : 'down')
    }
  }, [])
  useEffect(() => { check() }, [check])
  // Lien ouvert dans un onglet où l'administration est déjà affichée
  useEffect(() => {
    const onHash = () => { const t = takeToken(); if (t) setToken(t) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  if (token) return <NewPassword token={token} onClose={() => { setToken(''); setCsrf(''); setOpenId(null); setState('loading'); check() }} />

  if (state === 'loading') return <p className="p-8 text-silver">Chargement…</p>
  if (state === 'off') return (
    <main className="max-w-lg mx-auto p-8">
      <h1 className="text-2xl text-gold mb-4">Espace d’administration</h1>
      <p className="text-silver">L’espace d’administration n’est pas encore configuré (base de données ou adresse de l’administrateur manquante). Le site public fonctionne normalement.</p>
    </main>
  )
  if (state === 'down') return (
    <main className="max-w-lg mx-auto p-8">
      <h1 className="text-2xl text-gold mb-4">Espace momentanément indisponible</h1>
      <p className="text-silver mb-4">La base de données ne répond pas. Les demandes des clients continuent d’arriver par e-mail.</p>
      <button type="button" className="btn" onClick={() => { setState('loading'); check() }}>Réessayer</button>
    </main>
  )
  if (state === 'login') return firstLogin ? <FirstLogin onHasPassword={check} /> : <Login onDone={check} />

  const logout = async () => { try { await api('/api/admin/logout', { method: 'POST' }) } finally { setCsrf(''); setState('login') } }
  return (
    <div className="min-h-screen">
      {features.stripeTest && (
        <p role="status" className="bg-amber-400 text-canvas text-center text-sm font-semibold px-4 py-2">
          MODE TEST — clé Stripe de test : les paiements sont fictifs, n’envoyez pas ces liens à un vrai client.
        </p>
      )}
      <header className="border-b border-divider bg-canvas-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-3 px-4 py-3">
          <span className="text-gold font-semibold sm:mr-4">CDG TRANSFERT VTC · Admin</span>
          <nav aria-label="Sections" className="order-last sm:order-none w-full sm:w-auto flex gap-2">
            {[['list', 'Courses'], ['calendar', 'Calendrier'], ['rates', 'Tarifs']].map(([k, l]) => (
              <button key={k} type="button" className={`btn ${tab === k ? 'btn-gold' : ''}`} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>{l}</button>
            ))}
          </nav>
          <FeatureBadges f={features} className="hidden sm:flex" />
          <button type="button" className="btn ml-auto" onClick={logout}>Déconnexion</button>
        </div>
      </header>
      <main className="max-w-7xl mx-auto p-4">
        {tab === 'list' && <BookingList onOpen={setOpenId} refresh={refresh} />}
        {tab === 'calendar' && <Calendar onOpen={setOpenId} refresh={refresh} />}
        {tab === 'rates' && <Rates features={features} />}
        {/* Téléphone : état des services en bas, pour voir les courses tout de suite */}
        <FeatureBadges f={features} className="flex sm:hidden mt-8" />
      </main>
      {openId && <BookingDetail id={openId} features={features} onClose={() => setOpenId(null)} onChange={() => setRefresh(r => r + 1)} />}
    </div>
  )
}

function FeatureBadges({ f, className }) {
  const items = [['stripe', 'Stripe'], ['mail', 'E-mails clients'], ['adminMail', 'E-mails admin'], ['deploy', 'Redéploiement'], ['cron', 'Purge RGPD']]
  return (
    <ul className={`${className} flex-wrap gap-2 text-xs`} aria-label="Fonctions">
      {items.map(([k, l]) => (
        <li key={k} className={`rounded border px-2 py-0.5 ${f[k] ? 'border-emerald-600 text-emerald-300' : 'border-divider text-silver-dim'}`}>
          {l} : {k === 'stripe' && f.stripeTest ? 'test' : f[k] ? 'actif' : 'non configuré'}
        </li>
      ))}
    </ul>
  )
}

function Login({ onDone }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try { const r = await api('/api/admin/login', { method: 'POST', body: { email, password } }); setCsrf(r.csrf); setPassword(''); onDone() }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return (
    <main className="max-w-sm mx-auto mt-24 card">
      <h1 className="text-xl text-gold mb-4">Connexion</h1>
      <form onSubmit={submit} className="space-y-3">
        <div><label className="label" htmlFor="email">E-mail</label><input id="email" className="input w-full" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></div>
        <div><label className="label" htmlFor="password">Mot de passe</label><input id="password" className="input w-full" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></div>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <button className="btn btn-gold w-full justify-center" disabled={busy}>Se connecter</button>
      </form>
      <div className="mt-6 border-t border-divider pt-4">
        <LinkRequest label="Mot de passe oublié" />
      </div>
    </main>
  )
}

// Tant qu'aucun mot de passe n'existe en base
function FirstLogin({ onHasPassword }) {
  return (
    <main className="max-w-sm mx-auto mt-24 card">
      <h1 className="text-xl text-gold mb-4">Première connexion</h1>
      <p className="text-sm text-silver mb-4">Aucun mot de passe n’existe encore. Un lien pour le créer est envoyé à l’adresse de l’administrateur, et à elle seule.</p>
      <LinkRequest label="Recevoir le lien" gold />
      <button type="button" className="btn w-full justify-center mt-3" onClick={onHasPassword}>J’ai déjà créé mon mot de passe</button>
    </main>
  )
}

// Demande de lien : aucune adresse à saisir, l'envoi va toujours à ADMIN_EMAIL
function LinkRequest({ label, gold }) {
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const ask = async () => {
    setBusy(true); setMsg(''); setError('')
    try {
      await api('/api/admin/password', { method: 'POST' })
      setMsg('Demande reçue. Le lien arrive à l’adresse de l’administrateur ; il est valable 30 minutes. Rien après quelques minutes ? Regardez dans les indésirables. Les demandes sont limitées : au-delà, attendez une heure.')
    } catch (e) { setError(e.status ? e.message : 'Connexion impossible. Vérifiez votre accès à Internet.') } finally { setBusy(false) }
  }
  return (
    <>
      <button type="button" className={`btn w-full justify-center ${gold ? 'btn-gold' : ''}`} disabled={busy} onClick={ask}>{label}</button>
      {msg && <p role="status" className="mt-3 text-sm text-emerald-300">{msg}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
    </>
  )
}

// Choix du mot de passe après ouverture du lien reçu par e-mail
function NewPassword({ token, onClose }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [done, setDone] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const invalid = passwordError(password, confirmation)
    if (invalid) { setError(invalid); return }
    setBusy(true); setError('')
    try { setDone(await api('/api/admin/password', { method: 'PUT', body: { token, password, confirm: confirmation } })); setPassword(''); setConfirmation('') }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  if (done) return (
    <main className="max-w-sm mx-auto mt-24 card">
      <h1 className="text-xl text-gold mb-4">Mot de passe enregistré</h1>
      <p role="status" className="text-sm text-silver mb-4">Toutes les sessions ont été fermées. {done.alertSent ? 'Un e-mail d’alerte vous a été envoyé.' : 'L’e-mail d’alerte n’a pas pu être envoyé.'}</p>
      <button type="button" className="btn btn-gold w-full justify-center" onClick={onClose}>Aller à la connexion</button>
    </main>
  )
  return (
    <main className="max-w-sm mx-auto mt-24 card">
      <h1 className="text-xl text-gold mb-4">Choisir le mot de passe</h1>
      <form onSubmit={submit} className="space-y-3">
        <div><label className="label" htmlFor="new-password">Mot de passe ({PASSWORD_MIN} caractères minimum)</label><input id="new-password" className="input w-full" type="password" autoComplete="new-password" required maxLength={PASSWORD_MAX} value={password} onChange={e => setPassword(e.target.value)} /></div>
        <div><label className="label" htmlFor="confirm-password">Le même mot de passe, une seconde fois</label><input id="confirm-password" className="input w-full" type="password" autoComplete="new-password" required maxLength={PASSWORD_MAX} value={confirmation} onChange={e => setConfirmation(e.target.value)} /></div>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <button className="btn btn-gold w-full justify-center" disabled={busy}>Enregistrer</button>
        <button type="button" className="btn w-full justify-center" onClick={onClose}>Retour</button>
      </form>
    </main>
  )
}

function useBookings(params, refresh) {
  const [data, setData] = useState({ list: [], error: '', loading: true })
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString()
  useEffect(() => {
    let live = true
    setData(d => ({ ...d, loading: true }))
    api(`/api/admin/bookings${qs ? `?${qs}` : ''}`)
      .then(r => live && setData({ list: r.bookings, error: '', loading: false }))
      .catch(e => live && setData({ list: [], error: e.message, loading: false }))
    return () => { live = false }
  }, [qs, refresh])
  return data
}

function BookingList({ onOpen, refresh }) {
  const compact = useMedia(COMPACT)
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState(ymd(new Date()))
  const [to, setTo] = useState('')
  const { list, error, loading } = useBookings({ status, from, to: to && ymd(addDays(new Date(to), 1)) }, refresh)
  return (
    <section aria-labelledby="h-list">
      <h1 id="h-list" className="text-xl text-gold mb-3">Courses</h1>
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 mb-4 items-end">
        <div className="min-w-0"><label className="label" htmlFor="f-status">Statut</label>
          <select id="f-status" className="input w-full" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">Tous</option>
            {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select></div>
        <div className="min-w-0"><label className="label" htmlFor="f-from">Du</label><input id="f-from" type="date" className="input w-full" value={from} onChange={e => setFrom(e.target.value)} /></div>
        <div className="min-w-0"><label className="label" htmlFor="f-to">Au</label><input id="f-to" type="date" className="input w-full" value={to} onChange={e => setTo(e.target.value)} /></div>
        <button type="button" className="btn justify-center" onClick={() => { setStatus(''); setFrom(''); setTo('') }}>Tout afficher</button>
      </div>
      {error && <p role="alert" className="text-red-300">{error}</p>}
      {loading ? <p className="text-silver">Chargement…</p> : !list.length ? <p className="text-silver">Aucune course.</p> : compact ? <BookingCards list={list} onOpen={onOpen} /> : (
        <div className="relative overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-silver border-b border-divider">
              <th className="py-2 pr-3">Date</th><th className="pr-3">Client</th><th className="pr-3">Trajet</th><th className="pr-3">Véhicule</th><th className="pr-3">Prix</th><th className="pr-3">Statut</th><th><span className="sr-only">Ouvrir</span></th>
            </tr></thead>
            <tbody>
              {list.map(b => (
                <tr key={b.id} className="border-b border-divider align-top">
                  <td className="py-2 pr-3 whitespace-nowrap">{dFr(b.ride_date)} {b.ride_time}</td>
                  <td className="pr-3">{b.name}<br /><PhoneLink phone={b.phone} /></td>
                  <td className="pr-3">{b.pickup} → {b.dropoff}</td>
                  <td className="pr-3">{VEHICLE_LABEL[b.vehicle]}<SpecialNeeds b={b} /></td>
                  <td className="pr-3 whitespace-nowrap">{euros(b.price_cents)}</td>
                  <td className="pr-3"><StatusBadge s={b.status} /></td>
                  <td><button type="button" className="btn" onClick={() => onOpen(b.id)}>Fiche</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function Calendar({ onOpen, refresh }) {
  const phone = useMedia(PHONE)
  const [view, setView] = useState(phone ? 'day' : 'week')   // téléphone : un jour à la fois
  const [cursor, setCursor] = useState(() => new Date())
  const range = useMemo(() => {
    if (view === 'day') return [cursor, addDays(cursor, 1)]
    if (view === 'week') { const s = startOfWeek(cursor); return [s, addDays(s, 7)] }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const s = startOfWeek(first)
    return [s, addDays(s, 42)]
  }, [view, cursor])
  // marge d'un jour : le filtre se fait ensuite sur la date de Paris (ride_date)
  const { list, error } = useBookings({ from: ymd(addDays(range[0], -1)), to: ymd(addDays(range[1], 1)) }, refresh)
  const byDay = useMemo(() => {
    const m = {}
    for (const b of list) (m[b.ride_date] ??= []).push(b)
    for (const k in m) m[k].sort((a, b) => a.ride_time.localeCompare(b.ride_time))
    return m
  }, [list])
  const step = (n) => setCursor(c => view === 'month' ? new Date(c.getFullYear(), c.getMonth() + n, 1) : addDays(c, n * (view === 'week' ? 7 : 1)))
  const days = []
  for (let d = range[0]; d < range[1]; d = addDays(d, 1)) days.push(d)
  const title = view === 'month'
    ? cursor.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : view === 'week' ? `Semaine du ${range[0].toLocaleDateString('fr-FR')}` : cursor.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  const stacked = phone && view === 'week'   // semaine sur téléphone : jours l'un sous l'autre

  const Item = ({ b }) => (
    <button type="button" onClick={() => onOpen(b.id)} aria-label={`${b.ride_time} ${b.name}, ${VEHICLE_LABEL[b.vehicle]}, ${STATUS_LABEL[b.status]}`}
      className={`block w-full text-left rounded border mb-1 bg-canvas-3 hover:border-gold break-words ${phone && view !== 'month' ? 'text-sm px-3 py-2.5' : 'text-xs px-1 py-0.5'} ${STATUS_COLOR[b.status]}`}>
      <span className="font-semibold">{b.ride_time}</span>
      {/* Mois sur téléphone : l'heure seule, les cases sont trop étroites */}
      {!(phone && view === 'month') && <> {b.name} · {VEHICLE_LABEL[b.vehicle]}<SpecialNeeds b={b} /></>}
    </button>
  )
  return (
    <section aria-labelledby="h-cal">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <h1 id="h-cal" className="w-full sm:w-auto text-xl text-gold sm:mr-4 first-letter:uppercase">{title}</h1>
        <button type="button" className="btn" onClick={() => step(-1)} aria-label="Précédent">‹</button>
        <button type="button" className="btn" onClick={() => setCursor(new Date())}>Aujourd’hui</button>
        <button type="button" className="btn" onClick={() => step(1)} aria-label="Suivant">›</button>
        <div className="sm:ml-auto flex gap-2" role="group" aria-label="Vue">
          {[['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois']].map(([k, l]) => (
            <button key={k} type="button" className={`btn ${view === k ? 'btn-gold' : ''}`} aria-pressed={view === k} onClick={() => setView(k)}>{l}</button>
          ))}
        </div>
      </div>
      {error && <p role="alert" className="text-red-300">{error}</p>}
      {view === 'day' ? (
        <div className="card">{(byDay[ymd(cursor)] ?? []).map(b => <Item key={b.id} b={b} />)}{!byDay[ymd(cursor)] && <p className="text-silver">Aucune course ce jour.</p>}</div>
      ) : (
        <div className={`grid gap-1 ${stacked ? '' : 'grid-cols-7'}`}>
          {!stacked && DAYS.map(d => <div key={d} className="text-xs text-silver text-center">{d}</div>)}
          {days.map(d => {
            const key = ymd(d)
            const other = view === 'month' && d.getMonth() !== cursor.getMonth()
            return (
              <div key={key} className={`min-w-0 ${stacked ? '' : 'min-h-24'} rounded border border-divider p-1 ${other ? 'opacity-40' : ''} ${key === ymd(new Date()) ? 'border-gold' : ''}`}>
                <div className="text-xs text-silver mb-1">{stacked ? d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : d.getDate()}</div>
                {(byDay[key] ?? []).map(b => <Item key={b.id} b={b} />)}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

function BookingDetail({ id, features, onClose, onChange }) {
  const [data, setData] = useState(null)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [price, setPrice] = useState('')
  const [manual, setManual] = useState('')
  const [notes, setNotes] = useState('')
  const [send, setSend] = useState(true)
  const [link, setLink] = useState('')

  const load = useCallback(async () => {
    try {
      const r = await api(`/api/admin/booking?id=${id}`)
      setData(r); setPrice(r.booking.price_cents != null ? String(r.booking.price_cents / 100) : ''); setManual(String((['new', 'confirmed'].includes(r.booking.status) && !r.booking.paid_cents ? r.deposit_cents ?? 0 : r.booking.manual_cents) / 100)); setNotes(r.booking.notes ?? '')
    } catch (e) { if (e.status !== 404) setError(e.message) }
  }, [id])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const run = async (fn, ok) => {
    setBusy(true); setError(''); setMsg('')
    try { const r = await fn(); setMsg(ok(r)); if (r.warning) setError(r.warning); await load(); onChange() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const mailInfo = (mails = []) => mails.map(m => `E-mail ${m.type === 'review' ? 'de remerciement' : 'd’annulation'} : ${m.sent ? 'envoyé' : `non envoyé (${m.reason})`}`).join(' · ')
  const toCents = (v) => Math.round(Number(String(v).replace(',', '.')) * 100)

  if (!data) return <Modal onClose={onClose}>{error ? <p role="alert" className="text-red-300">{error}</p> : <p className="text-silver">Chargement…</p>}</Modal>
  const b = data.booking
  const rest = remainingCents(b)
  const rows = [
    ['Date', `${dFr(b.ride_date)} à ${b.ride_time} (heure de Paris)`], ['Client', b.name], ['Téléphone', <PhoneLink phone={b.phone} />], ['E-mail', b.email ?? '—'],
    ['Départ', b.pickup], ['Arrivée', b.dropoff], ['Vol / train', b.flight ?? '—'], ['Véhicule', VEHICLE_LABEL[b.vehicle]],
    ['Passagers / bagages', `${b.passengers} / ${b.luggage}`], ['Sièges enfants', b.child_seats],
    ['Animal', b.animal ?? 'Non'], ['Fauteuil roulant pliant', b.wheelchair ?? 'Non'], ['Mineur sans ses parents', b.unaccompanied_minor ?? 'Non'],
    ['Zone', ZONE_LABEL[b.zone]],
    ['Langue', b.lang.toUpperCase()], ['Prix', euros(b.price_cents)], ['Payé', euros(b.paid_cents)], ...(rest > 0 && b.status !== 'cancelled' ? [['Reste à recevoir', euros(rest)]] : []), ['Reçue le', new Date(b.created_at).toLocaleString('fr-FR')],
  ]
  const canMail = features.mail && !!b.email
  const priceEdited = (price ? toCents(price) : null) !== b.price_cents   // prix saisi, pas encore enregistré
  const activeLink = link && data.payments.some(p => p.url === link && p.status === 'open')
  const awaiting = ['new', 'confirmed'].includes(b.status)   // acompte attendu
  const closed = ['completed', 'cancelled'].includes(b.status)
  return (
    <Modal onClose={onClose} title={`Course de ${b.name}`}>
      <p className="mb-3"><StatusBadge s={b.status} /></p>
      <dl className="grid grid-cols-[7.5rem_minmax(0,1fr)] sm:grid-cols-[10rem_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm mb-4 [overflow-wrap:anywhere]">
        {rows.map(([k, v]) => <Fragment key={k}><dt className="text-silver">{k}</dt><dd>{v}</dd></Fragment>)}
      </dl>

      <h3 className="text-gold mb-2">Statut</h3>
      <div className="flex flex-wrap gap-2 mb-4">
        {nextStatuses(b.status).filter(s => s !== 'deposit_paid').map(s => (
          <button key={s} type="button" disabled={busy} className={`btn ${s === 'cancelled' ? 'btn-danger' : 'btn-gold'}`}
            onClick={() => (s !== 'cancelled' || confirm(`Annuler cette course ? ${features.mail && b.email ? 'Un e-mail d’annulation sera envoyé au client.' : 'Aucun e-mail ne sera envoyé : prévenez le client.'}`)) &&
              run(() => api(`/api/admin/booking?id=${id}`, { method: 'PATCH', body: { status: s } }), r => `Statut : ${STATUS_LABEL[s]}. ${mailInfo(r.mails)}`)}>
            → {STATUS_LABEL[s]}
          </button>
        ))}
        {!nextStatuses(b.status).length && <p className="text-sm text-silver">Aucun changement de statut possible : course {STATUS_LABEL[b.status].toLowerCase()}.</p>}
      </div>

      {!closed && (
        <form className="flex flex-wrap items-end gap-2 mb-4" onSubmit={e => { e.preventDefault(); run(() => api(`/api/admin/booking?id=${id}`, { method: 'PATCH', body: { price_cents: price ? toCents(price) : null } }), () => 'Prix enregistré : il sera utilisé pour le prochain lien de paiement.') }}>
          <div><label className="label" htmlFor="price">{b.zone === 'quote' ? 'Prix sur devis (€ TTC)' : 'Prix annoncé au client, modifiable (€ TTC)'}</label><input id="price" className="input w-32" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} /></div>
          <button className={`btn ${priceEdited ? 'btn-gold' : ''}`} disabled={busy || !priceEdited}>Enregistrer le prix</button>
        </form>
      )}

      <h3 className="text-gold mb-2">Paiement</h3>
      {features.stripeTest && !closed && <p className="mb-2 inline-block rounded bg-amber-400 text-canvas text-xs font-semibold px-2 py-1">MODE TEST — paiements fictifs</p>}
      {features.stripe && !closed && <div className="flex flex-wrap items-center gap-2 mb-2">
        {[['deposit', 'Envoyer le lien d’acompte'], ['full', 'Lien paiement total']].map(([k, l]) => (
          <button key={k} type="button" className="btn btn-gold" disabled={busy || priceEdited || b.price_cents == null || (k === 'deposit' && b.paid_cents > 0) || b.paid_cents >= b.price_cents}
            onClick={() => run(() => api('/api/admin/payment-link', { method: 'POST', body: { id, kind: k, send: send && canMail } }), r => { setLink(r.url); return `Lien créé : ${euros(r.amount_cents)}. E-mail : ${r.mail.sent ? 'envoyé' : `non envoyé (${r.mail.reason})`}` })}>{l}</button>
        ))}
        {canMail
          ? <label className="text-sm flex items-center gap-1"><input type="checkbox" checked={send} onChange={e => setSend(e.target.checked)} /> envoyer par e-mail</label>
          : <span className="text-sm text-silver">Lien à copier puis à envoyer par WhatsApp ou SMS.</span>}
      </div>}
      {features.stripe && !closed && priceEdited && <p className="text-sm text-amber-300 mb-2">Enregistrez d’abord le nouveau prix : le lien utilisera ce montant.</p>}
      {features.stripe && !closed && b.price_cents == null && <p className="text-sm text-silver mb-2">Définissez d’abord le prix (course sur devis).</p>}
      {activeLink && (
        <div className="flex gap-2 mb-2">
          <input className="input flex-1 min-w-0" readOnly value={link} aria-label="Lien de paiement" onFocus={e => e.target.select()} />
          <button type="button" className="btn" onClick={() => navigator.clipboard?.writeText(link).then(() => setMsg('Lien copié.'))}>Copier</button>
        </div>
      )}
      {data.payments.length > 0 && (
        <ul className="text-sm mb-2">
          {data.payments.map(p => <li key={p.session_id}>{p.kind === 'deposit' ? 'Acompte' : 'Paiement'} {euros(p.amount_cents)} — {paymentState(p)} ({new Date(p.created_at).toLocaleString('fr-FR')})</li>)}
        </ul>
      )}
      {b.status !== 'cancelled' && (
        <ManualPayment awaiting={awaiting} value={manual} onChange={setManual} busy={busy} rest={rest}
          onSubmit={() => run(() => api(`/api/admin/booking?id=${id}`, { method: 'PATCH', body: { manual_cents: toCents(manual || 0), ...(awaiting ? { status: 'deposit_paid' } : {}) } }), () => (awaiting ? 'Acompte payé enregistré.' : 'Montant reçu enregistré.'))}
          onBalance={() => confirm(`Enregistrer ${euros(rest)} reçus ? La course sera entièrement payée.`) &&
            run(() => api(`/api/admin/booking?id=${id}`, { method: 'PATCH', body: { manual_cents: b.manual_cents + rest } }), () => 'Solde enregistré : course entièrement payée.')} />
      )}

      <form className="mb-4" onSubmit={e => { e.preventDefault(); run(() => api(`/api/admin/booking?id=${id}`, { method: 'PATCH', body: { notes } }), () => 'Note enregistrée.') }}>
        <label className="label" htmlFor="notes">Notes internes</label>
        <textarea id="notes" className="input w-full h-20" maxLength={2000} value={notes} onChange={e => setNotes(e.target.value)} />
        <button className="btn mt-1" disabled={busy}>Enregistrer la note</button>
      </form>

      <h3 className="text-gold mb-2">Données personnelles</h3>
      <div className="flex flex-wrap gap-2">
        <a className="btn" href={`/api/admin/booking?id=${id}&export=1`} download>Exporter (JSON)</a>
        <button type="button" className="btn btn-danger" disabled={busy}
          onClick={() => confirm('Supprimer définitivement cette réservation et ses paiements ? Cette action est irréversible.') &&
            run(() => api(`/api/admin/booking?id=${id}`, { method: 'DELETE' }), () => { onClose(); return '' })}>Supprimer</button>
      </div>
      {msg && <p role="status" className="mt-3 text-sm text-emerald-300">{msg}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
    </Modal>
  )
}

// Lien Stripe : valable 23 h ; « test » = créé avec une clé de test
function paymentState(p) {
  const old = Date.now() - new Date(p.created_at) > 23 * 3600e3
  const s = p.status === 'paid' ? 'payé' : p.status === 'expired' ? 'lien fermé' : old ? 'lien expiré' : 'en attente'
  return p.session_id.startsWith('cs_test_') ? `${s}, TEST` : s
}

function Modal({ children, onClose, title = 'Course' }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-2xl h-full overflow-y-auto bg-canvas-2 border-l border-divider p-4 sm:p-5">
        <div className="flex items-start gap-3 mb-3">
          <h2 className="min-w-0 text-lg text-gold [overflow-wrap:anywhere]">{title}</h2>
          <button type="button" className="btn ml-auto" onClick={onClose} autoFocus>Fermer</button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Rates({ features }) {
  const phone = useMedia(PHONE)
  const [data, setData] = useState(null)
  const [form, setForm] = useState(null)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    try { const r = await api('/api/admin/rates'); setData(r); setForm(structuredClone(r.settings)) } catch (e) { setError(e.message) }
  }, [])
  useEffect(() => { load() }, [load])
  if (!form) return error ? <p role="alert" className="text-red-300">{error}</p> : <p className="text-silver">Chargement…</p>

  const setRate = (row, v, value) => setForm(f => ({ ...f, rates: { ...f.rates, [row]: { ...f.rates[row], [v]: value } } }))
  const rateInput = (row, v, width) => (
    <input id={`${row}-${v}`} className={`input ${width}`} type="number" inputMode="numeric" min="1" max="10000" step="1" required
      aria-label={`${ROW_LABEL[row]} — ${VEHICLE_LABEL[v]}`} value={form.rates[row][v]} onChange={e => setRate(row, v, e.target.value)} />
  )
  const setPolicy = (k, value) => setForm(f => ({ ...f, policy: { ...f.policy, [k]: value } }))
  const save = async (e) => {
    e.preventDefault()
    if (!confirm('Enregistrer ces tarifs ? Le site sera redéployé avec les nouveaux montants.')) return
    setBusy(true); setError(''); setMsg('')
    const num = (v) => Number(v)
    const body = {
      rates: Object.fromEntries(Object.entries(form.rates).map(([r, o]) => [r, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, num(v)]))])),
      policy: Object.fromEntries(Object.entries(form.policy).map(([k, v]) => [k, num(v)])),
    }
    try {
      const r = await api('/api/admin/rates', { method: 'PUT', body })
      setMsg(`Tarifs enregistrés. Redéploiement : ${r.deploy.triggered ? 'lancé (en ligne dans quelques minutes)' : `non lancé (${r.deploy.reason})`}.`)
      await load()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return (
    <section aria-labelledby="h-rates">
      <h1 id="h-rates" className="text-xl text-gold mb-3">Tarifs (€ TTC)</h1>
      <p className="text-sm text-silver mb-4 max-w-3xl">
        Ces montants valent pour les nouvelles demandes ; une demande déjà reçue garde le prix annoncé au client (modifiable dans sa fiche). Le site public les reprend au prochain déploiement
        {features.deploy ? ', lancé automatiquement à l’enregistrement' : ' (Deploy Hook non configuré : redéployez depuis Vercel)'}.
        Attention : des articles et des pages citent les prix, l’acompte (30 %) et l’attente incluse (1 h / 20 min) en toutes lettres ;
        si un montant cité change, le déploiement est refusé tant que ces textes n’ont pas été mis à jour, et le site reste sur les anciens tarifs.
      </p>
      <form onSubmit={save}>
        {phone ? Object.keys(ROW_LABEL).map(row => (
          <fieldset key={row} className="card mb-3 p-3">
            <legend className="px-1 text-sm text-gold">{ROW_LABEL[row]}</legend>
            <div className="grid grid-cols-2 gap-3">
              {VEHICLES.map(v => (
                <div key={v} className="min-w-0"><label className="label" htmlFor={`${row}-${v}`}>{VEHICLE_LABEL[v]}</label>{rateInput(row, v, 'w-full')}</div>
              ))}
            </div>
          </fieldset>
        )) : <div className="relative overflow-x-auto mb-4">
          <table className="text-sm">
            <thead><tr className="text-silver text-left"><th className="pr-3 py-1">Zone</th>{VEHICLES.map(v => <th key={v} className="pr-3">{VEHICLE_LABEL[v]}</th>)}</tr></thead>
            <tbody>
              {Object.keys(ROW_LABEL).map(row => (
                <tr key={row}>
                  <th scope="row" className="pr-3 py-1 text-left font-normal">{ROW_LABEL[row]}</th>
                  {VEHICLES.map(v => (
                    <td key={v} className="pr-3">{rateInput(row, v, 'w-20')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
        <div className="flex flex-wrap gap-4 mb-4">
          {[['depositPct', 'Acompte (%)', 100], ['airportWaitMin', 'Attente incluse aéroport (min)', 600], ['otherWaitMin', 'Attente incluse ailleurs (min)', 600]].map(([k, l, max]) => (
            <div key={k}><label className="label" htmlFor={k}>{l}</label><input id={k} className="input w-28" type="number" min="0" max={max} step="1" required value={form.policy[k]} onChange={e => setPolicy(k, e.target.value)} /></div>
          ))}
        </div>
        <button className="btn btn-gold" disabled={busy}>Enregistrer</button>
      </form>
      {msg && <p role="status" className="mt-3 text-sm text-emerald-300">{msg}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
      <h2 className="text-gold mt-8 mb-2">Historique des modifications</h2>
      {!data.history.length ? <p className="text-sm text-silver">Aucune modification enregistrée.</p> : (
        <ul className="text-sm space-y-1">
          {data.history.map((h, i) => <li key={i}>{new Date(h.at).toLocaleString('fr-FR')} — {describeChange(h.before, h.after)}</li>)}
        </ul>
      )}
    </section>
  )
}

function describeChange(before, after) {
  const out = []
  for (const row of Object.keys(ROW_LABEL)) for (const v of VEHICLES) {
    const a = before?.rates?.[row]?.[v], b = after?.rates?.[row]?.[v]
    if (a !== b) out.push(`${ROW_LABEL[row]} ${VEHICLE_LABEL[v]} : ${a ?? '—'} → ${b} €`)
  }
  for (const k of ['depositPct', 'airportWaitMin', 'otherWaitMin']) {
    if (before?.policy?.[k] !== after?.policy?.[k]) out.push(`${k} : ${before?.policy?.[k] ?? '—'} → ${after?.policy?.[k]}`)
  }
  return out.length ? out.join(' ; ') : 'aucun changement'
}
