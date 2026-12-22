// ── Tests des photos du chauffeur ────────────────────────────────────
// Lancer : npm test
// Fichiers générés présents (AVIF + WebP, 2 tailles, image de partage),
// textes alternatifs dans les 4 langues, og:image / twitter:image de
// chaque page, préchargement du hero (accueil uniquement) et, après un
// build : photo du hero prioritaire, toutes les autres en différé.
// ────────────────────────────────────────────────────────────────────
import { test } from 'node:test'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { LANGS, SERVICE_SLUGS, pagePath } from '../src/routes.js'
import { CHAUFFEUR_ALT, PAGE_PHOTO, PORTRAIT, WATER, chauffeurPhoto } from '../src/content/chauffeurPhotos.js'
import { headFor } from '../src/seo/head.js'
import FILES from '../src/constants/chauffeur-photos.json' with { type: 'json' }

const PUBLIC = new URL('../public', import.meta.url).pathname
const DIST = new URL('../dist', import.meta.url).pathname
const SRC = new URL('../images-src/chauffeur', import.meta.url).pathname

test('photos : chaque original a ses fichiers générés et ses textes alternatifs', () => {
  const originals = readdirSync(SRC).filter(f => f.endsWith('.jpg')).map(f => f.replace(/\.jpg$/, ''))
  assert.equal(originals.length, 7)
  assert.deepEqual(Object.keys(FILES).sort(), originals.sort())
  assert.deepEqual(Object.keys(CHAUFFEUR_ALT).sort(), originals.sort())
  for (const [name, f] of Object.entries(FILES)) {
    for (const fmt of ['avif', 'webp']) {
      assert.equal(f[fmt].length, 2, `${name} : 2 tailles ${fmt}`)
      assert.equal(f[fmt][0][0], 800)
      assert.equal(f[fmt][1][0], f.width)
      for (const [, url] of f[fmt]) assert.ok(existsSync(PUBLIC + url), `${url} absent`)
    }
    for (const lang of LANGS) {
      const alt = CHAUFFEUR_ALT[name][lang]
      assert.ok(alt && alt.length >= 30 && alt.length <= 150, `${name} : alt ${lang}`)
      // Les personnes visibles ne sont jamais présentées comme des clients
      assert.doesNotMatch(alt, /client|клиент/i, `${name} : alt ${lang}`)
    }
  }
  // Aucun doublon laissé dans le dossier du blog
  assert.ok(!existsSync(PUBLIC + '/img/blog/photos-site-cdg'))
  // Fichiers publiés = fichiers du manifeste (pas de fichier orphelin)
  const listed = new Set(Object.values(FILES).flatMap(f => [...f.avif, ...f.webp].map(([, u]) => u).concat(f.og ? [f.og.url] : [])))
  for (const file of readdirSync(PUBLIC + '/img/chauffeur')) assert.ok(listed.has('/img/chauffeur/' + file), `${file} orphelin`)
})

test('photos : og:image / twitter:image de la page et préchargement du hero', () => {
  for (const lang of LANGS) {
    for (const page of ['home', ...SERVICE_SLUGS]) {
      const head = headFor({ lang, page })
      const name = PAGE_PHOTO[page]
      const og = name ? `https://cdgtransfertvtc.fr${FILES[name].og.url}` : 'https://cdgtransfertvtc.fr/og-image.jpg'
      assert.ok(head.includes(`<meta property="og:image" content="${og}" />`), `${lang} ${page} : og:image`)
      assert.ok(head.includes(`<meta name="twitter:image" content="${og}" />`), `${lang} ${page} : twitter:image`)
      if (name) assert.ok(head.includes(`content="${chauffeurPhoto(name, lang).alt}"`), `${lang} ${page} : alt traduit`)
      if (name) assert.ok(existsSync(PUBLIC + FILES[name].og.url))
      assert.equal(head.includes('rel="preload" as="image"'), page === 'home', `${lang} ${page} : préchargement`)
    }
    assert.match(headFor({ lang, page: 'home' }), /rel="preload" as="image" type="image\/avif" imagesrcset="\/img\/chauffeur\/chauffeur-accueil-aeroport-pancarte-800-[0-9a-f]{8}\.avif 800w, [^"]+ 1600w" imagesizes="[^"]+" fetchpriority="high"/)
  }
})

test('après un build : hero prioritaire, autres photos en différé, CSP img-src self', { skip: !existsSync(DIST + '/index.html') && 'dist/ absent' }, () => {
  const imgs = (html) => [...html.matchAll(/<img [^>]*src="\/img\/chauffeur\/[^>]*>/g)].map(m => m[0])
  for (const lang of LANGS) {
    const home = imgs(readFileSync(`${DIST}${lang === 'fr' ? '/index' : '/' + lang}.html`, 'utf8'))
    assert.equal(home.length, 2, `${lang} : hero + portrait`)
    assert.match(home[0], /chauffeur-accueil-aeroport-pancarte/)
    assert.match(home[0], /fetchpriority="high"/)
    assert.doesNotMatch(home[0], /loading="lazy"/)
    assert.match(home[1], new RegExp(PORTRAIT))
    for (const page of SERVICE_SLUGS) {
      const list = imgs(readFileSync(`${DIST}${pagePath(lang, page)}.html`, 'utf8'))
      const expected = [PAGE_PHOTO[page], WATER].filter(Boolean)
      assert.equal(list.length, expected.length, `${lang} ${page}`)
      expected.forEach((name, i) => assert.match(list[i], new RegExp(name)))
      for (const img of list) assert.match(img, /loading="lazy" decoding="async"/)
    }
    for (const img of [...home, ...imgs(readFileSync(`${DIST}${pagePath(lang, 'vtc-aeroport-cdg')}.html`, 'utf8'))]) {
      assert.match(img, /width="\d+" height="\d+"/)
      assert.match(img, / alt="[^"]{30,}"/)
    }
  }
  const csp = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url))).headers[0].headers.find(h => h.key === 'Content-Security-Policy').value
  assert.match(csp, /img-src 'self';/)
})
