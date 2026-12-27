// Amène un message (confirmation, échec d'envoi) sous l'en-tête fixe et lui
// donne le focus : le formulaire remplacé par un bloc plus court laissait la
// page plus bas que le message. Défilement immédiat : la page vient de changer
// de hauteur, un défilement animé pourrait s'arrêter au mauvais endroit.
// Décalage sous l'en-tête : classe scroll-mt-* de l'élément.
export function revealMessage(element, focusTarget = element) {
  if (!element) return
  element.scrollIntoView({ block: 'start', behavior: 'instant' })
  focusTarget?.focus({ preventScroll: true })
}
