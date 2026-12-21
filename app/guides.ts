export type Chapter = [
  title: string,
  meta: string,
  text: string,
  image: string,
  alt: string,
];
export type Guide = {
  title: string;
  desc: string;
  image: string;
  alt: string;
  action: string;
  heading: string;
  eyebrow: string;
  chapters: Chapter[];
  faq: [string, string][];
  related: [string, string, string];
  topic: string;
  invitation: string;
};
export const guides: Record<string, Guide> = {
  technologia: {
    title: "Jak powstaje dom z prefabrykatów",
    desc: "Ściany Twojego domu przygotowujemy w zakładzie w Adamowicach. Zobacz, co robimy w fabryce, a co dopiero na działce.",
    image: "technologia-0",
    alt: "Zbrojenie i formy na linii produkcyjnej Prenovi",
    action: "Zajrzyj do fabryki",
    eyebrow: "Adamowice pod Mszczonowem",
    heading: "Od rysunku do montażu",
    chapters: [
      [
        "Projekt produkcyjny",
        "Przed produkcją",
        "Zanim wylejemy beton, przenosimy wymiary z projektu na rysunki poszczególnych elementów. Na tym etapie warto już ustalić układ kuchni, położenie gniazd i wymiary przeszkleń.",
        "technologia-2",
        "Zakład produkcyjny Prenovi w Adamowicach",
      ],
      [
        "Formowanie ścian",
        "W hali",
        "Na stalowym stole uchylnym przygotowujemy formę, zbrojenie, miejsca na okna i drzwi oraz przepusty instalacyjne. Po związaniu betonu unosimy stół i zdejmujemy z niego gotową ścianę.",
        "blog16-0",
        "Stalowy stół uchylny w hali produkcyjnej",
      ],
      [
        "Kontrola elementów",
        "Przed wysyłką",
        "Sprawdzamy wymiary ściany, powierzchnię betonu i rozmieszczenie otworów względem dokumentacji. Gładka strona elementu przylegająca do stołu pozwala pominąć tynkowanie wewnętrznej powierzchni ściany konstrukcyjnej.",
        "blog13-0",
        "Prefabrykowana ściana z otworami okiennymi",
      ],
      [
        "Transport i montaż",
        "Na działce",
        "Ustalamy kolejność dostaw, miejsce rozładunku i ustawienie dźwigu. Ekipa osadza ściany na gotowej płycie fundamentowej i łączy je zgodnie z projektem. Potem przychodzi czas na strop i dach.",
        "etapy-3",
        "Montaż prefabrykatów na działce widziany z góry",
      ],
    ],
    faq: [
      [
        "Czy wszystkie ściany są betonowe?",
        "W fabryce powstają elementy konstrukcyjne. Wewnętrzne ściany działowe wykonujemy w lekkiej zabudowie. Dokładny standard znajdziesz w karcie wybranego modelu.",
      ],
      [
        "Czy mogę zmienić położenie gniazdek?",
        "Taką zmianę omów z doradcą przed zatwierdzeniem projektu do produkcji. Rozmieszczenie przepustów ustalamy już przy przygotowaniu formy.",
      ],
      [
        "Czy ściany są gotowe do malowania?",
        "Gładkie ściany konstrukcyjne nie wymagają klasycznego tynkowania od strony wnętrza. Przed malowaniem trzeba jeszcze przygotować powierzchnię i miejsca łączenia elementów.",
      ],
      [
        "Jak sprawdzić, czy na działkę wjedzie dźwig?",
        "Podaj lokalizację, opisz szerokość wjazdu i prześlij plan działki. Przy ocenie dojazdu liczą się również zakręty, przeszkody nad drogą i miejsce na rozładunek.",
      ],
    ],
    related: [
      "jak-powstaja-sciany-prefabrykowane-domow-prenovi",
      "Jak powstają ściany w fabryce Prenovi",
      "technologia-1",
    ],
    topic: "Technologia budowy",
    invitation: "Porozmawiajmy o konstrukcji domu",
  },
  etapy: {
    title: "Budowa domu krok po kroku",
    desc: "Do stanu deweloperskiego możemy dojść w około 4 miesiące od wejścia ekipy na przygotowaną działkę. Zobacz, co trzeba zrobić wcześniej.",
    image: "etapy-3",
    alt: "Budowa piętrowego domu Prenovi z lotu ptaka",
    action: "Zobacz harmonogram",
    eyebrow: "Harmonogram prac",
    heading: "Co dzieje się na działce?",
    chapters: [
      [
        "Przygotowanie działki",
        "Przed startem",
        "Zapewniasz ogrodzenie i oznakowanie terenu, wodę, prąd, miejsce na odpady oraz dojazd i rozładunek. Możesz powierzyć te prace Prenovi po osobnej wycenie. Ten etap kończy się przekazaniem terenu ekipie.",
        "etapy-1",
        "Przygotowany teren pod budowę domu",
      ],
      [
        "Roboty ziemne i fundamenty",
        "Około 3 tygodni",
        "Przygotowujemy grunt pod płytę fundamentową, układamy przepusty pod instalacje i wykonujemy płytę. Na niej ustawimy ściany przywiezione z fabryki.",
        "etapy-2",
        "Prace przy betonowaniu płyty fundamentowej",
      ],
      [
        "Konstrukcja, dach i okna",
        "Około 8–9 tygodni",
        "Montujemy ściany, strop i konstrukcję dachu. Wykonujemy pokrycie wraz z orynnowaniem, osadzamy okna i drzwi zewnętrzne. Budynek osiąga stan surowy zamknięty.",
        "blog8-0",
        "Budowa dachu nad parterem domu",
      ],
      [
        "Stan deweloperski",
        "Około 5 tygodni",
        "Rozprowadzamy instalacje, stawiamy ściany działowe, wykonujemy posadzki oraz ocieplenie i elewację. Po odbiorze możesz rozpocząć wykańczanie wnętrz.",
        "etapy-4",
        "Dom Prenovi z wykonaną elewacją",
      ],
    ],
    faq: [
      [
        "Czy cztery miesiące obejmują formalności?",
        "Nie. Wybór domu, adaptacja projektu, formalności i przygotowanie działki poprzedzają wejście ekipy. Konkretne daty znajdziesz w harmonogramie swojej inwestycji.",
      ],
      [
        "Kto zajmuje się adaptacją projektu?",
        "Otrzymujesz projekt do adaptacji do konkretnej działki przez uprawnionego architekta. Z doradcą ustalisz, które formalności chcesz zlecić Prenovi.",
      ],
      [
        "Kiedy ustalić zmiany w projekcie?",
        "Przed produkcją elementów. Warto wtedy omówić układ pomieszczeń, instalacje i wykończenie elewacji. Zmiany wymagają potwierdzenia technicznego i wyceny.",
      ],
      [
        "Czy od razu po odbiorze mogę się wprowadzić?",
        "Stan deweloperski pozwala zacząć prace wewnątrz domu. Podłogi, łazienki i pozostałe wykończenie zaplanuj osobno, samodzielnie lub z partnerem Prenovi.",
      ],
    ],
    related: [
      "budowa-domu-prenovi-master-113-case-study-z-realizacji-w-gm-jablonna",
      "Zobacz budowę MASTER 113 w gminie Jabłonna",
      "work1-1",
    ],
    topic: "Etapy budowy",
    invitation: "Ustalmy termin rozpoczęcia budowy",
  },
  "pod-klucz": {
    title: "Dom gotowy do zamieszkania",
    desc: "Możesz zaplanować wnętrza, kiedy dom jest jeszcze w budowie. Wybraną pracownię zatrudniasz na podstawie osobnej umowy.",
    image: "pod-klucz-2",
    alt: "Jasny salon z przeszkleniami i drewnianą podłogą",
    action: "Porównaj pracownie",
    eyebrow: "Wykończenie pod klucz",
    heading: "Od projektu wnętrza do odbioru",
    chapters: [
      [
        "Rozmowa o potrzebach",
        "Na początku budowy",
        "Przygotuj rzut domu, kilka zdjęć wnętrz, które lubisz, i orientacyjny budżet. Powiedz, czy potrzebujesz projektu całego domu, czy chcesz omówić konkretne pomieszczenia.",
        "pod-klucz-5",
        "Rozmowa nad dokumentacją domu",
      ],
      [
        "Porównanie ofert",
        "Przed podpisaniem umowy",
        "Poproś o rozpisanie zakresu prac i materiałów. Sprawdź, czy w wycenie są zabudowa kuchenna, szafy, oświetlenie i sprzęty. Ustal termin i podpisz osobną umowę z wybraną firmą.",
        "pod-klucz-1",
        "Wizualizacja strefy dziennej z kuchnią",
      ],
      [
        "Projekt i materiały",
        "Przed instalacjami",
        "Z architektem rozplanujesz kuchnię, łazienki i zabudowy. Przekaż nam wcześniej zmiany dotyczące wody, odpływów i punktów elektrycznych, żebyśmy mogli sprawdzić ich wykonalność.",
        "pod-klucz-3",
        "Salon otwarty na kuchnię i jadalnię",
      ],
      [
        "Prace i odbiór",
        "Po stanie deweloperskim",
        "Partner koordynuje zamówienia i prace wykończeniowe w uzgodnionym zakresie. Podczas odbioru przejdź z nim przez pomieszczenia, sprawdź ustalenia i zapytaj o zasady serwisu.",
        "pod-klucz-4",
        "Gotowa kuchnia z wyspą i panoramicznymi oknami",
      ],
    ],
    faq: [
      [
        "Czy cena na karcie domu obejmuje wnętrza?",
        "Cena dotyczy stanu deweloperskiego. Koszt wykończenia rozliczasz bezpośrednio z wybraną firmą.",
      ],
      [
        "Czy mogę zatrudnić własną ekipę?",
        "Tak. Możesz samodzielnie zorganizować wykończenie lub porównać oferty współpracujących z nami pracowni.",
      ],
      [
        "Kiedy wybrać kuchnię?",
        "Układ kuchni najlepiej zaplanować przed wykonaniem instalacji. Wcześniejsza decyzja pomoże dopasować przyłącza do zlewu, zmywarki, piekarnika i wyspy.",
      ],
    ],
    related: ["etapy", "Sprawdź, kiedy zacząć wykańczanie wnętrz", "work1-5"],
    topic: "Wykończenie pod klucz",
    invitation: "Poznaj oferty pracowni wnętrz",
  },

  finansowanie: {
    title: "Zaplanuj budżet na budowę",
    desc: "Sprawdź, ile środków potrzebujesz poza ceną domu. Jeśli rozważasz kredyt, ekspert Finamax pomoże Ci porównać oferty banków i przygotować dokumenty.",
    image: "finansowanie-4",
    alt: "Dokumenty inwestycji i model domu na stole",
    action: "Policz budżet",
    eyebrow: "Finansowanie z Finamax",
    heading: "Od rozmowy do wypłaty środków",
    chapters: [
      [
        "Spotkanie z ekspertem",
        "Stacjonarnie lub online",
        "Przygotuj cenę wybranego domu, plan wydatków, informacje o działce i kwocie własnych środków. Ekspert omówi Twoją sytuację i możliwości finansowania.",
        "finansowanie-2",
        "Rozmowa o finansowaniu budowy",
      ],
      [
        "Kompletowanie wniosku",
        "Dokumenty i kosztorys",
        "Doradca wskaże potrzebne dokumenty, pomoże przygotować kosztorys i wnioski do wybranych banków. Poproś o zestawienie ofert dla tej samej kwoty i okresu.",
        "finansowanie-3",
        "Przygotowanie wniosku na komputerze",
      ],
      [
        "Wybór banku i umowa",
        "Po decyzji banku",
        "Omów z ekspertem warunki ofert i obowiązki związane z umową. Sprawdź, jakie dokumenty będą potrzebne do kolejnych wypłat i jak ich terminy pasują do harmonogramu prac.",
        "finansowanie-0",
        "Spotkanie dotyczące umowy kredytowej",
      ],
      [
        "Wypłata środków",
        "Zgodnie z umową",
        "Po spełnieniu warunków bank uruchamia środki. Jeśli finansowanie podzielono na transze, ustal z doradcą, jak bank będzie potwierdzać wykonanie kolejnych etapów budowy.",
        "finansowanie-5",
        "Para przy wejściu do nowego domu",
      ],
    ],
    faq: [
      [
        "Czy rozmowa z ekspertem jest płatna?",
        "Finamax oferuje klientom Prenovi bezpłatne pośrednictwo kredytowe. O koszty samego kredytu i usług dodatkowych zapytaj przy porównywaniu ofert.",
      ],
      [
        "Czy mogę porozmawiać z ekspertem przed wyborem domu?",
        "Tak. Zacznij od przybliżonej kwoty, którą chcesz przeznaczyć na inwestycję. Poniżej ceny każdego modelu na stronie projektu znajdziesz opis stanu deweloperskiego.",
      ],
      [
        "Czy wynik planera jest ofertą kredytu?",
        "Planer sumuje ceny i wpisane przez Ciebie kwoty. Nie ocenia zdolności kredytowej ani nie uwzględnia odsetek. Warunki i decyzja należą do banku.",
      ],
    ],
    related: [
      "dlaczego-warto-korzystac-z-doradztwa-kredytowego",
      "Jak przygotować się do rozmowy z ekspertem kredytowym",
      "blog2-0",
    ],
    topic: "Finansowanie budowy",
    invitation: "Umów rozmowę o finansowaniu",
  },
  "zakup-dzialki": {
    title: "Znajdź działkę pod swój dom",
    desc: "Masz już na oku konkretną działkę? Porównaj jej wymiary z projektami. Jeśli dopiero szukasz gruntu, poznaj naszego partnera RESTART Nieruchomości.",
    image: "zakup-dzialki-4",
    alt: "Działki wśród pól i zabudowań z lotu ptaka",
    action: "Znajdź działkę na mapie",
    eyebrow: "RESTART Nieruchomości",
    heading: "Jak szukamy działki?",
    chapters: [
      [
        "Twoje kryteria",
        "Rozmowa z Prenovi",
        "Opowiedz nam o lokalizacji, budżecie i domu, który Ci się podoba. Jeśli chcesz skorzystać ze wsparcia pośrednika, poprosimy Cię o zgodę na przekazanie kontaktu.",
        "zakup-dzialki-2",
        "Rozmowa z doradcą",
      ],
      [
        "Poszukiwanie ofert",
        "Umowa z pośrednikiem",
        "Z RESTART ustalasz zakres współpracy i warunki usługi. Partner zna m.in. okolice Żyrardowa, Grodziska Mazowieckiego, Pruszkowa, Żabiej Woli, Brwinowa, Mszczonowa i Błonia.",
        "zakup-dzialki-0",
        "Grunty w sąsiedztwie zabudowy jednorodzinnej",
      ],
      [
        "Weryfikacja gruntu",
        "Przed zakupem",
        "Pośrednik sprawdza stan prawny, zapisy miejscowego planu, dostęp do drogi i sieci. Omawia też warunki gruntowe i środowiskowe oraz możliwości zabudowy.",
        "zakup-dzialki-3",
        "Weryfikacja dokumentów działki z pośrednikiem",
      ],
      [
        "Zakup i projekt domu",
        "Powrót do Prenovi",
        "Pośrednik wspiera Cię w negocjacjach i transakcji. Po zakupie wracasz do nas, aby uzgodnić projekt, jego ustawienie na działce oraz przygotowanie terenu pod budowę.",
        "etapy-5",
        "Projekt domu na zagospodarowanej działce",
      ],
    ],
    faq: [
      [
        "Czy wystarczy znać powierzchnię działki?",
        "Dwie działki o tym samym metrażu mogą mieć zupełnie inne proporcje. Sprawdź szerokość i długość, przebieg granic, położenie wjazdu oraz lokalne warunki zabudowy.",
      ],
      [
        "Co wysłać do sprawdzenia działki?",
        "Przygotuj numer działki i miejscowość lub adres. Jeżeli masz plan, możesz dodać go zamiast opisu. Wskaż też interesujący Cię projekt.",
      ],
      [
        "Czy muszę korzystać z RESTART?",
        "Nie. Możesz kupić działkę samodzielnie i zgłosić się bezpośrednio do Prenovi, żebyśmy sprawdzili możliwość ustawienia wybranego domu.",
      ],
      [
        "Gdzie budujecie?",
        "Na działkach klientów w województwie mazowieckim i w centralnej części województwa łódzkiego. Możliwość realizacji pod konkretnym adresem potwierdzi doradca.",
      ],
    ],
    related: [
      "jak-wybrac-idealna-dzialke-pod-budowe",
      "Na co zwrócić uwagę przy oglądaniu działki",
      "blog29-0",
    ],
    topic: "Poszukiwanie działki",
    invitation: "Porozmawiajmy o lokalizacji",
  },
};
