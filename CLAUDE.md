# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**CDG TRANSFERT VTC** — production website of a real client: private VTC chauffeur in Paris, airport transfers (CDG, Orly, Beauvais). Live at **https://cdgtransfertvtc.fr**.

Pre-rendered multi-page React site (static), plus Vercel serverless functions for the private administration area (`/admin`, `/api` — see docs/admin.md): home + 7 service pages + the rates page (`/tarifs`) + 3 legal pages (`/mentions-legales`, `/confidentialite`, `/cgv`), each in 4 languages (48 URLs — French at the root, then `/en/…`, `/ru/…`, `/ro/…`), plus a blog (`/blog`, 10 categories, Markdown articles). Booking requests are sent by e-mail through EmailJS. Everything shown to visitors must be true: this is no longer a mockup.

## Deployment

- **Vercel deploys `main` automatically** on every push (production, usually live within a minute).
- Work on a branch. Merge / push to `main` only with the owner's explicit approval. No force-push.
- Before merging: `npm test` and `npm run build` must pass. After deploying, check the live site.

## Stack

- **React 18** + **Vite 5**
- **Tailwind CSS 3**
- **@emailjs/browser** — booking e-mails (loaded on submit only)
- **@fontsource-variable** — self-hosted Cormorant Garamond + Montserrat (variable woff2)
- **marked** + **yaml** (dev dependencies, build time only) — blog Markdown and frontmatter
- Tests: Node built-in test runner (`node --test`), no extra dependency

## Commands

```bash
npm install        # install dependencies
npm run dev        # dev server
npm test           # blog generation + unit tests (price estimate, SEO / structured data / content, blog, CSP hash)
npm run build      # production build: vite build + SSR build + scripts/prerender.mjs
npm run check:links  # after a build: every internal link / anchor / image of dist/ resolves
npm run blog       # regenerate src/content/blog/generated/ from content/blog/ (also done by dev / build / test)
npm run preview    # preview the production build (no vercel.json headers, no clean URLs)
python3 scripts/optimize-images.py        # regenerate AVIF/WebP after changing a fleet photo
python3 scripts/optimize-logo.py          # regenerate the cropped header logo (logo-mark-*)
python3 scripts/optimize-blog-images.py   # regenerate blog images after adding one to images-src/blog/
python3 scripts/optimize-chauffeur-images.py  # regenerate the chauffeur photos after changing one in images-src/chauffeur/
```

## Build Pipeline (performance)

`npm run build` = `vite build` → `vite build --ssr src/entry-server.jsx` → `node scripts/prerender.mjs`. The `blog-content` Vite plugin (`vite.config.js`) first turns `content/blog/**/*.md` into JS modules (`scripts/blog/generate.mjs`). `prerender.mjs` uses `dist/index.html` as a template and writes **one HTML file per route** (`index.html`, `en.html`, `vtc-aeroport-cdg.html`, `en/vtc-aeroport-cdg.html`…, served without extension by Vercel through `vercel.json`: `redirects` `*.html` → URL without extension (308), `rewrites` URL → `.html` file, `trailingSlash: false`; `cleanUrls` is not used because it would also redirect the Google verification file):
- `<html lang>` and the route's `<head>` (title, description, canonical, hreflang, Open Graph, Twitter, JSON-LD — `src/seo/head.js`) replace the `<!--app-head-->…<!--/app-head-->` placeholder of `index.html`;
- the page HTML is pre-rendered at build time (`renderToString`) with the route in `data-lang` / `data-page` on `#root`, and hydrated in the browser (`hydrateRoot` inside `startTransition`, `src/main.jsx`);
- code splitting: the page-type chunk (`HomePage`, `ServicePage`, `BlogList`, `BlogArticle`) and the page text (`src/content/services/pages/<slug>.js` or the generated article) are loaded before hydration — nothing from the other pages is downloaded; React is in its own `react` chunk (cached across deploys; keeps the « unused JavaScript » audit under its threshold on pages without a form);
- the CSS is inlined in a `<style>` (no render-blocking request; one global stylesheet, `cssCodeSplit: false`, so no lazy chunk tries to preload the deleted CSS file); only woff2 subsets used by FR/EN/RU/RO are kept. Its **sha256 hash is the only `style-src` of the CSP**: `prerender.mjs` rewrites it in `vercel.json` when the CSS changes (commit `vercel.json` after a build); on Vercel (`VERCEL=1`) a stale hash fails the build;
- `dist/404.html`: static not-found page (no JS, `noindex`), served by Vercel with a 404 status;
- the above-the-fold fonts are preloaded per language (latin, + latin-ext for RO, + cyrillic for RU) and page type (Cormorant italic on the home page only);
- the JS entry is loaded by the inline loader `scripts/app-loader.js` (low fetch priority), allowed by its **sha256 hash in the CSP** of `vercel.json`;
- `sitemap.xml` (48 URLs with hreflang alternates + blog; `lastmod` = real content date, `src/content/updated.js`), `robots.txt` (search engines and AI crawlers allowed), `llms.txt` and `blog/rss.xml` are generated from `src/seo/files.js`.

