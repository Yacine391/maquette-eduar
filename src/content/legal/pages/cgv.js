// ── Conditions générales de vente (transport VTC) — 4 langues, le
// français fait foi. Règles confirmées par le client uniquement (voir
// CLAUDE.md « Official client information ») ; tarifs : constants/rates.js.
// Médiateur de la consommation : à ajouter dès l'adhésion (TODO légal, CLAUDE.md).
// Liens : [texte](url).
// ────────────────────────────────────────────────────────────────────
import { BUSINESS, LEGAL_ENTITY as E } from '../../../constants/business.js'
import { rateTable, HOURLY, WAITING, PAYMENT } from '../../../constants/rates.js'
import { pagePath } from '../../../routes.js'

// Tableau des tarifs de l'accueil, dans la langue de la page
const homeRates = (lang) => `${pagePath(lang, 'home')}#rates`

const H = rateTable.find(r => r.unit === 'hour')
const { minHours: MIN, kmPerHour: KM } = HOURLY
const { airportHours: AH, otherMinutes: OM, noShowMinutes: NS } = WAITING
const { vatRate: VAT, depositRate: DEP } = PAYMENT

export default {
  i18n: {
    fr: {
      h1: 'Conditions générales de vente',
      intro: [
        `Les présentes conditions générales de vente (CGV) s’appliquent aux prestations de transport de personnes par voiture de transport avec chauffeur (VTC) proposées par ${BUSINESS.name}, ${E.form.fr}, SIREN ${E.siren}, siège : ${E.address} (voir les [mentions légales](${pagePath('fr', 'mentions-legales')})). Toute réservation implique leur acceptation.`,
      ],
      sections: [
        { h2: '1. Réservation préalable obligatoire', paras: [
          'Conformément au Code des transports, une voiture de transport avec chauffeur ne peut prendre en charge un client que sur réservation préalable : aucune course n’est effectuée sans réservation.',
          'La réservation peut être demandée par le formulaire du site, par téléphone, par WhatsApp ou par e-mail. L’envoi du formulaire constitue une demande de réservation : la réservation n’est ferme qu’après sa confirmation par téléphone ou WhatsApp, qui précise le prix, et le paiement de l’acompte prévu à l’article 7. Aucune réservation n’est confirmée sans acompte. Le client fournit des informations exactes (adresses, horaires, numéro de vol ou de train, nombre de passagers et de bagages, animal, fauteuil roulant pliant, mineur voyageant sans ses parents) ; il est responsable des conséquences d’une information erronée.',
        ] },
        { h2: '2. Prix', paras: [
          `Le prix de la course est fixe : il est confirmé au client avant la course. Les tarifs affichés sur le site, dans le [tableau des tarifs](${homeRates('fr')}), sont indicatifs jusqu’à cette confirmation. Les trajets qui ne figurent pas dans le tableau sont établis sur devis.`,
          `Tous les prix sont indiqués TTC (toutes taxes comprises), TVA ${VAT} % incluse. Les péages sont toujours inclus dans le prix. Le prix TTC est indiqué avant la course.`,
        ] },
        { h2: '3. Suivi des arrivées et temps d’attente', paras: [
          'Les vols et les trains des clients sont suivis en temps réel : un retard de vol ou de train n’est jamais facturé, même de 4 ou 5 heures.',
          `Aéroports : l’attente est incluse jusqu’à ${AH} h après l’atterrissage du vol.`,
          `Hôtel, domicile ou gare : l’attente est incluse jusqu’à ${OM} minutes après l’heure de prise en charge prévue.`,
          `Au-delà du temps d’attente inclus (bagages, formalités…), l’attente est facturée au tarif horaire de la catégorie du véhicule (tarif de mise à disposition) : ${H.business} € de l’heure en Mercedes Classe E, ${H.luxe} € en Mercedes Classe S, ${H.van} € en Mercedes Classe V et ${H.eco} € en Tesla.`,
        ] },
        { h2: '4. Annulation et modification', list: [
          'Annulation gratuite jusqu’à 24 h avant l’heure de prise en charge : les sommes versées (acompte ou paiement total) sont remboursées à 100 %.',
          'Annulation à moins de 24 h de la prise en charge : aucun remboursement, la course est due à 100 %, y compris lorsque le prix a été payé en totalité à l’avance.',
          `Client absent au rendez-vous convenu (« no-show ») : sans nouvelles du client ${NS} minutes après l’heure prévue, la course est facturée à 100 %. Si le client répond et demande au chauffeur d’attendre, l’attente est facturée comme une mise à disposition, au tarif horaire de la catégorie du véhicule.`,
          'Toute demande de modification (horaire, adresse, véhicule) est à adresser au plus tôt par téléphone ou WhatsApp ; elle est acceptée sous réserve de disponibilité et peut modifier le prix, qui est alors confirmé à nouveau.',
        ], after: [
          'Si la course ne peut être assurée du fait de CDG TRANSFERT VTC, le client en est informé dès que possible ; la course annulée n’est pas facturée et les sommes versées sont remboursées.',
          'Les contrats de transport de passagers sont exclus du droit de rétractation applicable aux contrats conclus à distance (article L221-2 du Code de la consommation) : les règles d’annulation ci-dessus s’appliquent.',
        ] },
        { h2: '5. Véhicules, passagers, bagages et enfants', paras: [
          'Capacités maximales : Mercedes Classe E et Classe S, 3 passagers, 2 grandes valises et 2 petites ; Mercedes Classe V, 6 passagers et 6 valises ; Tesla, 4 passagers et 4 valises. Au-delà, plusieurs véhicules peuvent être réservés ensemble, grâce au réseau de chauffeurs partenaires vérifiés.',
          'Les sièges auto et rehausseurs sont fournis sur demande pour tous les véhicules : leur nombre est à indiquer lors de la réservation, avec l’âge des enfants. Le port de la ceinture de sécurité est obligatoire pour tous les passagers.',
          'De l’eau est à la disposition des passagers à bord.',
          'Animaux : acceptés sur demande, à préciser obligatoirement lors de la réservation (espèce, cage ou panier de transport). Le chauffeur peut demander que l’animal voyage en cage ou en panier. Les chiens guides et chiens d’assistance sont toujours acceptés, conformément à la loi ; ils sont aussi à indiquer lors de la réservation afin que le chauffeur soit prévenu.',
          'Fauteuil roulant : un fauteuil roulant pliant est accepté dans le coffre, à préciser obligatoirement lors de la réservation ; il réduit la place disponible pour les bagages (il occupe le coffre d’une berline ou d’une Tesla ; dans la Mercedes Classe V, il prend la place d’une valise). Le transport d’une personne restant assise dans son fauteuil est impossible, les véhicules n’étant pas aménagés à cet effet.',
          'Mineurs : un mineur peut voyager sans ses parents à partir de 12 ans uniquement, avec une autorisation écrite de ceux-ci, présentée à la prise en charge, et avec l’accord préalable du chauffeur donné lors de la confirmation. En dessous de 12 ans, l’enfant doit être accompagné d’un adulte : le chauffeur refuse de prendre en charge seul un enfant de moins de 12 ans.',
        ] },
        { h2: '6. Mise à disposition (à l’heure)', paras: [
          `La mise à disposition d’un chauffeur et de son véhicule est facturée à l’heure, selon la catégorie : ${H.business} € de l’heure en Mercedes Classe E, ${H.van} € en Mercedes Classe V, ${H.luxe} € en Mercedes Classe S et ${H.eco} € en Tesla. Durée minimale : ${MIN} heures. ${KM} km sont inclus par heure réservée, quelle que soit la catégorie (par exemple ${5 * KM} km pour 5 heures) ; au-delà, le kilométrage supplémentaire est établi sur devis.`,
        ] },
        { h2: '7. Paiement et facture', paras: [
          `Acompte : une réservation n’est confirmée qu’après le paiement d’un acompte d’au moins ${DEP} % du prix TTC de la course. L’acompte est réglé par virement bancaire ou par un lien de paiement envoyé par le chauffeur après la validation de la demande. Aucune réservation n’est confirmée sans acompte.`,
          'Solde : le solde est réglé à bord, en espèces ou par carte bancaire, à l’issue de la course. Le client peut aussi payer la totalité du prix à l’avance.',
          'Le formulaire du site sert uniquement à envoyer une demande de réservation : aucune donnée de paiement n’y est saisie.',
          'Une facture est remise pour chaque course ; elle mentionne le prix TTC et la TVA.',
        ] },
        { h2: '8. Responsabilité et assurance', paras: [
          `${BUSINESS.name} exécute la course avec soin et dans le respect du Code de la route ; les durées de trajet indiquées sur le site sont des estimations qui dépendent de la circulation. La société dispose d’une assurance responsabilité civile professionnelle et d’une protection juridique.`,
          'Le client est responsable des dommages qu’il cause au véhicule ; les objets laissés dans le véhicule restent sous sa responsabilité.',
        ] },
        { h2: '9. Réclamations', paras: [
          `Toute réclamation est à adresser par e-mail à ${BUSINESS.email} ou par téléphone au ${BUSINESS.phoneDisplay}, en précisant la date et le trajet de la course.`,
        ] },
        { h2: '10. Données personnelles', paras: [
          `Les données communiquées pour la réservation sont traitées conformément à la [politique de confidentialité](${pagePath('fr', 'confidentialite')}).`,
        ] },
        { h2: '11. Droit applicable et litiges', paras: [
          'Les présentes CGV sont soumises au droit français. En cas de litige, une solution amiable est recherchée en priorité. À défaut, le client consommateur peut saisir la juridiction compétente selon les règles du Code de procédure civile et du Code de la consommation ; pour un client professionnel, les tribunaux de Paris sont compétents.',
        ] },
      ],
    },
    en: {
      h1: 'Terms and conditions of sale',
      intro: [
        `These terms and conditions of sale apply to the passenger transport services by private hire vehicle with chauffeur (VTC) provided by ${BUSINESS.name}, ${E.form.en}, SIREN ${E.siren}, registered office: ${E.address} (see the [legal notice](${pagePath('en', 'mentions-legales')})). Any booking implies their acceptance.`,
      ],
      sections: [
        { h2: '1. Prior booking required', paras: [
          'Under the French Transport Code, a VTC may only pick up a customer who has booked in advance: no ride is carried out without a booking.',
          'A booking can be requested through the website form, by phone, WhatsApp or e-mail. Sending the form is a booking request: the booking is only firm once confirmed by phone or WhatsApp, with the price, and once the deposit set out in article 7 is paid. No booking is confirmed without a deposit. The customer provides accurate information (addresses, times, flight or train number, number of passengers and bags, animal, folding wheelchair, minor travelling without their parents) and is responsible for the consequences of incorrect information.',
        ] },
        { h2: '2. Price', paras: [
          `The fare is fixed: it is confirmed to the customer before the ride. The fares shown on the website, in the [price list](${homeRates('en')}), are indicative until that confirmation. Trips not listed are quoted on request.`,
          `All prices include VAT at ${VAT}%. Tolls are always included. The price including VAT is given before the ride.`,
        ] },
        { h2: '3. Arrival tracking and waiting time', paras: [
          'Customers’ flights and trains are tracked in real time: a flight or train delay is never charged, even one of 4 or 5 hours.',
          `Airports: waiting time is included for up to ${AH} hour after the flight lands.`,
          `Hotel, home or station: waiting time is included for up to ${OM} minutes after the scheduled pick-up time.`,
          `Beyond the included waiting time (baggage, formalities…), waiting is charged at the hourly rate of the vehicle category (chauffeur-by-the-hour rate): €${H.business} per hour in a Mercedes E-Class, €${H.luxe} in a Mercedes S-Class, €${H.van} in a Mercedes V-Class and €${H.eco} in a Tesla.`,
        ] },
        { h2: '4. Cancellation and changes', list: [
          'Free cancellation up to 24 hours before the pick-up time: the amounts paid (deposit or full payment) are refunded in full.',
          'Cancellation less than 24 hours before pick-up: no refund, the full fare (100%) is due, including when the price was paid in full in advance.',
          `Customer absent at the agreed meeting point (“no-show”): if there is no news from the customer ${NS} minutes after the scheduled time, the full fare (100%) is charged. If the customer answers and asks the chauffeur to wait, the waiting time is charged as chauffeur-by-the-hour, at the hourly rate of the vehicle category.`,
          'Any change request (time, address, vehicle) should be made as early as possible by phone or WhatsApp; it is accepted subject to availability and may change the price, which is then confirmed again.',
        ], after: [
          'If the ride cannot be performed because of CDG TRANSFERT VTC, the customer is informed as soon as possible and the cancelled ride is not charged and the amounts paid are refunded.',
          'Passenger transport contracts are excluded from the right of withdrawal applying to distance contracts (article L221-2 of the French Consumer Code): the cancellation rules above apply.',
        ] },
        { h2: '5. Vehicles, passengers, luggage and children', paras: [
          'Maximum capacities: Mercedes E-Class and S-Class, 3 passengers, 2 large and 2 small suitcases; Mercedes V-Class, 6 passengers and 6 suitcases; Tesla, 4 passengers and 4 suitcases. Beyond that, several vehicles can be booked together through the network of vetted partner chauffeurs.',
          'Child seats and boosters are provided on request for every vehicle: state how many when booking, with the children’s ages. Seat belts are compulsory for all passengers.',
          'Water is available for passengers on board.',
          'Animals: accepted on request, to be stated when booking (species, cage or pet carrier). The chauffeur may ask for the animal to travel in a cage or carrier. Guide dogs and assistance dogs are always accepted, as required by law; they must also be stated when booking so that the chauffeur is informed.',
          'Wheelchair: a folding wheelchair is accepted in the boot, to be stated when booking; it reduces the room available for luggage (it fills the boot of a saloon or a Tesla; in the Mercedes V-Class, it takes the space of one suitcase). Carrying a person who stays seated in their wheelchair is not possible, as the vehicles are not adapted for this.',
          'Minors: a minor may travel without their parents only from the age of 12, with their written permission, shown at pick-up, and with the chauffeur’s prior agreement given when the booking is confirmed. Under 12, the child must travel with an adult: the chauffeur refuses to carry a child under 12 alone.',
        ] },
        { h2: '6. Chauffeur by the hour', paras: [
          `Hiring a chauffeur and vehicle is charged by the hour, according to the category: €${H.business} per hour in a Mercedes E-Class, €${H.van} in a Mercedes V-Class, €${H.luxe} in a Mercedes S-Class and €${H.eco} in a Tesla. Minimum duration: ${MIN} hours. ${KM} km are included per hour booked, whatever the category (e.g. ${5 * KM} km for 5 hours); any extra mileage is quoted on request.`,
        ] },
        { h2: '7. Payment and invoice', paras: [
          `Deposit: a booking is only confirmed once a deposit of at least ${DEP}% of the fare (including VAT) is paid. The deposit is paid by bank transfer or through a payment link sent by the chauffeur once the request is validated. No booking is confirmed without a deposit.`,
          'Balance: the balance is paid on board, in cash or by card, at the end of the ride. The customer may also pay the full fare in advance.',
          'The website form is only used to send a booking request: no payment details are entered on it.',
          'An invoice is provided for every ride, showing the price including VAT and the VAT amount.',
        ] },
        { h2: '8. Liability and insurance', paras: [
          `${BUSINESS.name} performs the ride with care and in compliance with the Highway Code; travel times shown on the website are estimates depending on traffic. The company holds professional liability insurance and legal protection insurance.`,
          'The customer is liable for any damage they cause to the vehicle; items left in the vehicle remain their responsibility.',
        ] },
        { h2: '9. Complaints', paras: [
          `Any complaint should be sent by e-mail to ${BUSINESS.email} or by phone to ${BUSINESS.phoneDisplay}, stating the date and route of the ride.`,
        ] },
        { h2: '10. Personal data', paras: [
          `Data provided for the booking is processed in accordance with the [privacy policy](${pagePath('en', 'confidentialite')}).`,
        ] },
        { h2: '11. Governing law and disputes', paras: [
          'These terms are governed by French law. In the event of a dispute, an amicable solution is sought first. Failing that, a consumer customer may refer the matter to the competent court under the French Code of Civil Procedure and Consumer Code; for a business customer, the courts of Paris have jurisdiction.',
        ] },
      ],
    },
    ru: {
      h1: 'Общие условия продажи',
      intro: [
        `Настоящие общие условия продажи применяются к услугам перевозки пассажиров на автомобиле с водителем (VTC), предоставляемым ${BUSINESS.name}, ${E.form.ru}, SIREN ${E.siren}, юридический адрес: ${E.address} (см. [правовую информацию](${pagePath('ru', 'mentions-legales')})). Любое бронирование означает их принятие.`,
      ],
      sections: [
        { h2: '1. Обязательное предварительное бронирование', paras: [
          'Согласно Транспортному кодексу Франции, автомобиль VTC может забрать клиента только по предварительному бронированию: поездки без брони не выполняются.',
          'Бронирование можно запросить через форму на сайте, по телефону, в WhatsApp или по e-mail. Отправка формы — это заявка: бронирование становится твёрдым только после подтверждения по телефону или в WhatsApp с указанием цены и после внесения предоплаты, предусмотренной статьёй 7. Без предоплаты бронирование не подтверждается. Клиент предоставляет точные сведения (адреса, время, номер рейса или поезда, число пассажиров и багажа, животное, складное инвалидное кресло, несовершеннолетний без родителей) и отвечает за последствия неверной информации.',
        ] },
        { h2: '2. Цена', paras: [
          `Цена поездки фиксированная и подтверждается клиенту до поездки. Тарифы на сайте, в [таблице тарифов](${homeRates('ru')}), являются ориентировочными до этого подтверждения. Маршруты вне таблицы рассчитываются по запросу.`,
          `Все цены указаны с учётом НДС ${VAT} %. Платные дороги всегда включены. Цена с НДС сообщается до поездки.`,
        ] },
        { h2: '3. Отслеживание прибытия и ожидание', paras: [
          'Рейсы и поезда клиентов отслеживаются в реальном времени: задержка рейса или поезда никогда не оплачивается, даже на 4–5 часов.',
          `Аэропорты: ожидание включено в течение ${AH} часа после посадки самолёта.`,
          `Отель, дом или вокзал: ожидание включено в течение ${OM} минут после назначенного времени подачи.`,
          `Сверх включённого времени (багаж, формальности…) ожидание оплачивается по почасовому тарифу категории автомобиля (тариф «водитель на час»): ${H.business} € в час за Mercedes E-класса, ${H.luxe} € за Mercedes S-класса, ${H.van} € за Mercedes V-класса и ${H.eco} € за Tesla.`,
        ] },
        { h2: '4. Отмена и изменение', list: [
          'Бесплатная отмена не позднее чем за 24 часа до времени подачи: внесённые суммы (предоплата или полная оплата) возвращаются полностью.',
          'Отмена менее чем за 24 часа: возврата нет, поездка оплачивается полностью (100 %), в том числе если цена была оплачена заранее целиком.',
          `Клиент не явился в условленное место (no-show): если через ${NS} минут после назначенного времени от клиента нет известий, поездка оплачивается полностью (100 %). Если клиент отвечает и просит водителя подождать, ожидание оплачивается как аренда водителя, по почасовому тарифу категории автомобиля.`,
          'Любой запрос на изменение (время, адрес, автомобиль) направляйте как можно раньше по телефону или в WhatsApp; он принимается при наличии возможности и может изменить цену, которая подтверждается заново.',
        ], after: [
          'Если поездка не может быть выполнена по вине CDG TRANSFERT VTC, клиент уведомляется как можно скорее, а отменённая поездка не оплачивается и внесённые суммы возвращаются.',
          'Договоры перевозки пассажиров исключены из права отказа, применяемого к дистанционным договорам (статья L221-2 Кодекса потребителя Франции): действуют правила отмены, указанные выше.',
        ] },
        { h2: '5. Автомобили, пассажиры, багаж и дети', paras: [
          'Максимальная вместимость: Mercedes E-класса и S-класса — 3 пассажира, 2 больших и 2 маленьких чемодана; Mercedes V-класса — 6 пассажиров и 6 чемоданов; Tesla — 4 пассажира и 4 чемодана. Сверх этого можно заказать несколько автомобилей благодаря сети проверенных водителей-партнёров.',
          'Детские автокресла и бустеры предоставляются по запросу для всех автомобилей: укажите их количество при бронировании вместе с возрастом детей. Ремень безопасности обязателен для всех пассажиров.',
          'В салоне для пассажиров есть вода.',
          'Животные: по запросу, обязательно укажите при бронировании (вид, клетка или переноска). Водитель может попросить перевозить животное в клетке или переноске. Собаки-поводыри и собаки-помощники принимаются всегда в соответствии с законом; их также нужно указать при бронировании, чтобы водитель был предупреждён.',
          'Инвалидное кресло: складное кресло принимается в багажник, обязательно укажите его при бронировании; места для багажа становится меньше (в седане или Tesla оно занимает весь багажник; в Mercedes V-класса — место одного чемодана). Перевозка человека, остающегося в кресле, невозможна: автомобили для этого не оборудованы.',
          'Несовершеннолетние: несовершеннолетний может ехать без родителей только с 12 лет, с их письменным разрешением, предъявленным при посадке, и с предварительного согласия водителя при подтверждении. Детей младше 12 лет должен сопровождать взрослый: водитель не берёт ребёнка младше 12 лет одного.',
        ] },
        { h2: '6. Водитель на час', paras: [
          `Аренда водителя с автомобилем оплачивается по часам в зависимости от категории: ${H.business} € в час за Mercedes E-класса, ${H.van} € за Mercedes V-класса, ${H.luxe} € за Mercedes S-класса и ${H.eco} € за Tesla. Минимальная продолжительность: ${MIN} часа. За каждый забронированный час включено ${KM} км для любой категории (например, ${5 * KM} км за 5 часов); дополнительный пробег рассчитывается по запросу.`,
        ] },
        { h2: '7. Оплата и счёт', paras: [
          `Предоплата: бронирование подтверждается только после внесения предоплаты не менее ${DEP} % от цены поездки с НДС. Предоплата вносится банковским переводом или по ссылке на оплату, которую водитель отправляет после согласования заявки. Без предоплаты бронирование не подтверждается.`,
          'Остаток: остаток оплачивается в машине наличными или банковской картой по окончании поездки. Клиент также может оплатить всю сумму заранее.',
          'Форма на сайте служит только для отправки заявки на бронирование: платёжные данные в ней не вводятся.',
          'На каждую поездку выдаётся счёт с указанием цены с НДС и суммы НДС.',
        ] },
        { h2: '8. Ответственность и страхование', paras: [
          `${BUSINESS.name} выполняет поездку добросовестно и с соблюдением Правил дорожного движения; время в пути на сайте — оценка, зависящая от трафика. Компания имеет страхование профессиональной гражданской ответственности и страхование правовой защиты.`,
          'Клиент несёт ответственность за ущерб, причинённый им автомобилю; оставленные в автомобиле вещи остаются под его ответственностью.',
        ] },
        { h2: '9. Претензии', paras: [
          `Претензии направляйте по e-mail ${BUSINESS.email} или по телефону ${BUSINESS.phoneDisplay}, указав дату и маршрут поездки.`,
        ] },
        { h2: '10. Персональные данные', paras: [
          `Данные для бронирования обрабатываются в соответствии с [политикой конфиденциальности](${pagePath('ru', 'confidentialite')}).`,
        ] },
        { h2: '11. Применимое право и споры', paras: [
          'Настоящие условия регулируются правом Франции. В случае спора в первую очередь ищется мирное решение. В противном случае клиент-потребитель может обратиться в компетентный суд согласно Гражданскому процессуальному кодексу и Кодексу потребителя Франции; для клиента-профессионала компетентны суды Парижа.',
        ] },
      ],
    },
    ro: {
      h1: 'Condiții generale de vânzare',
      intro: [
        `Prezentele condiții generale de vânzare se aplică serviciilor de transport de persoane cu vehicul cu șofer (VTC) oferite de ${BUSINESS.name}, ${E.form.ro}, SIREN ${E.siren}, sediu: ${E.address} (vedeți [mențiunile legale](${pagePath('ro', 'mentions-legales')})). Orice rezervare implică acceptarea lor.`,
      ],
      sections: [
        { h2: '1. Rezervare prealabilă obligatorie', paras: [
          'Conform Codului transporturilor din Franța, un vehicul VTC poate prelua un client doar pe baza unei rezervări prealabile: nicio cursă nu se efectuează fără rezervare.',
          'Rezervarea poate fi cerută prin formularul site-ului, prin telefon, WhatsApp sau e-mail. Trimiterea formularului este o cerere de rezervare: rezervarea devine fermă doar după confirmarea prin telefon sau WhatsApp, care precizează prețul, și după plata avansului prevăzut la articolul 7. Nicio rezervare nu este confirmată fără avans. Clientul furnizează informații exacte (adrese, ore, numărul zborului sau al trenului, numărul de pasageri și de bagaje, animal, scaun cu rotile pliabil, minor care călătorește fără părinți) și răspunde de consecințele unor informații greșite.',
        ] },
        { h2: '2. Preț', paras: [
          `Prețul cursei este fix și îi este confirmat clientului înainte de cursă. Tarifele afișate pe site, în [tabelul de tarife](${homeRates('ro')}), sunt orientative până la această confirmare. Traseele care nu figurează în tabel se stabilesc la cerere.`,
          `Toate prețurile includ TVA de ${VAT} %. Taxele de autostradă sunt mereu incluse. Prețul cu TVA inclus este comunicat înainte de cursă.`,
        ] },
        { h2: '3. Urmărirea sosirilor și timpul de așteptare', paras: [
          'Zborurile și trenurile clienților sunt urmărite în timp real: o întârziere a zborului sau a trenului nu este niciodată facturată, chiar și de 4 sau 5 ore.',
          `Aeroporturi: așteptarea este inclusă până la ${AH} oră după aterizarea zborului.`,
          `Hotel, domiciliu sau gară: așteptarea este inclusă până la ${OM} de minute după ora de preluare programată.`,
          `Peste timpul de așteptare inclus (bagaje, formalități…), așteptarea se facturează la tariful orar al categoriei vehiculului (tariful „șofer la dispoziție”): ${H.business} € pe oră cu Mercedes Clasa E, ${H.luxe} € cu Mercedes Clasa S, ${H.van} € cu Mercedes Clasa V și ${H.eco} € cu Tesla.`,
        ] },
        { h2: '4. Anulare și modificare', list: [
          'Anulare gratuită cu până la 24 de ore înainte de ora preluării: sumele plătite (avans sau plată integrală) se rambursează 100 %.',
          'Anulare cu mai puțin de 24 de ore înainte de preluare: nicio rambursare, cursa este datorată integral (100 %), inclusiv atunci când prețul a fost plătit integral în avans.',
          `Client absent la locul convenit („no-show”): dacă nu există vești de la client la ${NS} de minute după ora programată, cursa se facturează integral (100 %). Dacă clientul răspunde și cere șoferului să aștepte, așteptarea se facturează ca „șofer la dispoziție”, la tariful orar al categoriei vehiculului.`,
          'Orice cerere de modificare (oră, adresă, vehicul) se transmite cât mai devreme prin telefon sau WhatsApp; este acceptată în limita disponibilității și poate modifica prețul, care este atunci confirmat din nou.',
        ], after: [
          'Dacă cursa nu poate fi efectuată din cauza CDG TRANSFERT VTC, clientul este informat cât mai repede, iar cursa anulată nu se facturează, iar sumele plătite sunt rambursate.',
          'Contractele de transport de pasageri sunt excluse de la dreptul de retragere aplicabil contractelor la distanță (articolul L221-2 din Codul consumului din Franța): se aplică regulile de anulare de mai sus.',
        ] },
        { h2: '5. Vehicule, pasageri, bagaje și copii', paras: [
          'Capacități maxime: Mercedes Clasa E și Clasa S, 3 pasageri, 2 valize mari și 2 mici; Mercedes Clasa V, 6 pasageri și 6 valize; Tesla, 4 pasageri și 4 valize. Peste aceste limite se pot rezerva mai multe vehicule deodată, prin rețeaua de șoferi parteneri verificați.',
          'Scaunele auto și înălțătoarele sunt oferite la cerere pentru toate vehiculele: indicați numărul lor la rezervare, împreună cu vârsta copiilor. Centura de siguranță este obligatorie pentru toți pasagerii.',
          'La bord, pasagerii au apă la dispoziție.',
          'Animale: acceptate la cerere, de precizat obligatoriu la rezervare (specie, cușcă sau cutie de transport). Șoferul poate cere ca animalul să călătorească în cușcă sau cutie. Câinii ghid și câinii de asistență sunt acceptați întotdeauna, conform legii; trebuie indicați și ei la rezervare, pentru ca șoferul să fie informat.',
          'Scaun cu rotile: un scaun cu rotile pliabil este acceptat în portbagaj, de precizat obligatoriu la rezervare; reduce locul disponibil pentru bagaje (ocupă portbagajul unei berline sau al unei Tesla; în Mercedes Clasa V ocupă locul unei valize). Transportul unei persoane care rămâne în scaunul cu rotile este imposibil, vehiculele nefiind adaptate.',
          'Minori: un minor poate călători fără părinți doar de la 12 ani, cu autorizația scrisă a acestora, prezentată la preluare, și cu acordul prealabil al șoferului dat la confirmare. Sub 12 ani, copilul trebuie însoțit de un adult: șoferul refuză să preia singur un copil sub 12 ani.',
        ] },
        { h2: '6. Șofer la dispoziție (cu ora)', paras: [
          `Punerea la dispoziție a unui șofer și a vehiculului se facturează cu ora, în funcție de categorie: ${H.business} € pe oră cu Mercedes Clasa E, ${H.van} € cu Mercedes Clasa V, ${H.luxe} € cu Mercedes Clasa S și ${H.eco} € cu Tesla. Durata minimă: ${MIN} ore. Pentru fiecare oră rezervată sunt incluși ${KM} km, indiferent de categorie (de exemplu ${5 * KM} km pentru 5 ore); kilometrii suplimentari se stabilesc la cerere.`,
        ] },
        { h2: '7. Plată și factură', paras: [
          `Avans: o rezervare este confirmată doar după plata unui avans de cel puțin ${DEP} % din prețul cursei cu TVA inclus. Avansul se plătește prin transfer bancar sau printr-un link de plată trimis de șofer după validarea cererii. Nicio rezervare nu este confirmată fără avans.`,
          'Restul de plată: restul se achită la bord, în numerar sau cu cardul bancar, la finalul cursei. Clientul poate plăti și prețul integral în avans.',
          'Formularul site-ului servește doar la trimiterea unei cereri de rezervare: în el nu se introduc date de plată.',
          'Pentru fiecare cursă se emite o factură, cu prețul cu TVA inclus și valoarea TVA.',
        ] },
        { h2: '8. Răspundere și asigurare', paras: [
          `${BUSINESS.name} efectuează cursa cu grijă și cu respectarea Codului rutier; duratele de drum afișate pe site sunt estimări care depind de trafic. Societatea are o asigurare de răspundere civilă profesională și o asigurare de protecție juridică.`,
          'Clientul răspunde de daunele pe care le provoacă vehiculului; obiectele lăsate în vehicul rămân în responsabilitatea sa.',
        ] },
        { h2: '9. Reclamații', paras: [
          `Orice reclamație se trimite prin e-mail la ${BUSINESS.email} sau prin telefon la ${BUSINESS.phoneDisplay}, precizând data și traseul cursei.`,
        ] },
        { h2: '10. Date personale', paras: [
          `Datele comunicate pentru rezervare sunt prelucrate conform [politicii de confidențialitate](${pagePath('ro', 'confidentialite')}).`,
        ] },
        { h2: '11. Legea aplicabilă și litigii', paras: [
          'Prezentele condiții sunt guvernate de legea franceză. În caz de litigiu, se caută mai întâi o soluție amiabilă. În lipsa acesteia, clientul consumator poate sesiza instanța competentă conform Codului de procedură civilă și Codului consumului din Franța; pentru un client profesionist, competente sunt instanțele din Paris.',
        ] },
      ],
    },
  },
}
