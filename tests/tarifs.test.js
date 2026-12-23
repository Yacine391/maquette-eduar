// ── Tests de /tarifs, des encadrés « En bref », des dates et des langues
// Prix = rateTable, durées = tableaux des pages, JSON-LD = texte affiché,
// liens visibles et hreflang réciproques entre les 4 langues (dist/).
// Lancer : npm test
// ────────────────────────────────────────────────────────────────────
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { TARIFS, TRIPS, TARIF_COLS } from '../src/content/tarifs.js'
import { rateTable } from '../src/constants/rates.js'
import { SERVICES } from '../src/content/services/index.js'
import { SERVICE_META } from '../src/content/services/meta.js'
import { pageUpdated } from '../src/content/updated.js'
import { jsonLd } from '../src/seo/schema.js'
import { headFor } from '../src/seo/head.js'
import { sitemapXml, llmsTxt } from '../src/seo/files.js'
import { UI } from '../src/content/ui.js'
import { LANGS, ROUTES, SERVICE_SLUGS, RATES_SLUG, pagePath, pageUrl, pageFile, parsePath } from '../src/routes.js'

const row = (key) => rateTable.find(r => r.key === key)
const wordCount = (s) => s.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length
const prices = (s) => [...s.matchAll(/€\s?(\d+)|(\d+)\s?€/g)].map(m => Number(m[1] ?? m[2]))
const node = (route, type) => jsonLd(route)['@graph'].find(n => n['@type'] === type)
const dist = (f) => new URL(`../dist/${f}`, import.meta.url)
const noDist = !existsSync(dist('tarifs.html')) && 'dist/ absent'

test('/tarifs : 4 routes, réponse directe de 40 à 60 mots avec les prix CDG du tableau', () => {
  for (const lang of LANGS) {
    assert.ok(ROUTES.some(r => r.lang === lang && r.page === RATES_SLUG))
    assert.deepEqual(parsePath(pagePath(lang, RATES_SLUG)), { lang, page: RATES_SLUG })
    const n = wordCount(TARIFS[lang].answer)
    assert.ok(n >= 40 && n <= 60, `${lang} : ${n} mots`)
    assert.deepEqual(prices(TARIFS[lang].answer), TARIF_COLS.map(c => row('airport')[c]), lang)
    assert.equal(TARIFS[lang].quotes.length, TARIFS.fr.quotes.length)
    assert.equal(TARIFS[lang].faq.length, TARIFS.fr.faq.length)
    for (const trip of TRIPS) assert.ok(trip.label[lang], `${trip.id} ${lang}`)
  }
  // Disneyland : sur devis, jamais de prix
  assert.equal(TRIPS.find(x => x.id === 'disneyland').rate, null)
  assert.ok(llmsTxt().includes(pageUrl('fr', RATES_SLUG)))
})

test('/tarifs : JSON-LD Service + Offer (prix du tableau, TTC), FAQPage, BreadcrumbList', () => {
  for (const lang of LANGS) {
    const route = { lang, page: RATES_SLUG }
    const expected = [...TRIPS.filter(x => x.rate).map(x => x.rate), 'hourly'].flatMap(k => TARIF_COLS.map(c => String(row(k)[c])))
    const { offers } = node(route, 'Service')
    assert.deepEqual(offers.map(o => o.price), expected)
    assert.equal(new Set(offers.map(o => o.name)).size, offers.length, 'offres en double')
    for (const o of offers) { assert.equal(o.priceCurrency, 'EUR'); assert.equal(o.priceSpecification.valueAddedTaxIncluded, true) }
    const faq = node(route, 'FAQPage').mainEntity
    assert.deepEqual(faq.map(q => q.name), [TARIFS[lang].question, ...TARIFS[lang].faq.map(f => f.q)])
    assert.deepEqual(node(route, 'BreadcrumbList').itemListElement.map(i => i.item), [pageUrl(lang, 'home'), pageUrl(lang, RATES_SLUG)])
  }
})

