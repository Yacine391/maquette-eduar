// ── Page /tarifs (4 langues) ─────────────────────────────────────────
// Tous les prix viennent de rateTable (src/constants/rates.js), y compris
// ceux des phrases et de la FAQ : aucun montant écrit en dur. Conditions :
// content/conditions.js. Question d'ouverture + FAQ affichées = JSON-LD FAQPage.
// answer : réponse directe, 40 à 60 mots (vérifié par tests/tarifs.test.js).
// TRIPS : une ligne par trajet ; `rate` = ligne du tableau, null = sur devis.
// ────────────────────────────────────────────────────────────────────
import { rateTable, HOURLY, WAITING, PAYMENT } from '../constants/rates.js'

const row = (key) => rateTable.find(r => r.key === key)
const A = row('airport'), C = row('city'), B = row('beauvais'), H = row('hourly')
const { kmPerHour: KM } = HOURLY
const { airportHours: AH, otherMinutes: OM } = WAITING

// Colonnes du tableau, de la catégorie la moins chère à la plus chère
export const TARIF_COLS = ['eco', 'business', 'van', 'luxe']

export const TRIPS = [
  { id: 'cdg', rate: 'airport', page: 'vtc-aeroport-cdg', label: { fr: 'Paris ↔ aéroport CDG', en: 'Paris ↔ CDG airport', ru: 'Париж ↔ аэропорт CDG', ro: 'Paris ↔ aeroportul CDG' } },
  { id: 'orly', rate: 'airport', page: 'vtc-aeroport-orly', label: { fr: 'Paris ↔ aéroport d’Orly', en: 'Paris ↔ Orly airport', ru: 'Париж ↔ аэропорт Орли', ro: 'Paris ↔ aeroportul Orly' } },
  { id: 'beauvais', rate: 'beauvais', page: 'vtc-aeroport-beauvais', label: { fr: 'Paris ↔ aéroport de Beauvais', en: 'Paris ↔ Beauvais airport', ru: 'Париж ↔ аэропорт Бове', ro: 'Paris ↔ aeroportul Beauvais' } },
  { id: 'gare-aeroport', rate: 'airport', page: 'vtc-gares-paris', label: { fr: 'Gare parisienne ↔ CDG ou Orly', en: 'Paris station ↔ CDG or Orly', ru: 'Вокзал Парижа ↔ CDG или Орли', ro: 'Gară din Paris ↔ CDG sau Orly' } },
  { id: 'gare-paris', rate: 'city', page: 'vtc-gares-paris', label: { fr: 'Gare parisienne ↔ adresse dans Paris', en: 'Paris station ↔ address in Paris', ru: 'Вокзал Парижа ↔ адрес в Париже', ro: 'Gară din Paris ↔ adresă din Paris' } },
  { id: 'paris', rate: 'city', label: { fr: 'Trajet dans Paris', en: 'Trip within Paris', ru: 'Поездка по Парижу', ro: 'Cursă în Paris' } },
  { id: 'disneyland', rate: null, page: 'vtc-disneyland-paris', label: { fr: 'Disneyland Paris', en: 'Disneyland Paris', ru: 'Диснейленд Париж', ro: 'Disneyland Paris' } },
]

export const TARIF_HEADS = {
  fr: { eco: 'Tesla', business: 'Classe E', van: 'Classe V', luxe: 'Classe S' },
  en: { eco: 'Tesla', business: 'E-Class', van: 'V-Class', luxe: 'S-Class' },
  ru: { eco: 'Tesla', business: 'E-класс', van: 'V-класс', luxe: 'S-класс' },
  ro: { eco: 'Tesla', business: 'Clasa E', van: 'Clasa V', luxe: 'Clasa S' },
}