Rules:
- Render code must not touch `window` / `document`; values that differ between build time and visit (today's date, current year) are set in `useEffect`.
- Changing `scripts/app-loader.js` changes its hash: update `script-src` in `vercel.json` (`npm test` fails until they match).
- No `style` attribute in rendered HTML (blocked by the CSP): use CSS classes (`src/index.css`, e.g. `bg-hero-base`, `bg-dots-gold`); runtime styles set by React after hydration are fine.
- No opacity-0 entrance animation in the hero, no SVG filters in backgrounds (use pre-rendered tiles), no base64-inlined assets (`assetsInlineLimit: 0`).
- Below-the-fold sections use `content-visibility: auto` (`src/index.css`).
- Non-critical JS is lazy-loaded (EmailJS on submit, gallery on first open).

## Images

- Originals (not deployed): `images-src/vehicles/*.jpg`, `images-src/logo.png`.
- `scripts/optimize-images.py` writes AVIF + WebP variants to `src/assets/` (hashed by Vite, cached 1 year), `sizes.json`, the logo variants, the favicon and the background grain tile.
- Fleet covers are cropped per card layout (`COVERS` in the script, `COVER_LARGE` / `COVER_SMALL` in `Fleet`), reproducing the `object-fit: cover` framing: update both if a cover photo or the card size changes.
- Chauffeur photos (client's own photos, approved by the owner in Dec. 2026): originals `images-src/chauffeur/<name>.jpg` → `scripts/optimize-chauffeur-images.py` (deterministic) writes `public/img/chauffeur/<name>-<width>-<hash>.avif|webp` (2 sizes: 800 px and full width ≤ 1600 px, original framing; `AVIF_Q_PHOTO` = stronger compression for very detailed photos, to stay under the Lighthouse « image delivery » threshold), a 1200×630 share JPG `<name>-og-<hash>.jpg` for the photos in `OG_FOCUS`, and the manifest `src/constants/chauffeur-photos.json`. Alt texts (4 languages, descriptive, never presenting the people next to the chauffeur as clients, airport not named when it cannot be verified) and placements: `src/content/chauffeurPhotos.js` (`PAGE_PHOTO`, `PORTRAIT`, `WATER`, `HERO_SIZES`); component `<ChauffeurPhoto>`. Commit `public/img/chauffeur/` and the manifest; `tests/photos.test.js` checks files, alts, og:image and loading.
- Every `<img>` has `width` / `height`, `srcset` / `sizes`, `loading="lazy"` and `decoding="async"` — **except the home hero photo** (`chauffeur-accueil-aeroport-pancarte`): the only image above the fold, `loading="eager"` + `fetchpriority="high"`, preloaded in the `<head>` of the home page only (`<link rel="preload" as="image" type="image/avif" imagesrcset imagesizes>`, same `HERO_SIZES` as the `<picture>`: 800 px on mobile, 1600 px from 768 px). No other image above the fold (service pages: the photo comes after the first content section). Target: Lighthouse mobile performance ≥ 95 on the home page (minimum 90; measured 95–99 in Dec. 2026, LCP = the hero photo), 100 on the other pages.

## Google Search Console verification

- `public/google9b82adfd484120a1.html` (served at `https://cdgtransfertvtc.fr/google9b82adfd484120a1.html`) verifies the site in Google Search Console. **Never delete, rename or modify it**, even if it looks unused: deleting it would remove the property's verification.
- Its exact content is a single line: `google-site-verification: google9b82adfd484120a1.html`. Vite copies it from `public/` without changes.
- It must be served with a 200 and no redirect: the `*.html` → clean URL redirect in `vercel.json` excludes it. Keep that exception (and do not switch back to `cleanUrls`). `npm test` checks the file and the exception.

## Security Headers (`vercel.json`)

Strict CSP without `'unsafe-inline'` / `'unsafe-eval'` (`script-src` loader hash + `'strict-dynamic'` (+ `'self'` fallback for old browsers), `style-src` = hash of the inlined CSS only, Trusted Types with the single `loader` policy, `connect-src` limited to `api.emailjs.com` and `api-adresse.data.gouv.fr`, `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`; the JSON-LD `<script type="application/ld+json">` is data, not executed, so it needs no hash), HSTS `includeSubDomains; preload`, COOP `same-origin`, CORP `same-origin`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, minimal `Permissions-Policy`, `X-Permitted-Cross-Domain-Policies: none`, 1-year immutable cache on `/assets/`. A new third-party service (script, API, font, image host) must be added to the CSP, then checked in a browser (no CSP violation in the console). No third-party script: if one is ever added, it needs Subresource Integrity.

- `public/.well-known/security.txt`: contact, `Expires` (renew every year — `npm test` fails once expired), languages.
- Secrets: none in the repository or in `dist/` (checked with gitleaks). Only the public EmailJS identifiers are allowed client-side (`src/config/emailjs.js`). `.env*` is git-ignored (`.env.example` documents that no variable is needed).
- Dependencies: exact versions in `package.json` (`.npmrc` `save-exact=true`), `package-lock.json` committed, Dependabot weekly (`.github/dependabot.yml`, npm + GitHub Actions). Remaining `npm audit` findings concern only the Vite dev server (fix = Vite major upgrade): never expose `npm run dev` outside localhost.
- External links with `target="_blank"` always have `rel="noopener noreferrer"` (checked by `npm test`).

## Design System (enforce strictly)

| Token | Value |
|---|---|
| Canvas / Background | `#0A0A0C` (Onyx Deep) |
| Accent / CTA | `#C5A059` (Bronze Champagne) |
| Accent hover | `#D6B471` |
| Primary text | `#F4F4F6` (Off-White) |
| Secondary text | `#8E8E93` (Matte Silver) |
| Title font | **Cormorant Garamond** (serif) |
| Body / UI font | **Montserrat** (sans-serif) |

Generous spacing between sections. Buttons transition to `#D6B471` on hover, `0.3s ease-in-out`. Fleet cards: `hover:scale-105` + inner gold glow.

## Page Architecture (DOM order)

Every page: Header (cropped transparent logo `logo-mark-*` from `scripts/optimize-logo.py`, 36 px high on mobile; menu with « Tarifs » and « Blog »; full menu from 1280 px, burger below; language links → same page in the other language) → `<main>` → Footer (Navigation incl. « Tarifs » and « Blog », « Cette page existe aussi en : English · Русский · Română » on every non-blog page — `LangVersions`, « Nos services » links, NAP block), plus, below 768 px, a fixed bottom bar « Réserver / Appeler / WhatsApp » (hidden with a transform while `#booking` is on screen; the root has matching bottom padding) and, from 768 px, the floating WhatsApp button (never both). Booking links point to `#booking` when the page has the form, otherwise to the home page form (`hasBooking` in `src/routes.js`).

- Home (`/`, `/en`, `/ru`, `/ro`): Hero (chauffeur photo: 16:9 band under the header on mobile, right part of the hero from 768 px with a dark gradient under the text; single h1 = `hero_h1` « Votre chauffeur privé VTC pour CDG et Orly », subtitle `hero_sub` with official information only, button « Réserver mon trajet ») → Booking → Fleet → Services (8 cards: 7 service pages + « Autre trajet » on quote) → WhyUs (chauffeur portrait left of the 4 arguments, above them on mobile) → Reviews (« Votre avis compte ») → Rates → FAQ → Contact.
- Service pages (`/vtc-aeroport-cdg`, `/vtc-aeroport-orly`, `/vtc-aeroport-beauvais`, `/vtc-gares-paris`, `/vtc-disneyland-paris`, `/mise-a-disposition-chauffeur`, `/van-6-places-paris` — the old `/van-7-places-paris` (and `/en|ru|ro/…`) is redirected 308 in `vercel.json`, same slugs under `/en`, `/ru`, `/ro`): breadcrumb → H1 → « En bref » box (`brief`, 2–3 sentences: starting price, travel time, included waiting — figures already published on the page only, checked by `npm test`; link to `/tarifs`) → intro + « Réserver » button (top), update date, links to the other languages → sections (rates from `rateTable`, travel times, meeting point, what is included…; chauffeur photo of the page under the first section: CDG, Orly, mise à disposition, gares — `PAGE_PHOTO`) → official conditions (with the water-bottle photo, every service page) → vehicles → related services → FAQ → « Réserver » (bottom) → Booking form.

- Rates page (`/tarifs`, `RATES_SLUG`, text `src/content/tarifs.js`, component `RatesPage`): breadcrumb → H1 → direct answer of 40–60 words to « Combien coûte un VTC Paris-CDG ? » → table by trip and vehicle (`TRIPS`: every row points to a `rateTable` row, or `null` = « Sur devis », e.g. Disneyland) → hourly hire → what is included (`CONDITIONS`) → trips on quote → links to the services → FAQ → booking form. No amount written by hand: sentences and FAQ read `rateTable`. JSON-LD: Service + one Offer per trip and vehicle, FAQPage (opening question + FAQ), BreadcrumbList.

- Legal pages (`LEGAL_SLUGS`, `src/content/legal/`, component `LegalPage`): breadcrumb → H1 → last update → « Projet à valider par le client » banner while `[À COMPLÉTER : …]` / `[À VÉRIFIER : …]` markers remain (highlighted) → note « the French version prevails » on EN / RU / RO → sections. No booking form (booking links go to the home form). Footer links « Mentions légales · Confidentialité · CGV » on every page and language. Texts support `[label](url)` links.

- Blog: `/blog` (list, 12 per page, `/blog/page/2`…, filter = links to non-empty categories) → `/blog/<category>` (unique 150–250-word intro, own title / description, paginated) → `/blog/<category>/<article>` (breadcrumb, single h1, published / updated dates, reading time, lead = direct answer, automatic table of contents, cover image, text with a « Réservez votre chauffeur » box in the middle and at the end, FAQ, 3 related articles of the same category, related service pages, booking form).

Fleet order (strict): **BUSINESS** — Mercedes Classe E (featured, gold border, « Recommandé », default category of the booking form; the owner drives it himself) → **Luxe** — Classe S → **Van** — Classe V → **Éco / Électrique** — Tesla (never « Model Y »).

Official capacities (`src/constants/vehicles.js`, label `luggageLabel()`): Classe E and Classe S 3 passengers, 2 large + 2 small suitcases max; Classe V 6 passengers, 6 suitcases max (confirmed by the client; 7 or 8 passengers → « sur demande, nous organisons plusieurs véhicules »); Tesla 4 passengers, 4 suitcases. Beyond: several vehicles, thanks to the network of vetted partner chauffeurs (`PARTNER_FLEET`: 4 Classe S, 4 Classe V, 3 Classe E, 7 Tesla).

## Code Map

```
src/
  routes.js            languages, page slugs, URL ↔ route, output file per route
  entry-server.jsx     build-time render + head / sitemap helpers (used by scripts/prerender.mjs)
  components/          Header, Hero, BookingModule (+ AddressAutocomplete), Fleet,
                       Gallery/Lightbox, WhyUs, Reviews, Rates, Contact, Footer,
                       ServicesSection, ServiceRates, Faq, Picture (+ CoverPicture), ChauffeurPhoto, Logo
    Pages/             HomePage, ServicePage, RatesPage, LegalPage (one chunk each), parts.jsx (shared blocks)
    LangVersions.jsx   visible links to the same page in the other languages
  content/
    chauffeurPhotos.js chauffeur photos: alt texts (4 languages), page placements, hero sizes
    conditions.js      official client conditions (waiting, cancellation, included,
                       child seats, partner fleet, hourly hire) — 4 languages
    legal/             meta.js (labels, title, description), pages/<slug>.js (mentions légales,
                       confidentialité, CGV — 4 languages, French prevails), index.js
    tarifs.js          /tarifs page: trips, texts, FAQ (4 languages)
    updated.js         real content date of each page → dateModified, sitemap lastmod, displayed date
    ui.js              shared labels of the new pages (4 languages)
    home.js            home title / description / FAQ (4 languages)
    services/meta.js   per service: rates rows, vehicle columns, related pages, JSON-LD
                       areas + nav / title / description / card / serviceType (4 languages)
    services/pages/    full text of each service page (4 languages)
    services/index.js  meta + text merged (build, JSON-LD, tests)
  seo/
    head.js            <head> of a route (title, meta, canonical, hreflang, OG, Twitter, JSON-LD)
    schema.js          JSON-LD @graph: TaxiService+LocalBusiness, WebSite, WebPage,
                       Service + Offers (from rateTable), FAQPage, BreadcrumbList
    files.js           sitemap.xml, robots.txt, llms.txt
  constants/
    business.js        NAP single source: name, phone, e-mail, Google profile, hours, area
    translations.js    FR / EN / RU / RO texts (original sections)
    vehicles.js        real fleet + client photos
    rates.js           price table = single source of truth (+ derived priceEstimates,
                       hourly row « Mise à disposition » + HOURLY conditions)
    contact.js         phone / WhatsApp helpers (re-exported from business.js)
    vehiclePhotos.js   AVIF / WebP srcsets of the fleet photos
  content/blog/
    categories.js      the 10 categories (slug, name, lang, title, description, intro, services)
    blog.js            /blog title / intro, blog labels (FR / EN), date format
    link.js            « Blog » menu / footer link (4 languages)
    generated/         (git-ignored) generated by scripts/blog/generate.mjs
  blog/routes.js       blog routes (pagination), related posts, sitemap selection
  components/Blog/     BlogList, BlogArticle, parts (breadcrumb, card, CTA box, pagination)
  config/emailjs.js    EmailJS service, templates, public key
  hooks/               useTranslation, usePriceEstimate
  utils/               priceZone.js (trip → price zone), estimatePrice.js, bookingGuard.js (form validation / anti-spam)
content/blog/          <category>/<slug>.md articles + images.json (blog image manifest)
scripts/               prerender.mjs, app-loader.js, optimize-images.py, optimize-blog-images.py,
                       check-links.mjs, blog/generate.mjs
images-src/            original photos and logo (not deployed); blog/ = blog image originals; chauffeur/ = chauffeur photo originals
tests/                 priceZone.test.js, seo.test.js, blog.test.js, security.test.js, routing.test.js, bookingGuard.test.js, legal.test.js, photos.test.js, tarifs.test.js,
                       conversion.test.js, rules.js (forbidden claims shared by the tests)
public/                og-image.jpg (1200×630), logo.png (512×512, JSON-LD logo), img/blog/ and img/chauffeur/ (hashed AVIF / WebP / JPEG, cached 1 year),
                       google9b82adfd484120a1.html (Search Console verification — never delete)
index.html             template: charset, viewport, favicon, robots + <!--app-head--> placeholder
```

## Booking Flow

- Above the form: reassurance block (`Reassurance` in `BookingModule`) with official information only (fleet — Classe E driven by the owner, S, V, Tesla —, flight tracking, « 1 h d’attente incluse à l’aéroport, 20 min ailleurs », tolls, free cancellation 24 h before, invoice) and « Lire les avis Google » (`BUSINESS.googleProfile`).
- Form fields: name, e-mail (optional: only for the summary e-mail), phone (required: the client is called back by phone / WhatsApp), date (not in the past), time, pickup, drop-off, « Numéro de vol ou de train » (optional, shown only when pickup or drop-off is an airport or a station — `isTravelHub` in `priceZone.js`), « Nombre de passagers » (1–8), « Nombre de bagages » (0–10), « Siège enfant / rehausseur (nombre) » (0–4), vehicle (default: BUSINESS / Classe E), and the « Besoins particuliers » block (all optional, « Non » by default, validated client- and server-side in `bookingGuard.js`): « Voyagez-vous avec un animal ? » (if Oui: « Chien guide ou chien d’assistance ? », else « Quel animal ? » 2–40 chars + « Sera-t-il dans une cage ou un panier de transport ? »), « Fauteuil roulant pliant à transporter ? » (it fills the boot: `capacityAdvice(…, wheelchair)` leaves no room for suitcases in Classe E / S / Tesla and takes the space of 1 suitcase in the Classe V — confirmed by the client), « Un mineur voyage-t-il sans ses parents ? » (if Oui: age 12–17, or « Moins de 12 ans » → error `errMinorYoung` with the explanation). If the chosen category is too small (`capacityAdvice` in `vehicles.js`), a message proposes the Classe V (button) or, beyond 6 / 6, several vehicles on request.
- EmailJS template params (both templates): `client_name`, `client_email`, `client_phone`, `booking_date`, `booking_time`, `pickup`, `dropoff`, `vehicle`, `child_seats`, `passengers`, `luggage`, `flight_number`, `price`, `animal` (« Non » / « Oui – chat, en cage ou panier : oui » / « Oui – chien guide ou d’assistance »), `wheelchair` (« Non » / « Oui »), `unaccompanied_minor` (« Non » / « Oui – 15 ans, autorisation parentale à fournir ») — French summaries from `animalSummary` / `wheelchairSummary` / `minorSummary`, also added to the WhatsApp fallback message. No recipient is sent by the code: the « To Email » of each template is set in the EmailJS dashboard (admin template = the business address; client template = `{{client_email}}`).
- Anti-spam / injection (`src/utils/bookingGuard.js`, tested in `tests/bookingGuard.test.js`): strict validation of every field (name letters only 2–80, e-mail ≤ 254, phone 9–15 digits ≤ 20 chars, date + time in the future and ≤ 18 months, addresses 3–200, seats 0–4, known vehicle), `maxLength` on inputs, hidden honeypot field `website` (filled → fake success, nothing sent), minimum 3 s between display and submit, max 3 requests per browser in 10 min (localStorage; beyond → call / WhatsApp), every EmailJS parameter cleaned to plain text (no control chars, `< > { }`, length-limited), EmailJS SDK `blockHeadless: true`. In the EmailJS templates use `{{var}}` (escaped), never `{{{var}}}`. Playwright tests must set `navigator.webdriver` to false (otherwise the SDK refuses to send).
- On submit, EmailJS sends 1) the notification to the business (`ADMIN_TEMPLATE_ID`, mandatory) and 2) a summary to the client (`CLIENT_TEMPLATE_ID`, best effort: its failure must not show an error).
- If the notification fails: fallback message with a `tel:` link and a WhatsApp link pre-filled with the request.
- Note under the estimate (`booking_note`): « Votre réservation est confirmée après le paiement d’un acompte de 30 % (lien de paiement envoyé après validation). Solde à bord en espèces ou par carte. » (no « aucun paiement en ligne »).
- After sending, the confirmation or the send-failure message is brought under the fixed header and focused (`revealMessage`, `scroll-mt-32`).
- Success message: « Demande envoyée ! » + « Nous vous envoyons la confirmation et le lien d’acompte rapidement par téléphone ou WhatsApp. » — it is a request, not a confirmed booking — and a WhatsApp button « Accélérer la confirmation sur WhatsApp » pre-filled with the request.
- **EmailJS account = the client's own account** (since Dec. 2026): `src/config/emailjs.js` → `SERVICE_ID` `service_cdgvtc`, `ADMIN_TEMPLATE_ID` `template_admin` (notification to the business), `CLIENT_TEMPLATE_ID` `template_client` (summary to the client, sent without `client_phone`), `PUBLIC_KEY` `PHe3snTsNP8heLIKJ` (public by design; no private key in the code). Allowed origins set in the EmailJS account (Account → Security → domains): `cdgtransfertvtc.fr` and `www.cdgtransfertvtc.fr` — requests from other origins (localhost, previews) are refused by EmailJS, which is expected. The previous account is no longer used.
- Recipient addresses and template contents live in the EmailJS dashboard, not in the code.
- **Never send real booking e-mails while testing** without the owner's approval: intercept `api.emailjs.com` in the browser (e.g. Playwright `page.route`).

