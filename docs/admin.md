# Espace d'administration — architecture et mise en service

Espace privé pour le client (Eduard) : réservations, calendrier, liens de paiement Stripe, e-mails automatiques, tarifs modifiables, RGPD. Le site public reste statique (pré-rendu, Lighthouse 100, CSP stricte, aucun cookie pour les visiteurs).

## Architecture

```
Visiteur ──► site statique (dist/, inchangé) ──► EmailJS (comme avant)
                 │  formulaire : POST /api/bookings (en plus, sans bloquer)
                 ▼
         Fonctions serverless Vercel (/api, Node 22, 11 fonctions)
           ├─ bookings.js            demande publique (validation + anti-spam serveur)
           ├─ admin/login · logout · session      session cookie __Host-, CSRF
           ├─ admin/password                      lien par e-mail, choix du mot de passe
           ├─ admin/bookings · booking            liste, fiche, statuts, export, suppression
           ├─ admin/payment-link                  Stripe Checkout (montant calculé côté serveur)
           ├─ admin/rates                         tarifs + historique + Deploy Hook
           ├─ stripe/webhook                      checkout.session.completed (signature vérifiée)
           └─ cron/purge                          purge RGPD quotidienne (Vercel Cron)
                 │
                 ├─► Neon Postgres (DATABASE_URL)   réservations, paiements, sessions, tarifs
                 ├─► Stripe (STRIPE_SECRET_KEY)      pages de paiement hébergées par Stripe
                 └─► Resend (RESEND_API_KEY)         e-mails FR / EN
Administrateur ──► /admin (application React séparée, CSP dédiée, noindex)
```