test('« En bref » : 2 ou 3 phrases, prix de départ du tableau et durées déjà publiées sur la page', () => {
  for (const slug of SERVICE_SLUGS) for (const lang of LANGS) {
    const where = `${slug} (${lang})`
    const { brief, sections } = SERVICES[slug].i18n[lang]
    const n = brief.split(/[.!?](?:\s|$)/).filter(Boolean).length
    assert.ok(n >= 2 && n <= 3, `${where} : ${n} phrases`)
    const { rates, vehicleCols } = SERVICE_META[slug]
    const allowed = rates.flatMap(k => (vehicleCols ?? ['business', 'luxe', 'van', 'eco']).map(c => row(k)[c]))
    const found = prices(brief)
    if (rates.length) assert.equal(Math.min(...found), Math.min(...allowed), `${where} : prix de départ`)
    for (const p of found) assert.ok(allowed.includes(p), `${where} : ${p} €`)
    // Durées : chaque borne citée figure dans les tableaux de temps de la page
    const times = sections.flatMap(s => s.times ?? []).map(t => t.at(-1)).join(' | ')
    for (const [d] of brief.matchAll(/\d+ (?:h|ч)(?: \d+)?(?= |$)(?! (?:après|în|de))/g)) if (!/^1 h$/.test(d)) assert.ok(times.includes(d), `${where} : durée ${d}`)
  }
})

test('dateModified : date réelle du contenu, identique dans le JSON-LD et le sitemap', () => {
  const sitemap = sitemapXml()
  const today = new Date().toISOString().slice(0, 10)
  for (const { lang, page } of ROUTES) {
    const date = pageUpdated(page)
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(date <= today, `${page} : date future`)
    assert.ok(node({ lang, page }, 'WebPage').dateModified.startsWith(`${date}T09:00:00+0`))
    assert.ok(sitemap.includes(`<loc>${pageUrl(lang, page)}</loc>\n    <lastmod>${date}</lastmod>`), `${lang} ${page}`)
  }
})

test('après un build : canonical, hreflang réciproques et liens visibles entre les 4 langues', { skip: noDist }, () => {
  const alternates = (html) => Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(m => [m[1], m[2]]))
  for (const { lang, page } of ROUTES) {
    const where = `${lang} ${page}`
    const html = readFileSync(dist(pageFile(lang, page)), 'utf8')
    assert.ok(html.includes(`<html lang="${lang}">`), where)
    assert.ok(html.includes(`<link rel="canonical" href="${pageUrl(lang, page)}"`), where)
    // Même jeu de 5 liens sur les 4 versions = réciprocité + x-default
    assert.deepEqual(alternates(html), { ...Object.fromEntries(LANGS.map(l => [l, pageUrl(l, page)])), 'x-default': pageUrl('fr', page) }, where)
    // Liens visibles, avec le nom complet de la langue
    const body = html.slice(html.indexOf(UI[lang].alsoIn))
    for (const l of LANGS.filter(x => x !== lang)) assert.ok(body.includes(`<a href="${pagePath(l, page)}" hrefLang="${l}" lang="${l}"`), `${where} → ${l}`)
  }
  assert.equal(headFor({ lang: 'fr', page: RATES_SLUG }).includes('noindex'), false)
})

test('après un build : lien /tarifs (menu, pied de page, encadré), encadré et date affichés', { skip: noDist }, () => {
  for (const lang of LANGS) for (const slug of SERVICE_SLUGS) {
    const html = readFileSync(dist(pageFile(lang, slug)), 'utf8')
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'))
    const h1 = main.indexOf('</h1>')
    assert.ok(main.slice(h1, h1 + 400).includes(UI[lang].brief), `${slug} ${lang} : encadré sous le h1`)
    assert.ok(main.includes(`href="${pagePath(lang, RATES_SLUG)}"`), `${slug} ${lang} : lien dans le contenu`)
    assert.ok(html.split(`href="${pagePath(lang, RATES_SLUG)}"`).length - 1 >= 4, `${slug} ${lang} : menus + pied de page`)
    assert.ok(main.includes(`dateTime="${pageUpdated(slug)}"`), `${slug} ${lang} : date`)
  }
})