## Administration area (/admin) and API (/api) — see docs/admin.md

- Vercel serverless functions in `api/` (Web `Request`/`Response` handlers, 11 functions — Hobby limit 12), shared code in `api/_lib/` (underscore = not a route): `store.js` (Neon Postgres via `DATABASE_URL`, functions in `fra1` next to it; `pg-store.js` replays `SCHEMA` only when its hash, kept as the comment of the `bookings` table, differs or a table is missing; or the in-memory store of the tests), `auth.js`, `booking-rules.js` (statuses, prices, amounts, mails, purge — pure, tested), `stripe.js`, `mail.js` (Resend), `actions.js`, `features.js`.
- **Every feature whose key is missing is disabled cleanly** (503 + « non configuré » badge in the admin); the public site never depends on the API: the form posts to `/api/bookings` without waiting, EmailJS stays the reference. Every route is wrapped in `guard()` (database down → clean 503).
- Env vars (Vercel only, never in the code): `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_MAIL_FROM` (sender of the admin link / alert e-mails, separate from `MAIL_FROM`), `CRON_SECRET`, `VERCEL_DEPLOY_HOOK_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `MAIL_FROM`, optional `PUBLIC_SITE_URL`.
- `/admin`: separate React app (`admin/`, `vite.admin.config.js`, built after the prerender into `dist/admin`), own CSP (`script-src 'self'; style-src 'self'`), `noindex` + `X-Robots-Tag`, `no-store`, `Disallow: /admin` and `/api/` in robots.txt, never in the sitemap. The public CSP header block is `/((?!admin|api/|paiement-recu).*)` and must stay the first `headers` entry (prerender rewrites its `style-src`).
- Auth: one account (`ADMIN_EMAIL`), no sign-up; password chosen through a link e-mailed only to `ADMIN_EMAIL` (`account.js`, `/api/admin/password`: 256-bit token after `#`, SHA-256 in DB, 30 min, single use, one row = a new link cancels the old one, 3 / IP and 5 in total per hour with the same answer), « Première connexion » while no password exists, then « Mot de passe oublié »; atomic `useAdminLink`, any change closes all sessions (`version`) and sends an alert; `ADMIN_PASSWORD_HASH` is no longer read. scrypt hash in DB, session cookie `__Host-cdgtv_admin` (HttpOnly, Secure, SameSite=Strict, 8 h, only the SHA-256 of the token in DB), CSRF = site origin + `X-CSRF-Token`, 5 failures / IP / 15 min.
- Statuses: new → confirmed (deposit requested) → deposit_paid → completed, or cancelled. Mails (FR if the request was in French, EN otherwise): payment link; completed → thanks + Google review link (once); cancelled → confirmation without review request, deposit refund mentioned if > 24 h before and a deposit was paid.
- Stripe Checkout with `price_data`, amount computed server-side from the price of the record = the price announced to the client when booking (`announcedPriceCents`: price seen on the site, accepted only if it is a real current or past rate), never recomputed when the rates change; the admin can edit it by hand in the record (any trip, before the end of the ride), which closes the previous payment link; webhook (`checkout.session.completed`, `checkout.session.async_payment_succeeded`) verified by signature, counted once (`recordPayment`: session marked paid + ride credited in one SQL statement). One payable link at a time (`closeOpenLinks` expires the previous session). Only Stripe calls: create / expire a Checkout Session, so a restricted key with « Checkout Sessions: write » is enough. Test key → « MODE TEST » banner. No Stripe keys → no online payment button; deposits received otherwise are entered by hand (`manual_cents`, added to Stripe payments, never overwriting them; status « Acompte payé » requires an amount). Return page `public/paiement-recu.html` (static, noindex, own CSP with the hash of its inline style — `npm test` checks it).
- Rates: `src/constants/rates-data.json` = versioned defaults; the admin « Tarifs » page saves to DB (+ history) and calls the Deploy Hook; `scripts/sync-rates.mjs` (first step of `npm run build`) applies the DB rates to the build **only if every price cited in the texts still exists and the deposit / waiting values still match the texts** (`CONTENT_POLICY`), otherwise the build fails and Vercel keeps the previous deployment.
- GDPR: daily Vercel Cron `/api/cron/purge` (new or unpaid cancelled requests > 1 year and never before the ride date, rides > 3 years), JSON export / deletion from the record, privacy policy lists Neon, Stripe, Resend and the admin session cookie.
- Special requirements: `/api/bookings` validates the same fields as the form and stores the EmailJS summaries in the columns `animal`, `wheelchair`, `unaccompanied_minor` (« Non » by default; added to existing Neon tables by `ALTER TABLE … ADD COLUMN IF NOT EXISTS`); shown in the record, the list and the calendar (short badges).
- Tests: `tests/admin.test.js` (no network: fake fetch, memory store). Never send real e-mails or payments while testing.

