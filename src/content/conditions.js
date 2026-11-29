// ── Conditions officielles du client (4 langues) — source unique ──────
// Suivi des arrivées, attente incluse (1 h à l'aéroport, 20 min ailleurs),
// client absent, annulation 24 h, acompte 30 % et paiement, TVA 10 %,
// inclus dans le prix, sièges enfants, réseau de chauffeurs partenaires,
// mise à disposition.
// Affichées sur l'accueil (tarifs, flotte), sur chaque page service (bloc
// « Attente, annulation et services inclus »), dans le formulaire et dans
// llms.txt. Les chiffres viennent de constants/rates.js et vehicles.js.
// ────────────────────────────────────────────────────────────────────
import { HOURLY, WAITING, PAYMENT } from '../constants/rates.js'
import { PARTNER_FLEET as F } from '../constants/vehicles.js'

const { minHours: H, kmPerHour: KM } = HOURLY
const { airportHours: AH, otherMinutes: OM, noShowMinutes: NS } = WAITING
const { vatRate: VAT, depositRate: DEP } = PAYMENT

export const CONDITIONS = {
  fr: {
    title: 'Attente, annulation et services inclus',
    tracking: 'Suivi de votre vol ou de votre train en temps réel : un retard n’est jamais facturé, même de 4 ou 5 heures.',
    waiting: `Attente incluse : ${AH} h après l’atterrissage à l’aéroport ; ${OM} min après l’heure prévue pour une prise en charge à un hôtel, à un domicile ou à une gare. Au-delà (bagages, formalités…), l’attente est facturée au tarif horaire de la catégorie du véhicule (tarif de mise à disposition).`,
    noShow: `Client absent : sans nouvelles de votre part ${NS} min après l’heure prévue, la course est facturée à 100 %. Si vous nous répondez et demandez d’attendre, l’attente est facturée comme une mise à disposition, au tarif horaire de la catégorie.`,
    cancel: `Annulation gratuite jusqu’à 24 h avant la prise en charge, avec remboursement de l’acompte ; moins de 24 h avant, la course est facturée à 100 %.`,
    payment: `Réservation confirmée après le paiement d’un acompte d’au moins ${DEP} % du prix (virement ou lien de paiement envoyé par le chauffeur) ; solde à bord en espèces ou par carte bancaire, ou totalité payée à l’avance.`,
    vat: `Prix TTC, TVA ${VAT} % incluse.`,
    included: 'Péages toujours inclus, eau à bord et facture fournie pour chaque course.',
    childSeats: 'Sièges auto et rehausseurs sur demande, pour tous les véhicules : indiquez leur nombre dans le formulaire de réservation.',
    fleet: `Notre Mercedes Classe E est conduite par le responsable de CDG TRANSFERT VTC lui-même. Avec un réseau de chauffeurs partenaires vérifiés, nous disposons aussi de ${F.luxe} Classe S, ${F.van} Classe V, ${F.business} Classe E et ${F.eco} Tesla : plusieurs véhicules peuvent être réservés ensemble pour un groupe.`,
    hourly: `Mise à disposition : minimum ${H} h ; ${KM} km inclus par heure réservée (par exemple ${5 * KM} km pour 5 h), quelle que soit la catégorie ; au-delà, sur devis.`,
    ratesNote: `Tarifs fixes, péages inclus, confirmés avant la course · ${AH} h d’attente incluse à l’aéroport, ${OM} min ailleurs`,
  },
  en: {
    title: 'Waiting time, cancellation and what is included',
    tracking: 'Your flight or train is tracked in real time: a delay is never charged, even one of 4 or 5 hours.',
    waiting: `Waiting time included: ${AH} hour after landing at the airport; ${OM} minutes after the scheduled time for a pick-up at a hotel, a home or a station. Beyond that (baggage, formalities…), waiting is charged at the hourly rate of the vehicle category (chauffeur-by-the-hour rate).`,
    noShow: `No-show: if we have no news from you ${NS} minutes after the scheduled time, the full fare (100%) is charged. If you answer and ask us to wait, the waiting time is charged as chauffeur-by-the-hour, at the hourly rate of the category.`,
    cancel: `Free cancellation up to 24 hours before pick-up, with the deposit refunded; with less than 24 hours’ notice, the full fare (100%) is charged.`,
    payment: `Your booking is confirmed once a deposit of at least ${DEP}% of the fare is paid (bank transfer or payment link sent by the chauffeur); the balance is paid on board in cash or by card, or the full amount can be paid in advance.`,
    vat: `Prices include VAT at ${VAT}%.`,
    included: 'Tolls always included, water on board and an invoice for every ride.',
    childSeats: 'Child seats and booster seats on request, for every vehicle: just state how many in the booking form.',
    fleet: `Our Mercedes E-Class is driven by the head of CDG TRANSFERT VTC himself. Together with a network of vetted partner chauffeurs, we also have ${F.luxe} S-Class, ${F.van} V-Class, ${F.business} E-Class and ${F.eco} Tesla cars, so several vehicles can be booked together for a group.`,
    hourly: `Chauffeur by the hour: ${H}-hour minimum; ${KM} km included per hour booked (e.g. ${5 * KM} km for 5 hours), whatever the category; beyond that, on quote.`,
    ratesNote: `Fixed fares, tolls included, confirmed before the ride · ${AH} hour of waiting included at the airport, ${OM} min elsewhere`,
  },
  ru: {
    title: 'Ожидание, отмена и что входит в цену',
    tracking: 'Мы отслеживаем ваш рейс или поезд в реальном времени: задержка никогда не оплачивается, даже на 4–5 часов.',
    waiting: `Ожидание включено: ${AH} час после посадки самолёта в аэропорту; ${OM} минут после назначенного времени при подаче к отелю, к дому или на вокзал. Сверх этого (багаж, формальности…) ожидание оплачивается по почасовому тарифу категории автомобиля (тариф «водитель на час»).`,
    noShow: `Неявка клиента: если через ${NS} минут после назначенного времени от вас нет известий, поездка оплачивается полностью (100 %). Если вы отвечаете и просите подождать, ожидание оплачивается как аренда водителя, по почасовому тарифу категории.`,
    cancel: `Бесплатная отмена не позднее чем за 24 часа до подачи автомобиля, с возвратом предоплаты; при отмене менее чем за 24 часа поездка оплачивается полностью (100 %).`,
    payment: `Бронирование подтверждается после внесения предоплаты не менее ${DEP} % от цены (банковский перевод или ссылка на оплату от водителя); остаток оплачивается в машине наличными или картой, либо вся сумма вносится заранее.`,
    vat: `Цены указаны с НДС ${VAT} %.`,
    included: 'Оплата платных дорог всегда включена, вода в салоне и счёт на каждую поездку.',
    childSeats: 'Детские автокресла и бустеры — по запросу, для всех автомобилей: укажите их количество в форме бронирования.',
    fleet: `За рулём нашего Mercedes E-класса — сам руководитель CDG TRANSFERT VTC. Вместе с сетью проверенных водителей-партнёров у нас также есть ${F.luxe} автомобиля S-класса, ${F.van} V-класса, ${F.business} E-класса и ${F.eco} Tesla, поэтому для группы можно заказать сразу несколько автомобилей.`,
    hourly: `Водитель на час: минимум ${H} часа; ${KM} км включено за каждый забронированный час (например, ${5 * KM} км за 5 часов) для любой категории; сверх этого — по запросу.`,
    ratesNote: `Фиксированные тарифы, платные дороги включены, цена подтверждается до поездки · ожидание включено: ${AH} час в аэропорту, ${OM} минут в других местах`,
  },
  ro: {
    title: 'Așteptare, anulare și ce este inclus',
    tracking: 'Urmărim zborul sau trenul dumneavoastră în timp real: o întârziere nu este niciodată facturată, chiar și de 4 sau 5 ore.',
    waiting: `Așteptare inclusă: ${AH} oră după aterizare la aeroport; ${OM} de minute după ora programată pentru o preluare de la un hotel, de la domiciliu sau de la o gară. Peste acest timp (bagaje, formalități…), așteptarea se facturează la tariful orar al categoriei vehiculului (tariful „șofer la dispoziție”).`,
    noShow: `Client absent: dacă nu avem vești de la dumneavoastră la ${NS} de minute după ora programată, cursa se facturează integral (100 %). Dacă răspundeți și cereți să așteptăm, așteptarea se facturează ca „șofer la dispoziție”, la tariful orar al categoriei.`,
    cancel: `Anulare gratuită cu până la 24 de ore înainte de preluare, cu rambursarea avansului; cu mai puțin de 24 de ore înainte, cursa se facturează integral (100 %).`,
    payment: `Rezervarea este confirmată după plata unui avans de cel puțin ${DEP} % din preț (transfer bancar sau link de plată trimis de șofer); restul se plătește la bord în numerar sau cu cardul, ori suma întreagă se poate plăti în avans.`,
    vat: `Prețuri cu TVA ${VAT} % inclus.`,
    included: 'Taxele de autostradă sunt mereu incluse, apă la bord și factură pentru fiecare cursă.',
    childSeats: 'Scaune auto și înălțătoare pentru copii la cerere, pentru toate vehiculele: indicați numărul lor în formularul de rezervare.',
    fleet: `Mercedesul nostru Clasa E este condus chiar de responsabilul CDG TRANSFERT VTC. Împreună cu o rețea de șoferi parteneri verificați, dispunem și de ${F.luxe} Clasa S, ${F.van} Clasa V, ${F.business} Clasa E și ${F.eco} Tesla, așa că pentru un grup se pot rezerva mai multe vehicule deodată.`,
    hourly: `Șofer la dispoziție: minimum ${H} ore; ${KM} km incluși pentru fiecare oră rezervată (de exemplu ${5 * KM} km pentru 5 ore), indiferent de categorie; peste această limită, la cerere.`,
    ratesNote: `Tarife fixe, taxe de autostradă incluse, confirmate înainte de cursă · ${AH} oră de așteptare inclusă la aeroport, ${OM} min în rest`,
  },
}

// Liste affichée sur les pages services (ordre de lecture)
export const conditionsList = (lang) => {
  const c = CONDITIONS[lang]
  return [c.tracking, c.waiting, c.noShow, c.cancel, c.payment, c.vat, c.included, c.childSeats, c.fleet]
}
