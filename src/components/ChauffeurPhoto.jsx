// ── <ChauffeurPhoto> : photo du chauffeur, AVIF + WebP ───────────────
// 2 tailles (800 px et pleine largeur), width/height réservent la place
// (pas de décalage de mise en page). Chargement différé, sauf la photo
// prioritaire du hero de l'accueil (fetchpriority="high", préchargée
// dans le <head> : src/seo/head.js).
// ────────────────────────────────────────────────────────────────────
import { chauffeurPhoto } from '../content/chauffeurPhotos'

export default function ChauffeurPhoto({ name, lang, sizes, className, priority = false }) {
  const p = chauffeurPhoto(name, lang)
  const load = priority ? { loading: 'eager', fetchpriority: 'high' } : { loading: 'lazy', decoding: 'async' }
  return (
    <picture>
      <source type="image/avif" srcSet={p.avifSet} sizes={sizes} />
      <source type="image/webp" srcSet={p.webpSet} sizes={sizes} />
      <img src={p.src} alt={p.alt} width={p.width} height={p.height} className={className} {...load} />
    </picture>
  )
}