## Payment (deposit)

- Booking confirmed after a deposit of at least 30 % (bank transfer, or Stripe payment link sent from the admin area — card details only on Stripe's page, never on the site); balance on board (cash or card) or full amount in advance. The CGV « 7. Paiement et facture » describe it in the 4 languages.

## Audience measurement (Vercel Web Analytics, no cookie)

- `src/config/analytics.js` → `WEB_ANALYTICS` (currently `false`: Web Analytics is not enabled in the Vercel project, `/_vercel/insights/script.js` answers 404). To switch on: enable Web Analytics in Vercel (Project → Analytics), check that the script answers 200, set `WEB_ANALYTICS = true`, build, Lighthouse.
- `src/utils/analytics.js`: loads the same-origin script after hydration through the Trusted Types policy `analytics` (CSP `trusted-types loader analytics`), no cookie / storage; events « Réserver » (`#booking` links), « Appeler » (`tel:`), « WhatsApp » (`wa.me`), « Formulaire envoyé ». No form data is sent. Custom events need the Vercel Pro plan to be visible.
- The flag also switches the privacy-policy section « Mesure d'audience » and the « no audience measurement » sentences (`confidentialite.js`): the policy always matches what the site does.

## Legal / GDPR (RGPD, LCEN, CNIL)

- Publisher identity: `LEGAL_ENTITY` in `src/constants/business.js` (client data: CDG TRANSFERT VTC, SASU, capital 1 000 €, RCS Paris 945 208 445, SIRET 945 208 445 00011, VAT FR00945208445, registered office 58 rue de Monceau 75008 Paris, president and publication director Eduard CASIANOV, REVTC EVTC075250798 valid until 4 August 2030, RC Pro + legal protection insurance without insurer / contract number, no VTC professional card line; host Vercel Inc. with its postal address and the official contact form https://vercel.com/contact, no phone). JSON-LD `legalName`, `vatID`, `taxID` (SIREN) come from it. The street address appears only on the legal pages, never in JSON-LD or the NAP.
- Missing information is written `[À COMPLÉTER : …]` (to ask the client) and facts not verifiable here `[À VÉRIFIER : …]`: never invent them. Remove the markers once the client answers (the draft banner then disappears). Since Nov. 2026 no marker remains: the banner is gone (checked by `npm test`). Points still awaiting the client are written in neutral wording without a visible marker (list below).
- **TODO légal : ajouter le médiateur de la consommation dès adhésion (obligatoire, art. L612-1 Code de la consommation).** Until then the CGV contain no mediator clause or name (checked by `npm test`); on adhesion, add the clause (name, website, address) to the CGV in the 4 languages and update the test.
- Confirmed by the client in Nov. 2026 (no longer « à confirmer »): prices TTC with 10 % VAT, waiting at an address / hotel / station (20 min), no-show rule, deposit and payment means — see « Prices » and « Official client information ».
- Third-party providers (EmailJS, Vercel, transfers outside the EU) are described with prudent wording and a link to their own privacy policy: never assert an unverified detail (location, DPF certification, retention period).
- Privacy policy = what the site really does (no payment data collected on the site: the deposit is paid by bank transfer or a payment link sent by the chauffeur, outside the site): form fields (e-mail, passengers, bags, flight / train number optional), EmailJS, Gmail, Vercel, API Adresse, the anti-spam localStorage key (`RATE.key`, timestamps only, strictly necessary → exempt from consent). **No cookie for visitors (only the administrator's strictly necessary session cookie on /admin), no analytics, no third-party script, no embedded map or video, self-hosted fonts → no consent banner.** Adding any tracker or third-party embed requires updating the policy and, if not exempt, a CNIL-compliant consent banner (refuse as easy as accept, nothing loaded before consent).
- Booking form: privacy notice + link under the submit button; only necessary fields are required; no pre-checked box; client summary e-mail sent only if an e-mail is given, without the phone number.
- `npm test` (`tests/legal.test.js`) checks the 3 pages × 4 languages, mandatory content, sitemap, footer links, no tracker in `dist/`.

## Prices

- `src/constants/rates.js` → `rateTable` is the only place where prices are written; the booking estimate is derived from it. `WAITING` (1 h airport, 20 min elsewhere, no-show 20 min) and `PAYMENT` (`vatRate` 10, `depositRate` 30) hold the other official figures used by `conditions.js`, the CGV and the tests.
- **All prices are TTC, VAT 10 % included**: « Prix TTC, TVA 10 % incluse » under the rate table (home `Rates` and `ServiceRates`), in the CGV, in llms.txt; JSON-LD offers carry a `priceSpecification` with `valueAddedTaxIncluded: true`, the business node `paymentAccepted` / `currenciesAccepted`.
- Hourly hire (« Mise à disposition, à l'heure », row `unit: 'hour'`, shown « 70 €/h »): Classe E 70 €, Classe V 80 €, Classe S 100 €, Tesla 55 € per hour; minimum 3 h; 20 km included per hour booked (5 h → 100 km), any category; beyond: on quote (`HOURLY`). It is also the rate of waiting beyond 1 h. Not computed by the trip form (no duration field).
- Zones (`src/utils/priceZone.js`): Paris ↔ Paris → Paris Centre-ville; Paris ↔ CDG / Orly → airport flat rate; Paris ↔ Beauvais → Beauvais / Paris; anything else → « Sur devis ». Never show a price for a trip that is not in the displayed table.
- Addresses are classified by postal code first (75001–75020, 75116 = Paris), then airport keywords. Add a test in `tests/priceZone.test.js` for every new case.

## Content & SEO Rules (production)

- Only true, verifiable content: no fake reviews, ratings, statistics or invented claims; no « démo / simulé / maquette » wording.
- Structured data is generated from the displayed sources (`src/seo/schema.js`) and must match them: `priceRange` = min – max of `rateTable`, offers = rows of the displayed rate table (hourly hire: `UnitPriceSpecification`, `unitCode` `HUR`, `eligibleQuantity` min 3), FAQPage = displayed FAQ text, `logo` = `public/logo.png`, `primaryImageOfPage` = the page's share image, article dates in full ISO 8601 with the Paris offset (`parisDateTime`, e.g. `2026-11-23T09:00:00+01:00`); no street address; never add `aggregateRating` / `review` markup (all checked by `npm test`).
- NAP (name « CDG TRANSFERT VTC », phone +33 6 65 69 96 78, area) comes only from `src/constants/business.js` and must stay identical to the Google Business Profile.
- Google review button: `https://g.page/r/CfqSDSmBkk6BEBM/review` (direct link, no third-party shortener).
- `hreflang`: `fr`, `en`, `ru`, `ro` + `x-default` (= French), reciprocal on every page; canonical = the page's own URL.
- Share image (`og:image` / `twitter:image`, `src/seo/head.js`): the chauffeur photo of the page (`PAGE_PHOTO`: home, CDG, Orly, mise à disposition, gares — 1200×630 JPG, alt translated), the article image on the blog, otherwise `public/og-image.jpg`.
- `dateModified` (JSON-LD WebPage), the sitemap `lastmod` and the date shown on service pages and `/tarifs` all come from `src/content/updated.js`: change the date there when the content or a price changes, never use the build date.
- Every page: unique `<title>` ≤ 60 characters and meta description ≤ 155 (checked by `npm test`); service pages ≥ 600 words per language.
- Service pages: prices only from `rateTable`, always with « tarif indicatif, confirmé avant la course »; trips outside the table (Disneyland, other towns, CDG ↔ Orly, extra mileage of hourly hire) are « sur devis ». Each service page shows the official conditions block (`src/content/conditions.js`).
- **Official client information (allowed, use these exact terms, 4 languages):**
  - Real-time tracking of arrivals (airports and stations): a flight or train delay is never charged, even 4 or 5 hours.
  - Waiting included: **1 h after landing at an airport**; **20 min after the scheduled time for a pick-up at a hotel, a home or a station** (train delays are tracked and never charged). Beyond: charged at the hourly rate of the vehicle category (hourly hire rates). Always write « 1 h » or « 20 min » with « attente incluse »; where the mention is general (hero, highlights bar, reassurance, FAQ, rates note) write « 1 h d’attente incluse à l’aéroport, 20 min ailleurs ». The old « 1 h après l’arrivée du train » is forbidden (`tests/rules.js`).
  - Client absent (no-show): no news from the client 20 min after the scheduled time → the ride is charged 100 %. If the client answers and asks to wait, the waiting is charged as hourly hire (hourly rate of the category).
  - Cancellation free up to 24 h before pick-up: **the amounts paid (deposit or full payment) are refunded 100 %**; less than 24 h before, no refund, the ride is due 100 % (even if paid in full in advance). Always write « 24 h » with « annulation gratuite ».
  - Animals: accepted on request, to be stated when booking (species, cage or carrier); the chauffeur may require a cage or carrier. Guide dogs and assistance dogs: always accepted (legal obligation), also to be stated when booking.
  - Folding wheelchair: accepted in the boot, must be stated when booking (less room for luggage). Never write that a person can travel seated in their wheelchair: forbidden (vehicles not adapted).
  - Unaccompanied minors: **from 12 years old only**, with written parental permission shown at pick-up and the chauffeur's prior agreement at confirmation; **under 12**, the child must travel with an adult (the form refuses « mineur seul » under 12 and explains why; the server refuses it too).
  - Payment and confirmation: a booking is confirmed only after a **deposit of at least 30 %** of the price (bank transfer or payment link sent by the chauffeur); balance on board in cash or by card, or everything paid in advance. No booking without a deposit. Never write « aucun paiement n’est demandé » / « no payment is taken » (forbidden in `tests/rules.js`); « aucun paiement sur le site » (no payment data on the website) stays true.
  - Tolls always included; water on board (« eau offerte » allowed); an invoice for every ride.
  - Child seats and boosters on request, for every vehicle (requested in the booking form).
  - Fleet: the owner drives a Mercedes Classe E; « réseau de chauffeurs partenaires vérifiés » with 4 Classe S, 4 Classe V, 3 Classe E and 7 Tesla → several vehicles possible for groups.
- **Still forbidden (not confirmed — checked by `npm test`, list in `tests/rules.js`):** « 30 minutes d'avance » (systematic early arrival), « véhicule(s) banalisé(s) », « Model Y » (write « Tesla »), unlimited or free waiting beyond 1 h, any other cancellation rule, any review / rating / invented statistic.
- The booking form has an optional « Numéro de vol ou de train » field (shown for airports and stations); articles may tell readers to give it in the form or when the ride is confirmed.
- New service page: add the slug to `SERVICE_SLUGS` (`src/routes.js`), its metadata to `src/content/services/meta.js`, its text to `src/content/services/pages/<slug>.js` and `src/content/services/index.js`; sitemap, footer, home cards and JSON-LD follow automatically.
- The « Pourquoi nous choisir » arguments (`WhyUs`) and the highlights bar under the hero (`STATS` in `Hero`) contain only official client information (list above): change them only with the owner's approval.
- Every visible text exists in the 4 languages (FR / EN / RU / RO); `<html lang>` follows the displayed language.
- Accessibility: text contrast ≥ 4.5:1 (`silver-dim` = `#808086` is the darkest allowed grey on the dark backgrounds), single `<main>`, labelled `<nav>`s, native buttons/links (no clickable divs), valid ARIA (address fields use the combobox pattern).
- Target: Lighthouse 100 / 100 / 100 / 100 on mobile and desktop and Agentic Browsing 3/3 (with `llms.txt`), with no failing audit — including `/blog`, categories and articles.
- Vehicle photos are the client's own photos (`public/vehicles/`). Do not copy text or images from other VTC sites.

## Blog

- New article: `content/blog/<category>/<slug>.md` (slug = file name: lowercase, digits, hyphens). Frontmatter: `title` (≤ 60 characters), `description` (≤ 155), `date` / `updated` (`"AAAA-MM-JJ"`), `category` (= folder), `tags`, `image` (name in `content/blog/images.json`), `imageAlt`, `faq` (list of `question` / `answer`), `lang` (fr; en for `english-guides`). `readingTime` and the table of contents are computed.
- Text: 900–1,400 words, 3–5 FAQ questions, at least 2 links to service pages and 2 to other articles (all checked by `npm test`). Start with a lead paragraph (direct answer in the first 2 sentences, shown under the h1), then at least two `##` sections; no `#` (the h1 is the title). Quote frontmatter values that contain « : ». The « Réservez » box goes before the `##` closest to the middle. Internal links as `/vtc-aeroport-cdg`, `/#rates`…; prices only from the rate table with « tarif indicatif, confirmé avant la course ».
- New image: only the client's own photos (no stock images), alt text describing the photo honestly. Put the original in `images-src/blog/<name>.jpg` (framing point in `FOCUS` of the script if needed), run `python3 scripts/optimize-blog-images.py` (deterministic: existing images keep their URLs), commit `public/img/blog/` and `content/blog/images.json`. Images: AVIF + WebP, width / height, lazy except the first. The Classe S interior photos (bottles visible) may be used: water on board is confirmed.
- Publication date = the day the article is published, never backdated.
- Everything else follows automatically at build: list, category, pagination, sitemap (article + its category), RSS, llms.txt, JSON-LD (BlogPosting + BreadcrumbList + FAQPage, author / publisher = the business, no review / rating). `npm test` rejects invalid content (missing field, `#` heading, unknown image or category, bad date, forbidden claims, prices outside the table).
- A category without article is generated (intro + service links) but stays out of the sitemap and of the category filter until its first article.
- Blog pages are in one language (French; English for `english-guides`): hreflang = the page itself + x-default; the language links of the header go to the closest page (`langPath`).
- Code comments: short, in French, describing the production behaviour.