- **Base de données : Neon Postgres via la Marketplace Vercel** — la plus simple : un clic dans Vercel crée la base et la variable `DATABASE_URL`, sans second compte à administrer. Tables créées automatiquement au premier appel, puis simple contrôle (une requête) à chaque démarrage : le schéma n'est rejoué que s'il a changé ou si une table manque. Fonctions exécutées à Francfort (`regions: fra1` dans `vercel.json`), près de la base.
- Pas de SDK Stripe ni Resend : appels REST par `fetch`, signature du webhook vérifiée par HMAC SHA-256. Une seule dépendance ajoutée : `@neondatabase/serverless`.
- `/admin` : build Vite distinct (`vite.admin.config.js`), lancé après le pré-rendu ; aucun octet de l'admin n'est chargé par les pages publiques. Exclu du sitemap, `Disallow` dans robots.txt, `noindex` (balise + en-tête `X-Robots-Tag`), `Cache-Control: no-store`.
- Chaque fonction dont la clé manque est **désactivée proprement** (réponse 503, badge « non configuré » dans l'admin) ; le site public continue de marcher, EmailJS reste la référence pour les demandes.

## Prérequis (à faire par le client ou avec lui)

| Étape | Où | Résultat | Coût |
|---|---|---|---|
| 1. Base de données | Vercel → projet → Storage → Create → **Neon** (région **Europe, Francfort**) | `DATABASE_URL` ajoutée automatiquement | Offre gratuite Neon (0,5 Go, largement suffisant) |
| 2. Compte administrateur | Vercel → Environment Variables : `ADMIN_EMAIL` (seule adresse du compte), `RESEND_API_KEY` et `ADMIN_MAIL_FROM` ; puis `/admin` → « Première connexion » → lien reçu par e-mail | Mot de passe créé par l'administrateur, aucun mot de passe dans Vercel | Offre gratuite Resend |
| 3. Purge RGPD | Vercel → Environment Variables | `CRON_SECRET` = longue chaîne aléatoire (ex. `openssl rand -hex 32`) | Cron quotidien inclus |
| 4. Redéploiement après changement de tarifs | Vercel → Settings → Git → **Deploy Hooks** → branche `main` | `VERCEL_DEPLOY_HOOK_URL` | — |
| 5. Stripe (compte du client) | dashboard.stripe.com → Développeurs → Clés API ; Webhooks → endpoint `https://cdgtransfertvtc.fr/api/stripe/webhook`, événements `checkout.session.completed` et `checkout.session.async_payment_succeeded` | `STRIPE_SECRET_KEY` (**clé restreinte** `rk_…` avec un seul droit : « Checkout Sessions » = Écriture, tout le reste sur « Aucun »), `STRIPE_WEBHOOK_SECRET` (`whsec_…`) | Sans abonnement ; commission par paiement (voir stripe.com/fr/pricing) |
| 6. Domaine d'envoi et e-mails aux clients (facultatif) | resend.com → Domains → Add `cdgtransfertvtc.fr` (région UE) → ajouter les DNS ci-dessous | `RESEND_API_KEY`, `MAIL_FROM` = `CDG TRANSFERT VTC <reservations@cdgtransfertvtc.fr>` | Offre gratuite : 3 000 e-mails / mois, 100 / jour |

**Compte administrateur** : un seul compte, à l'adresse `ADMIN_EMAIL`, sans inscription possible. Expéditeur `ADMIN_MAIL_FROM` : `Administration <admin@cdgtransfertvtc.fr>` une fois le domaine vérifié dans Resend. Sans domaine vérifié, `onboarding@resend.dev` ne livre qu'à l'adresse du compte Resend : cela suffit si c'est aussi `ADMIN_EMAIL`. `MAIL_FROM` (e-mails aux clients) est indépendant : tant qu'il manque, aucun e-mail n'est envoyé aux clients. L'ancienne variable `ADMIN_PASSWORD_HASH` n'est plus lue et peut être supprimée de Vercel. Changer `ADMIN_EMAIL` garde le mot de passe actuel : utiliser ensuite « Mot de passe oublié ». Pour repartir de zéro : `DELETE FROM admin_account;` dans la console SQL de Neon, puis « Première connexion ».

**Ordre conseillé** : étapes 1 à 3 suffisent pour ouvrir l'admin. Sans clés Stripe : aucun bouton de paiement en ligne, l'acompte reçu (virement…) se saisit dans la fiche (« Acompte payé »). Sans `MAIL_FROM` : aucun e-mail automatique aux clients depuis l'admin, EmailJS continue comme avant.

**Essai avec une clé de test** (`rk_test_…` ou `sk_test_…` + le secret `whsec_…` du webhook créé en mode test) : bandeau « MODE TEST » dans l'admin, paiements marqués « TEST » (carte `4242 4242 4242 4242`). Les aperçus Vercel sont protégés par la connexion Vercel : Stripe ne peut pas y appeler le webhook (sauf « Protection Bypass for Automation » dans Vercel). Avant le passage en réel, remplacer **les deux** valeurs et supprimer les réservations d'essai.

**Aperçus et base** : si `DATABASE_URL` est aussi cochée pour « Preview », les aperçus écrivent dans la même base que le site, sauf si l'intégration Neon crée une branche par aperçu.

Toutes les variables se saisissent dans **Vercel → Settings → Environment Variables**, jamais dans le code : cocher « Production » pour le site, et aussi « Preview » pour essayer sur une préversion. Une variable ajoutée ou modifiée n'est prise en compte qu'au déploiement suivant. L'admin a besoin au minimum de `DATABASE_URL` et `ADMIN_EMAIL` (sinon : « pas encore configuré »).

Variable facultative : `PUBLIC_SITE_URL` (par défaut `https://cdgtransfertvtc.fr`).

**À savoir — offre Vercel :** les conditions de Vercel réservent l'offre gratuite Hobby à un usage personnel et non commercial ; pour le site d'une entreprise, l'offre Pro (20 $ par mois et par membre) est celle prévue par Vercel. L'architecture tient dans les limites de Hobby (11 fonctions sur 12, un cron par jour), mais le choix de l'offre revient au client.

### Enregistrements DNS pour Resend

Resend affiche les valeurs exactes après l'ajout du domaine (elles dépendent de la région). Pour un domaine en région UE, elles ont cette forme — à ajouter chez le gestionnaire DNS du domaine (Vercel → Domains si les serveurs de noms sont ceux de Vercel) :

| Type | Nom | Valeur | Priorité |
|---|---|---|---|
| MX | `send` | `feedback-smtp.eu-west-1.amazonses.com` | 10 |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | — |
| TXT | `resend._domainkey` | clé publique DKIM fournie par Resend (`p=MIGfMA0GCSq…`) | — |
| TXT | `_dmarc` | `v=DMARC1; p=none;` (recommandé) | — |

Ces enregistrements concernent le sous-domaine `send` et la clé DKIM : ils ne touchent pas à la messagerie Gmail actuelle. Cliquer ensuite sur « Verify » dans Resend.

## Fonctionnement

- **Réservations** : le formulaire envoie toujours l'e-mail EmailJS et, en parallèle, `POST /api/bookings` (origine du site, champ piège, délai de 3 s, 5 demandes par IP en 10 min, validation `checkBooking` identique au formulaire). Prix enregistré = prix annoncé au client sur le site (accepté seulement s'il correspond à un tarif réel, actuel ou passé ; sinon tarif en base) ; « sur devis » hors tableau. Un changement de tarifs ne modifie jamais une demande déjà reçue ; le prix se modifie à la main dans la fiche, avant la fin de la course, ce qui ferme l'ancien lien de paiement.
- **Statuts** : Nouvelle → Confirmée (acompte demandé) → Acompte payé → Terminée, ou Annulée (avant la fin). Le lien d'acompte fait passer une demande « Nouvelle » à « Confirmée » ; le webhook Stripe la fait passer à « Acompte payé » ; un virement se saisit dans la fiche (montant + « Acompte payé »), puis « Solde reçu » (en un clic) ou « Total reçu hors Stripe » pour le solde, y compris après « Terminée ». Les montants manuels (`manual_cents`) et Stripe s'additionnent sans s'écraser.
- **Téléphone** : courses en cartes (numéro cliquable) sous 1024 px, calendrier en vue « Jour » par défaut et tarifs par zone sous 640 px ; aucun débordement horizontal à 375 px.
- **Paiement** : session Stripe Checkout avec `price_data` (aucun produit à maintenir), montant = prix de la fiche × acompte % (ou solde), lien valable 23 h, copiable et envoyé par e-mail. Un seul lien payable à la fois : l'ancien est fermé chez Stripe avant d'en créer un autre, et aussi en cas d'annulation, de suppression ou d'acompte saisi à la main. Retour client : `/paiement-recu` (page statique bilingue, noindex).
- **E-mails** (Resend, FR pour une demande en français, EN sinon) : lien de paiement ; « Terminée » → remerciement + lien d'avis Google (une seule fois) ; « Annulée » → confirmation sans demande d'avis, avec remboursement de l'acompte mentionné si l'annulation intervient plus de 24 h avant la course et qu'un acompte a été payé.
- **Tarifs** : page « Tarifs » (forfaits par zone et catégorie, mise à disposition, acompte %, attente incluse), historique ; à l'enregistrement, le Deploy Hook relance le build, et `scripts/sync-rates.mjs` applique les tarifs de la base au site statique (tableau, estimation, JSON-LD, llms.txt). **Garde-fou** : de nombreux textes citent les prix, l'acompte (30 %) et l'attente (1 h / 20 min) en toutes lettres ; si un montant cité disparaît des tarifs, le build est refusé et le site reste sur la version précédente (message dans les journaux Vercel). Les nouveaux tarifs ne s'appliquent qu'aux nouvelles demandes.
- **RGPD** : purge quotidienne (demandes restées « Nouvelle » ou annulées sans paiement après 1 an, jamais avant la date de la course ; courses 3 ans après leur date), export JSON et suppression depuis la fiche, politique de confidentialité mise à jour (Neon, Stripe, Resend, cookie de session de l'administrateur).

## Sécurité

- Lien de connexion : envoyé uniquement à `ADMIN_EMAIL` (aucune adresse acceptée dans la requête), jeton aléatoire de 256 bits placé après `#`, empreinte SHA-256 seule en base, 30 minutes, usage unique, annulé par un nouveau lien. 3 demandes par IP et 5 au total par heure ; la réponse est la même que l'e-mail parte ou que la limite soit atteinte.
- Création du mot de passe atomique (une seule requête SQL) : un seul envoi accepté, la première connexion ne marche qu'une fois. Tout changement ferme toutes les sessions (version du compte) et envoie une alerte à `ADMIN_EMAIL`.
- Mot de passe (12 caractères minimum) haché (scrypt, sel aléatoire), comparaison en temps constant ; 5 échecs par IP et 20 au total en 15 min → blocage.
- Session : jeton aléatoire de 256 bits, empreinte SHA-256 seule en base, cookie `__Host-cdgtv_admin` HttpOnly, Secure, SameSite=Strict, 8 h.
- CSRF : origine du site + en-tête `X-CSRF-Token` (jeton propre à la session) exigés pour toute écriture.
- Entrées validées strictement (identifiants UUID, statuts, montants entiers, dates) ; requêtes SQL paramétrées.
- Webhook : signature Stripe vérifiée (tolérance 5 min), paiement compté une seule fois : session marquée payée et course créditée dans une même requête SQL.
- Base en panne : `/api` répond 503 sans détail technique, la demande du client part quand même par EmailJS, Stripe renvoie ses événements plus tard.
- Aucun secret côté client : l'interface n'appelle que `/api`.
- En-têtes : CSP dédiée pour `/admin` (`script-src 'self'; style-src 'self'`, Trusted Types, `no-referrer`), CSP fermée pour `/api`, HSTS, `X-Frame-Options: DENY`, `noindex`, `no-store`.
- Tests : `tests/admin.test.js` (auth, CSRF, limitation, statuts, e-mails, montants, webhook, tarifs, purge, indexation).

## Développement local

`npm run dev:admin` sert l'interface ; les fonctions `/api` se testent avec `vercel dev` (port 3000, proxifié par Vite) ou par `npm test` (stockage en mémoire, aucun appel externe).
