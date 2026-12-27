// Amène un message (confirmation, échec d'envoi) sous l'en-tête fixe et lui
// donne le focus : le formulaire remplacé par un bloc plus court laissait la
// page plus bas que le message. Défilement immédiat : la page vient de changer
// de hauteur, un défilement animé pourrait s'arrêter au mauvais endroit.
// Décalage sous l'en-tête : classe scroll-mt-* de l'élément.
const RECHECK_MS = [80, 200, 400]
const USER_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown']

export function revealMessage(element, focusTarget = element, win = globalThis.window) {
  if (!element) return
  const place = () => {
    element.scrollIntoView({ block: 'start', behavior: 'instant' })
    return element.getBoundingClientRect().top
  }
  let top = place()
  focusTarget?.focus({ preventScroll: true })

  // Un défilement encore en cours (élan, animation) peut déplacer la page
  // juste après : position corrigée, sauf si le visiteur a repris la main
  let stopped = false
  const stop = () => {
    stopped = true
    USER_EVENTS.forEach(e => win.removeEventListener(e, stop))
  }
  USER_EVENTS.forEach(e => win.addEventListener(e, stop, { passive: true }))
  RECHECK_MS.forEach((ms, i) => win.setTimeout(() => {
    if (!stopped && element.isConnected && Math.abs(element.getBoundingClientRect().top - top) > 2) top = place()
    if (i === RECHECK_MS.length - 1) stop()
  }, ms))
}