export const TARIFS = {
  fr: {
    title: 'Tarifs VTC Paris, CDG, Orly, Beauvais | CDG Transfert VTC',
    description: `Prix TTC d’un VTC à Paris : CDG et Orly dès ${A.eco} €, Beauvais dès ${B.eco} €, chauffeur à l’heure dès ${H.eco} €. Péages inclus, prix confirmé avant la course.`,
    serviceType: 'Transferts et mise à disposition en VTC à Paris',
    h1: 'Tarifs VTC à Paris : aéroports, gares et chauffeur à l’heure',
    question: 'Combien coûte un VTC Paris-CDG ?',
    answer: `Un VTC entre Paris et l’aéroport CDG coûte ${A.eco} € en Tesla, ${A.business} € en Mercedes Classe E, ${A.van} € en van Classe V et ${A.luxe} € en Classe S. Ces prix sont TTC, péages compris, avec ${AH} h d’attente incluse après l’atterrissage. Ils sont identiques pour Orly et confirmés avant la course.`,
    tripsTitle: 'Prix par trajet et par véhicule',
    hourlyTitle: 'Mise à disposition : prix à l’heure',
    includedTitle: 'Ce qui est inclus dans le prix',
    quoteTitle: 'Trajets sur devis',
    quoteText: 'Ces trajets ne sont pas dans la grille. Indiquez vos adresses dans le formulaire : le prix vous est confirmé avant la course, par téléphone ou WhatsApp.',
    quotes: [
      'Disneyland Paris, depuis Paris, une gare ou un aéroport.',
      'Trajets entre deux aéroports, par exemple CDG ↔ Orly.',
      'Banlieue, gares situées hors de Paris et autres destinations en Île-de-France.',
      'Longue distance (plus de 100 km).',
      `Mise à disposition : kilomètres au-delà des ${KM} km inclus par heure réservée.`,
    ],
    detailTitle: 'Le détail de chaque service',
    faq: [
      { q: 'Le prix est-il le même pour CDG et pour Orly ?',
        a: `Oui. Entre Paris et l’un ou l’autre aéroport, le tarif est de ${A.eco} € en Tesla, ${A.business} € en Mercedes Classe E, ${A.van} € en Classe V et ${A.luxe} € en Classe S.` },
      { q: 'Combien coûte un VTC entre Paris et l’aéroport de Beauvais ?',
        a: `Le trajet coûte ${B.eco} € en Tesla, ${B.business} € en Mercedes Classe E, ${B.van} € en Classe V et ${B.luxe} € en Classe S, péages inclus. Tarifs indicatifs, confirmés avant la course.` },
      { q: 'Combien coûte un VTC pour Disneyland Paris ?',
        a: 'Le prix est établi sur devis, selon le point de départ, le véhicule et le nombre de passagers. Il vous est confirmé avant la course.' },
      { q: 'Dois-je payer un supplément si mon vol a du retard ?',
        a: `Non : un retard de vol ou de train n’est jamais facturé. L’attente est incluse jusqu’à ${AH} h après l’atterrissage à l’aéroport et ${OM} min après l’heure prévue ailleurs. Au-delà, elle est facturée au tarif horaire du véhicule, de ${H.eco} € à ${H.luxe} € de l’heure.` },
      { q: 'Comment régler la course ?',
        a: `La réservation est confirmée après un acompte d’au moins ${PAYMENT.depositRate} %, par virement ou lien de paiement. Le solde se règle à bord, en espèces ou par carte, ou vous payez la totalité à l’avance.` },
    ],
  },
  en: {
    title: 'Paris chauffeur rates: CDG, Orly | CDG Transfert VTC',
    description: `Paris chauffeur fares, VAT included: CDG and Orly from €${A.eco}, Beauvais from €${B.eco}, by the hour from €${H.eco}. Tolls included, confirmed before the ride.`,
    serviceType: 'Chauffeur transfers and hire by the hour in Paris',
    h1: 'Paris chauffeur rates: airports, stations and hourly hire',
    question: 'How much is a chauffeur from Paris to CDG?',
    answer: `A private chauffeur between Paris and CDG airport costs €${A.eco} in a Tesla, €${A.business} in a Mercedes E-Class, €${A.van} in a V-Class van and €${A.luxe} in an S-Class. VAT, tolls and ${AH} hour of waiting after landing are included. Fares are the same for Orly and confirmed before the ride.`,
    tripsTitle: 'Fares by trip and vehicle',
    hourlyTitle: 'Chauffeur by the hour',
    includedTitle: 'What the fare includes',
    quoteTitle: 'Trips on quote',
    quoteText: 'These trips are not in the price list. Enter your addresses in the form: the price is confirmed before the ride, by phone or WhatsApp.',
    quotes: [
      'Disneyland Paris, from Paris, a station or an airport.',
      'Trips between two airports, for example CDG ↔ Orly.',
      'Suburbs, stations outside Paris and other destinations in Île-de-France.',
      'Long distance (over 100 km).',
      `Hourly hire: distance beyond the ${KM} km included per hour booked.`,
    ],
    detailTitle: 'Each service in detail',
    faq: [
      { q: 'Is the fare the same for CDG and Orly?',
        a: `Yes. Between Paris and either airport, the fare is €${A.eco} in a Tesla, €${A.business} in a Mercedes E-Class, €${A.van} in a V-Class and €${A.luxe} in an S-Class.` },
      { q: 'How much is a chauffeur between Paris and Beauvais airport?',
        a: `The trip costs €${B.eco} in a Tesla, €${B.business} in a Mercedes E-Class, €${B.van} in a V-Class and €${B.luxe} in an S-Class, tolls included. Indicative fares, confirmed before the ride.` },
      { q: 'How much is a transfer to Disneyland Paris?',
        a: 'The price is given on quote, depending on the starting point, the vehicle and the number of passengers. It is confirmed before the ride.' },
      { q: 'Do I pay extra if my flight is delayed?',
        a: `No: a flight or train delay is never charged. Waiting is included for up to ${AH} hour after landing at the airport and ${OM} minutes after the scheduled time elsewhere. Beyond that, it is charged at the hourly rate of the vehicle, from €${H.eco} to €${H.luxe} per hour.` },
      { q: 'How do I pay for the ride?',
        a: `The booking is confirmed once a deposit of at least ${PAYMENT.depositRate}% is paid, by bank transfer or payment link. The balance is paid on board in cash or by card, or you can pay the full amount in advance.` },
    ],
  },
  ru: {
    title: 'Тарифы VTC в Париже: CDG, Орли, Бове | CDG Transfert VTC',
    description: `Цены с НДС: Париж — CDG и Орли от ${A.eco} €, Бове от ${B.eco} €, водитель на час от ${H.eco} €. Платные дороги включены, цена подтверждается до поездки.`,
    serviceType: 'Трансферы и водитель на час в Париже',
    h1: 'Тарифы VTC в Париже: аэропорты, вокзалы и водитель на час',
    question: 'Сколько стоит поездка Париж — CDG с водителем?',
    answer: `Поездка с частным водителем между Парижем и аэропортом CDG стоит ${A.eco} € на Tesla, ${A.business} € на Mercedes E-класса, ${A.van} € на минивэне V-класса и ${A.luxe} € на S-классе. В цену входят НДС, платные дороги и ${AH} час ожидания после посадки самолёта. Для аэропорта Орли цены такие же; тариф подтверждается до поездки.`,
    tripsTitle: 'Цены по маршрутам и автомобилям',
    hourlyTitle: 'Водитель на час: почасовой тариф',
    includedTitle: 'Что входит в цену',
    quoteTitle: 'Поездки по запросу',
    quoteText: 'Этих поездок нет в таблице тарифов. Укажите адреса в форме: цена подтверждается до поездки по телефону или в WhatsApp.',
    quotes: [
      'Диснейленд Париж — из Парижа, с вокзала или из аэропорта.',
      'Поездки между двумя аэропортами, например CDG ↔ Орли.',
      'Пригороды, вокзалы за пределами Парижа и другие места в Иль-де-Франс.',
      'Дальние поездки (более 100 км).',
      `Водитель на час: километры сверх ${KM} км, включённых за каждый час.`,
    ],
    detailTitle: 'Подробнее о каждой услуге',
    faq: [
      { q: 'Цена одинакова для CDG и Орли?',
        a: `Да. Между Парижем и любым из этих аэропортов тариф составляет ${A.eco} € на Tesla, ${A.business} € на Mercedes E-класса, ${A.van} € на V-классе и ${A.luxe} € на S-классе.` },
      { q: 'Сколько стоит поездка между Парижем и аэропортом Бове?',
        a: `Поездка стоит ${B.eco} € на Tesla, ${B.business} € на Mercedes E-класса, ${B.van} € на V-классе и ${B.luxe} € на S-классе, платные дороги включены. Тарифы ориентировочные и подтверждаются до поездки.` },
      { q: 'Сколько стоит трансфер в Диснейленд Париж?',
        a: 'Стоимость рассчитывается по запросу и зависит от места отправления, автомобиля и числа пассажиров. Цена подтверждается до поездки.' },
      { q: 'Нужно ли доплачивать, если рейс задержался?',
        a: `Нет: задержка рейса или поезда никогда не оплачивается. Ожидание включено в течение ${AH} часа после посадки в аэропорту и ${OM} минут после назначенного времени в других местах. Сверх этого оно оплачивается по почасовому тарифу автомобиля — от ${H.eco} € до ${H.luxe} € в час.` },
      { q: 'Как оплатить поездку?',
        a: `Бронирование подтверждается после предоплаты не менее ${PAYMENT.depositRate} % банковским переводом или по ссылке на оплату. Остаток оплачивается в машине наличными или картой; можно также оплатить всю сумму заранее.` },
    ],
  },
  ro: {
    title: 'Tarife VTC Paris: CDG, Orly, Beauvais | CDG Transfert VTC',
    description: `Prețuri cu TVA inclus: Paris – CDG și Orly de la ${A.eco} €, Beauvais de la ${B.eco} €, șofer cu ora de la ${H.eco} €. Taxe de autostradă incluse, preț confirmat.`,
    serviceType: 'Transferuri și șofer la dispoziție în Paris',
    h1: 'Tarife VTC în Paris: aeroporturi, gări și șofer cu ora',
    question: 'Cât costă o cursă Paris – CDG cu șofer?',
    answer: `O cursă cu șofer privat între Paris și aeroportul CDG costă ${A.eco} € cu Tesla, ${A.business} € cu Mercedes Clasa E, ${A.van} € cu un van Clasa V și ${A.luxe} € cu Clasa S. Prețurile includ TVA, taxele de autostradă și ${AH} oră de așteptare după aterizare. Sunt aceleași pentru Orly și se confirmă înainte de cursă.`,
    tripsTitle: 'Prețuri pe traseu și vehicul',
    hourlyTitle: 'Șofer la dispoziție: preț pe oră',
    includedTitle: 'Ce este inclus în preț',
    quoteTitle: 'Trasee la cerere',
    quoteText: 'Aceste trasee nu figurează în tabelul de tarife. Completați adresele în formular: prețul vă este confirmat înainte de cursă, prin telefon sau WhatsApp.',
    quotes: [
      'Disneyland Paris, din Paris, de la o gară sau de la un aeroport.',
      'Curse între două aeroporturi, de exemplu CDG ↔ Orly.',
      'Suburbii, gări din afara Parisului și alte destinații din Île-de-France.',
      'Distanțe lungi (peste 100 km).',
      `Șofer la dispoziție: kilometrii peste cei ${KM} km incluși pentru fiecare oră rezervată.`,
    ],
    detailTitle: 'Fiecare serviciu în detaliu',
    faq: [
      { q: 'Prețul este același pentru CDG și Orly?',
        a: `Da. Între Paris și oricare dintre cele două aeroporturi, tariful este de ${A.eco} € cu Tesla, ${A.business} € cu Mercedes Clasa E, ${A.van} € cu Clasa V și ${A.luxe} € cu Clasa S.` },
      { q: 'Cât costă o cursă între Paris și aeroportul Beauvais?',
        a: `Cursa costă ${B.eco} € cu Tesla, ${B.business} € cu Mercedes Clasa E, ${B.van} € cu Clasa V și ${B.luxe} € cu Clasa S, taxele de autostradă fiind incluse. Tarife orientative, confirmate înainte de cursă.` },
      { q: 'Cât costă un transfer la Disneyland Paris?',
        a: 'Prețul se stabilește la cerere, în funcție de punctul de plecare, vehicul și numărul de pasageri. Vă este confirmat înainte de cursă.' },
      { q: 'Plătesc în plus dacă zborul întârzie?',
        a: `Nu: întârzierea unui zbor sau a unui tren nu se facturează niciodată. Așteptarea este inclusă până la ${AH} oră după aterizare la aeroport și ${OM} de minute după ora programată în rest. Peste acest timp, se facturează la tariful orar al vehiculului, de la ${H.eco} € la ${H.luxe} € pe oră.` },
      { q: 'Cum plătesc cursa?',
        a: `Rezervarea este confirmată după plata unui avans de cel puțin ${PAYMENT.depositRate} %, prin transfer bancar sau link de plată. Restul se plătește la bord, în numerar sau cu cardul, ori puteți plăti toată suma în avans.` },
    ],
  },
}
