// ── Page service : van 6 places avec chauffeur (Mercedes Classe V) ───
// Contenu unique par langue. Prix : colonne « van » du tableau des tarifs
// (lignes aéroports, Paris, Beauvais), mention « tarif indicatif ».
// 6 passagers et 6 bagages maximum (src/constants/vehicles.js) ; 7 ou 8
// passagers : plusieurs véhicules sur demande. Ancienne adresse
// /van-7-places-paris : redirection 308 (vercel.json).
// ────────────────────────────────────────────────────────────────────

export default {
  i18n: {
    fr: {
      h1: 'Van 6 places avec chauffeur à Paris : le Mercedes Classe V pour 6 passagers',
      brief: 'Un van Mercedes Classe V avec chauffeur, pour 6 passagers et 6 valises maximum, coûte 130 € TTC entre Paris et CDG ou Orly, 250 € pour Beauvais et 80 € dans Paris, péages inclus. Comptez 30 min à 1 h 30 pour CDG et 20 min à 1 h 15 pour Orly. L’attente est incluse pendant 1 h après l’atterrissage, 20 min ailleurs.',
      intro: [
        'Vous voyagez en famille, entre amis ou en équipe ? Le van Mercedes Classe V de CDG TRANSFERT VTC accueille jusqu’à 6 passagers et 6 bagages. Tout le groupe voyage ensemble, dans un seul véhicule, entre Paris, l’Île-de-France et les aéroports de Roissy-Charles-de-Gaulle, d’Orly et de Beauvais.',
        'Le service est disponible 24 heures sur 24 et 7 jours sur 7. Vous réservez en ligne en choisissant la catégorie Van, vous voyez immédiatement une estimation du prix, puis votre course est confirmée par téléphone ou par WhatsApp.',
      ],
      sections: [
        { h2: 'Tarifs du van 6 places avec chauffeur', rates: true, paras: [
          'Les tarifs ci-dessous sont ceux de la colonne Van de notre grille : ils s’appliquent au véhicule entier, quel que soit le nombre de passagers jusqu’à 6. Ils sont indicatifs et vous sont confirmés avant la course.',
          'Pour un trajet qui ne figure pas dans ce tableau (Disneyland Paris, Versailles, une autre ville d’Île-de-France ou un trajet de longue distance), le prix est établi sur devis.',
        ] },
        { h2: 'Capacité : 6 passagers et 6 valises', paras: [
          'Le Mercedes Classe V accueille jusqu’à 6 passagers à l’arrière et jusqu’à 6 valises. C’est la solution la plus simple dès que votre groupe dépasse la capacité d’une berline (3 passagers, 2 grandes valises et 2 petites en Mercedes Classe E ou Classe S ; 4 passagers et 4 valises en Tesla).',
          'Un seul van évite de réserver deux voitures et permet à tout le groupe d’arriver en même temps. Pour un groupe plus nombreux, plusieurs vans ou berlines peuvent être réservés ensemble : avec notre réseau de chauffeurs partenaires vérifiés, nous disposons de 4 Classe V. Si vous transportez des bagages volumineux, comme des poussettes ou des sacs de sport, signalez-le lors de la confirmation de votre course.',
        ], list: [
          'Familles avec enfants, poussettes et valises.',
          'Groupes d’amis en voyage à Paris.',
          'Équipes et délégations en déplacement professionnel.',
          'Invités d’un événement à conduire ensemble d’un lieu à l’autre.',
        ] },
        { h2: 'Temps de trajet indicatifs en van depuis Paris', paras: [
          'Le van emprunte les mêmes itinéraires qu’une berline. La durée dépend surtout de l’heure et de la circulation :',
        ], timesHead: 'trip', times: [
          ['Paris centre ↔ aéroport Roissy-CDG', '30 min à 1 h 30'],
          ['Paris centre ↔ aéroport d’Orly', '20 min à 1 h 15'],
          ['Paris centre ↔ aéroport de Beauvais', '1 h à 2 h 15'],
          ['Paris centre ↔ Disneyland Paris', '40 min à 1 h 15'],
        ] },
        { h2: 'Où retrouver votre chauffeur', paras: [
          'À l’aéroport, à la gare, devant votre hôtel ou à votre domicile : le chauffeur vous prend en charge à l’adresse indiquée dans le formulaire. Lors de la confirmation de votre course, précisez votre numéro de vol ou de train si vous arrivez en avion ou en train ; le lieu exact de rendez-vous vous est confirmé par téléphone ou WhatsApp avant la course.',
        ], list: [
          'Gardez votre téléphone allumé à l’arrivée pour rester joignable.',
          'Regroupez les passagers et les bagages au même endroit pour faciliter le chargement.',
          'Si vos horaires changent, prévenez-nous par téléphone ou WhatsApp.',
        ] },
        { h2: 'Ce qui est inclus dans votre réservation de van', list: [
          'Le trajet direct entre l’adresse de prise en charge et la destination indiquées à la réservation.',
          'Le van Mercedes Classe V avec son chauffeur.',
          'Le prix confirmé avant la course, selon le tableau des tarifs.',
          'Jusqu’à 6 passagers et 6 valises.',
          'Les péages, l’eau à bord, la facture et jusqu’à 1 h d’attente après l’atterrissage à l’aéroport (20 min à une gare, un hôtel ou une adresse).',
          'La confirmation de votre course par téléphone ou WhatsApp.',
        ], paras: [
          'Vous envoyez une demande de réservation et le prix vous est confirmé avant le départ. Votre réservation est confirmée après le paiement d’un acompte de 30 % (virement ou lien de paiement envoyé par le chauffeur) ; le solde se règle à bord en espèces ou par carte bancaire. Prix TTC, TVA 10 % incluse. Besoin du van pour plusieurs heures ? Consultez notre service de mise à disposition, facturé 80 € de l’heure en Classe V (minimum 3 h).',
        ] },
      ],
      faq: [
        { q: 'Combien coûte un van 6 places avec chauffeur à Paris ?', a: 'Avec le van Mercedes Classe V : 130 € entre Paris et l’aéroport CDG ou Orly, 80 € pour un trajet dans Paris et 250 € entre Paris et Beauvais. Tarifs indicatifs, confirmés avant la course.' },
        { q: 'Combien de passagers et de bagages peut-on transporter ?', a: 'Jusqu’à 6 passagers et 6 valises dans le van Mercedes Classe V. Au-delà, plusieurs véhicules peuvent être réservés ensemble grâce à notre réseau de chauffeurs partenaires vérifiés.' },
        { q: 'Et si nous sommes 7 ou 8 passagers ?', a: 'Le Mercedes Classe V accueille 6 passagers au maximum. Pour 7 ou 8 passagers, sur demande, nous organisons plusieurs véhicules grâce à notre réseau de chauffeurs partenaires vérifiés.' },
        { q: 'Le van est-il disponible la nuit et tôt le matin ?', a: 'Oui, CDG TRANSFERT VTC est disponible 24 h/24 et 7 j/7, y compris pour les vols très matinaux.' },
        { q: 'Peut-on réserver le van pour aller à Disneyland Paris ?', a: 'Oui, sur devis, car ce trajet ne figure pas dans le tableau des tarifs. Indiquez vos adresses dans le formulaire pour recevoir une proposition.' },
        { q: 'Comment réserver le van ?', a: 'Choisissez la catégorie Van dans le formulaire de réservation de cette page ou appelez le +33 6 65 69 96 78. Votre course est ensuite confirmée par téléphone ou WhatsApp.' },
      ],
    },
    en: {
      h1: '6-seater van with driver in Paris: the Mercedes V-Class for 6 passengers',
      brief: 'A Mercedes V-Class van with driver, for up to 6 passengers and 6 suitcases, costs €130 between Paris and CDG or Orly, €250 to Beauvais and €80 within Paris, VAT and tolls included. Allow 30 min to 1 h 30 for CDG and 20 min to 1 h 15 for Orly. Waiting is included for 1 hour after landing, 20 minutes elsewhere.',
      intro: [
        'Travelling with family, friends or colleagues? The CDG TRANSFERT VTC Mercedes V-Class van takes up to 6 passengers and 6 bags. The whole group travels together, in a single vehicle, between Paris, the Île-de-France region and Roissy-Charles de Gaulle, Orly and Beauvais airports.',
        'The service is available 24 hours a day, 7 days a week. You book online by choosing the Van category, see an instant fare estimate, and your ride is then confirmed by phone or WhatsApp.',
      ],
      sections: [
        { h2: 'Fares for the 6-seater van with driver', rates: true, paras: [
          'The fares below come from the Van column of our price list: they apply to the whole vehicle, whatever the number of passengers up to 6. They are indicative and confirmed before the ride.',
          'For a trip that is not in this table (Disneyland Paris, Versailles, another town in Île-de-France or a long-distance trip), the price is given on quote.',
        ] },
        { h2: 'Capacity: 6 passengers and 6 suitcases', paras: [
          'The Mercedes V-Class seats up to 6 passengers in the back and carries up to 6 suitcases. It is the simplest option as soon as your group exceeds the capacity of a saloon (3 passengers, 2 large and 2 small suitcases in a Mercedes E-Class or S-Class; 4 passengers and 4 suitcases in a Tesla).',
          'A single van means there is no need to book two cars, and the whole group arrives at the same time. For a larger group, several vans or saloons can be booked together: with our network of vetted partner chauffeurs, we have 4 V-Class vans. If you are carrying bulky items such as pushchairs or sports bags, mention it when we confirm your ride.',
        ], list: [
          'Families with children, pushchairs and suitcases.',
          'Groups of friends visiting Paris.',
          'Teams and delegations on business trips.',
          'Event guests to be driven together from one venue to another.',
        ] },
        { h2: 'Indicative travel times by van from Paris', paras: [
          'The van takes the same routes as a saloon. The journey time depends mostly on the hour and the traffic:',
        ], timesHead: 'trip', times: [
          ['Central Paris ↔ Roissy-CDG airport', '30 min to 1 h 30'],
          ['Central Paris ↔ Orly airport', '20 min to 1 h 15'],
          ['Central Paris ↔ Beauvais airport', '1 h to 2 h 15'],
          ['Central Paris ↔ Disneyland Paris', '40 min to 1 h 15'],
        ] },
        { h2: 'Where to meet your driver', paras: [
          'At the airport, the station, in front of your hotel or at your home: the driver picks you up at the address entered in the form. When we confirm your ride, give us your flight or train number if you are arriving by plane or train; the exact meeting point is confirmed by phone or WhatsApp before the ride.',
        ], list: [
          'Keep your phone switched on when you arrive so that you can be reached.',
          'Gather passengers and luggage in one place to make loading easier.',
          'If your times change, let us know by phone or WhatsApp.',
        ] },
        { h2: 'What your van booking includes', list: [
          'The direct trip between the pick-up address and the destination given when booking.',
          'The Mercedes V-Class van with its driver.',
          'The fare confirmed before the ride, based on the price list.',
          'Up to 6 passengers and 6 suitcases.',
          'Tolls, water on board, an invoice and up to 1 hour of waiting after landing at the airport (20 minutes at a station, a hotel or an address).',
          'Confirmation of your ride by phone or WhatsApp.',
        ], paras: [
          'You send a booking request and the fare is confirmed before departure. Your booking is confirmed once a 30% deposit is paid (bank transfer or payment link sent by the chauffeur); the balance is paid on board in cash or by card. Prices include 10% VAT. Need the van for several hours? See our chauffeur-by-the-hour service, charged at €80 per hour for the V-Class (3-hour minimum).',
        ] },
      ],
      faq: [
        { q: 'How much is a 6-seater van with driver in Paris?', a: 'With the Mercedes V-Class van: €130 between Paris and CDG or Orly airport, €80 for a trip within Paris and €250 between Paris and Beauvais. Indicative fares, confirmed before the ride.' },
        { q: 'How many passengers and bags can it carry?', a: 'Up to 6 passengers and 6 suitcases in the Mercedes V-Class van. For larger groups, several vehicles can be booked together through our network of vetted partner chauffeurs.' },
        { q: 'What if we are 7 or 8 passengers?', a: 'The Mercedes V-Class takes 6 passengers at most. For 7 or 8 passengers, on request, we arrange several vehicles through our network of vetted partner chauffeurs.' },
        { q: 'Is the van available at night and early in the morning?', a: 'Yes, CDG TRANSFERT VTC is available 24/7, including for very early flights.' },
        { q: 'Can we book the van to go to Disneyland Paris?', a: 'Yes, on quote, as this trip is not in the price list. Enter your addresses in the form to receive a proposal.' },
        { q: 'How do I book the van?', a: 'Choose the Van category in the booking form on this page or call +33 6 65 69 96 78. Your ride is then confirmed by phone or WhatsApp.' },
      ],
    },
    ru: {
      h1: 'Минивэн на 6 мест с водителем в Париже: Mercedes V-класса для 6 пассажиров',
      brief: 'Минивэн Mercedes V-класса с водителем, максимум 6 пассажиров и 6 чемоданов, стоит 130 € между Парижем и CDG или Орли, 250 € до Бове и 80 € по Парижу, с НДС и платными дорогами. Время в пути — от 30 мин до 1 ч 30 мин до CDG и от 20 мин до 1 ч 15 мин до Орли. Ожидание включено: 1 час после посадки в аэропорту, 20 минут в других местах.',
      intro: [
        'Путешествуете с семьёй, друзьями или коллегами? В минивэне Mercedes V-класса от CDG TRANSFERT VTC до 6 пассажиров и 6 мест багажа. Вся группа едет вместе, в одном автомобиле, между Парижем, регионом Иль-де-Франс и аэропортами Руасси — Шарль-де-Голль, Орли и Бове.',
        'Услуга доступна круглосуточно и без выходных. Вы бронируете онлайн, выбрав категорию Van, сразу видите ориентировочную стоимость, а затем поездка подтверждается по телефону или в WhatsApp.',
      ],
      sections: [
        { h2: 'Стоимость минивэна на 6 мест с водителем', rates: true, paras: [
          'Тарифы ниже взяты из колонки «Ван» нашего прайс-листа: они действуют на весь автомобиль, независимо от числа пассажиров (до 6). Тарифы ориентировочные и подтверждаются до поездки.',
          'Для маршрута, которого нет в этой таблице (Диснейленд Париж, Версаль, другой город Иль-де-Франс или дальняя поездка), стоимость рассчитывается по запросу.',
        ] },
        { h2: 'Вместимость: 6 пассажиров и 6 чемоданов', paras: [
          'Mercedes V-класса вмещает до 6 пассажиров в салоне и до 6 чемоданов. Это самое простое решение, если ваша группа больше, чем помещается в седан (3 пассажира, 2 больших и 2 маленьких чемодана в Mercedes E-класса или S-класса; 4 пассажира и 4 чемодана в Tesla).',
          'Один минивэн избавляет от необходимости заказывать две машины, и вся группа приезжает одновременно. Для более многочисленной группы можно заказать сразу несколько минивэнов или седанов: вместе с сетью проверенных водителей-партнёров у нас 4 автомобиля V-класса. Если вы везёте крупногабаритный багаж, например коляски или спортивные сумки, сообщите об этом при подтверждении поездки.',
        ], list: [
          'Семьи с детьми, колясками и чемоданами.',
          'Компании друзей, путешествующие по Парижу.',
          'Команды и делегации в деловых поездках.',
          'Гости мероприятия, которых нужно отвезти вместе с одного места на другое.',
        ] },
        { h2: 'Ориентировочное время в пути на минивэне из Парижа', paras: [
          'Минивэн едет по тем же маршрутам, что и седан. Время в пути зависит прежде всего от часа и трафика:',
        ], timesHead: 'trip', times: [
          ['Центр Парижа ↔ аэропорт Руасси-CDG', 'от 30 мин до 1 ч 30 мин'],
          ['Центр Парижа ↔ аэропорт Орли', 'от 20 мин до 1 ч 15 мин'],
          ['Центр Парижа ↔ аэропорт Бове', 'от 1 ч до 2 ч 15 мин'],
          ['Центр Парижа ↔ Диснейленд Париж', 'от 40 мин до 1 ч 15 мин'],
        ] },
        { h2: 'Где встретиться с водителем', paras: [
          'В аэропорту, на вокзале, у отеля или у дома: водитель забирает вас по адресу, указанному в форме. При подтверждении поездки сообщите номер рейса или поезда, если прилетаете или приезжаете; точное место встречи подтверждается по телефону или в WhatsApp до поездки.',
        ], list: [
          'Не выключайте телефон по прибытии, чтобы оставаться на связи.',
          'Соберите пассажиров и багаж в одном месте, чтобы облегчить погрузку.',
          'Если ваши планы изменились, сообщите нам об этом по телефону или в WhatsApp.',
        ] },
        { h2: 'Что входит в бронирование минивэна', list: [
          'Прямая поездка между адресом посадки и пунктом назначения, указанными при бронировании.',
          'Минивэн Mercedes V-класса с водителем.',
          'Цена, подтверждённая до поездки, согласно таблице тарифов.',
          'До 6 пассажиров и 6 чемоданов.',
          'Платные дороги, вода в салоне, счёт и до 1 часа ожидания после посадки самолёта в аэропорту (20 минут на вокзале, у отеля или по адресу).',
          'Подтверждение поездки по телефону или в WhatsApp.',
        ], paras: [
          'На сайте ничего не нужно оплачивать: вы отправляете заявку на бронирование, а цена подтверждается до выезда. Нужен минивэн на несколько часов? Посмотрите нашу услугу «водитель на час»: 80 € в час за V-класс (минимум 3 часа).',
        ] },
      ],
      faq: [
        { q: 'Сколько стоит минивэн на 6 мест с водителем в Париже?', a: 'С минивэном Mercedes V-класса: 130 € между Парижем и аэропортом CDG или Орли, 80 € за поездку по Парижу и 250 € между Парижем и Бове. Тарифы ориентировочные и подтверждаются до поездки.' },
        { q: 'Сколько пассажиров и багажа помещается?', a: 'До 6 пассажиров и 6 чемоданов в минивэне Mercedes V-класса. Для больших групп можно заказать сразу несколько автомобилей благодаря сети проверенных водителей-партнёров.' },
        { q: 'А если нас 7 или 8 пассажиров?', a: 'Mercedes V-класса вмещает не более 6 пассажиров. Для 7 или 8 пассажиров по запросу мы организуем несколько автомобилей благодаря сети проверенных водителей-партнёров.' },
        { q: 'Минивэн доступен ночью и рано утром?', a: 'Да, CDG TRANSFERT VTC работает круглосуточно и без выходных, в том числе для очень ранних рейсов.' },
        { q: 'Можно ли заказать минивэн до Диснейленд Париж?', a: 'Да, по запросу, так как этого маршрута нет в таблице тарифов. Укажите адреса в форме, чтобы получить предложение.' },
        { q: 'Как забронировать минивэн?', a: 'Выберите категорию Van в форме бронирования на этой странице или позвоните по номеру +33 6 65 69 96 78. Затем поездка подтверждается по телефону или в WhatsApp.' },
      ],
    },
    ro: {
      h1: 'Van de 6 locuri cu șofer în Paris: Mercedes Clasa V pentru 6 pasageri',
      brief: 'Un van Mercedes Clasa V cu șofer, pentru maximum 6 pasageri și 6 valize, costă 130 € între Paris și CDG sau Orly, 250 € până la Beauvais și 80 € în Paris, cu TVA și taxe de autostradă incluse. Drumul durează 30 min – 1 h 30 până la CDG și 20 min – 1 h 15 până la Orly. Așteptarea este inclusă timp de 1 oră după aterizare și 20 de minute în rest.',
      intro: [
        'Călătoriți cu familia, cu prietenii sau cu colegii? Van-ul Mercedes Clasa V al CDG TRANSFERT VTC primește până la 6 pasageri și 6 bagaje. Tot grupul călătorește împreună, într-un singur vehicul, între Paris, regiunea Île-de-France și aeroporturile Roissy-Charles de Gaulle, Orly și Beauvais.',
        'Serviciul este disponibil 24 de ore din 24, 7 zile din 7. Rezervați online alegând categoria Van, vedeți imediat o estimare a prețului, iar cursa vă este apoi confirmată prin telefon sau WhatsApp.',
      ],
      sections: [
        { h2: 'Tarifele van-ului de 6 locuri cu șofer', rates: true, paras: [
          'Tarifele de mai jos provin din coloana Van a listei noastre de prețuri: se aplică întregului vehicul, oricare ar fi numărul de pasageri, până la 6. Sunt orientative și vă sunt confirmate înainte de cursă.',
          'Pentru o cursă care nu figurează în acest tabel (Disneyland Paris, Versailles, altă localitate din Île-de-France sau o cursă pe distanță lungă), prețul se stabilește la cerere.',
        ] },
        { h2: 'Capacitate: 6 pasageri și 6 valize', paras: [
          'Mercedes Clasa V primește până la 6 pasageri în spate și până la 6 valize. Este soluția cea mai simplă de îndată ce grupul depășește capacitatea unei berline (3 pasageri, 2 valize mari și 2 mici în Mercedes Clasa E sau Clasa S; 4 pasageri și 4 valize în Tesla).',
          'Un singur van vă scutește de rezervarea a două mașini, iar tot grupul ajunge în același timp. Pentru un grup mai numeros se pot rezerva mai multe vanuri sau berline deodată: împreună cu rețeaua noastră de șoferi parteneri verificați, dispunem de 4 vehicule Clasa V. Dacă transportați bagaje voluminoase, cum ar fi cărucioare sau genți de sport, menționați acest lucru la confirmarea cursei.',
        ], list: [
          'Familii cu copii, cărucioare și valize.',
          'Grupuri de prieteni în vizită la Paris.',
          'Echipe și delegații în deplasare profesională.',
          'Invitații unui eveniment, de dus împreună dintr-un loc în altul.',
        ] },
        { h2: 'Durate orientative de drum cu van-ul din Paris', paras: [
          'Van-ul folosește aceleași trasee ca o berlină. Durata depinde mai ales de oră și de trafic:',
        ], timesHead: 'trip', times: [
          ['Centrul Parisului ↔ aeroportul Roissy-CDG', '30 min – 1 h 30'],
          ['Centrul Parisului ↔ aeroportul Orly', '20 min – 1 h 15'],
          ['Centrul Parisului ↔ aeroportul Beauvais', '1 h – 2 h 15'],
          ['Centrul Parisului ↔ Disneyland Paris', '40 min – 1 h 15'],
        ] },
        { h2: 'Unde vă găsiți șoferul', paras: [
          'La aeroport, la gară, în fața hotelului sau acasă: șoferul vă preia de la adresa indicată în formular. La confirmarea cursei, comunicați-ne numărul zborului sau al trenului dacă sosiți cu avionul sau cu trenul; locul exact de întâlnire vă este confirmat prin telefon sau WhatsApp înainte de cursă.',
        ], list: [
          'Țineți telefonul pornit la sosire pentru a putea fi contactat.',
          'Adunați pasagerii și bagajele în același loc pentru a ușura încărcarea.',
          'Dacă orarul se schimbă, anunțați-ne prin telefon sau WhatsApp.',
        ] },
        { h2: 'Ce include rezervarea van-ului', list: [
          'Cursa directă între adresa de preluare și destinația indicate la rezervare.',
          'Van-ul Mercedes Clasa V cu șoferul său.',
          'Prețul confirmat înainte de cursă, conform tabelului de tarife.',
          'Până la 6 pasageri și 6 valize.',
          'Taxele de autostradă, apa la bord, factura și până la 1 oră de așteptare după aterizare la aeroport (20 de minute la o gară, la un hotel sau la o adresă).',
          'Confirmarea cursei prin telefon sau WhatsApp.',
        ], paras: [
          'Trimiteți o cerere de rezervare, iar prețul vă este confirmat înainte de plecare. Rezervarea este confirmată după plata unui avans de 30 % (transfer bancar sau link de plată trimis de șofer); restul se plătește la bord în numerar sau cu cardul. Prețuri cu TVA 10 % inclus. Aveți nevoie de van pentru mai multe ore? Consultați serviciul nostru de șofer la dispoziție: 80 € pe oră pentru Clasa V (minimum 3 ore).',
        ] },
      ],
      faq: [
        { q: 'Cât costă un van de 6 locuri cu șofer în Paris?', a: 'Cu van-ul Mercedes Clasa V: 130 € între Paris și aeroportul CDG sau Orly, 80 € pentru o cursă în Paris și 250 € între Paris și Beauvais. Tarife orientative, confirmate înainte de cursă.' },
        { q: 'Câți pasageri și câte bagaje poate transporta?', a: 'Până la 6 pasageri și 6 valize în van-ul Mercedes Clasa V. Pentru grupuri mai mari se pot rezerva mai multe vehicule deodată, prin rețeaua noastră de șoferi parteneri verificați.' },
        { q: 'Și dacă suntem 7 sau 8 pasageri?', a: 'Mercedes Clasa V primește cel mult 6 pasageri. Pentru 7 sau 8 pasageri, la cerere, organizăm mai multe vehicule prin rețeaua noastră de șoferi parteneri verificați.' },
        { q: 'Van-ul este disponibil noaptea și dis-de-dimineață?', a: 'Da, CDG TRANSFERT VTC este disponibil 24/7, inclusiv pentru zborurile foarte matinale.' },
        { q: 'Putem rezerva van-ul pentru Disneyland Paris?', a: 'Da, la cerere, deoarece această cursă nu figurează în tabelul de tarife. Completați adresele în formular pentru a primi o ofertă.' },
        { q: 'Cum rezerv van-ul?', a: 'Alegeți categoria Van în formularul de rezervare de pe această pagină sau sunați la +33 6 65 69 96 78. Cursa vă este apoi confirmată prin telefon sau WhatsApp.' },
      ],
    },
  },
}
