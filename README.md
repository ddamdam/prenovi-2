# Prenovi

Lokalne demo w Next.js. Zainstaluj Node.js 22 i pnpm 10. Użyj `pnpm install --frozen-lockfile`, a następnie `pnpm dev --hostname 127.0.0.1`. Kompilacja produkcyjna przez `pnpm build`, uruchomienie przez `pnpm start --hostname 127.0.0.1`.

Dane modeli i nawigacja są w app/data.ts. Wpisy i galerie realizacji pochodzą z jednorazowego importu do app/content.json. Strony usług zawierają skrócone, zredagowane opisy. Obrazy oraz dokumenty są lokalne. Skrypty Python służyły do importu i testów, nie są potrzebne do uruchomienia strony.

## Konfigurator 2D i 360°

Wszystkie 10 domów otwiera się w trybie 2D. Przycisk 360° uruchamia model WebGL. Wybory materiałów pozostają wspólne dla obu widoków. Galeria zawiera wizualizacje katalogowe. Zdjęcia z budowy są w Realizacjach.

Dziewięć modeli korzysta z 60 wygenerowanych plików WebP w `public/cinema/`. Każde ujęcie ma trzy wersje materiałowe. Zestaw obejmuje front i ogród oraz dodatkowe zdjęcie boku dla MASTER 113 i 166, żeby pokazać połać dachu. Katalog `k` odpowiada MASTER 160K. MASTER 120 ma osobne 6 plików. Konfigurator składa fragmenty tych obrazów i koryguje odcienie w przeglądarce. Nie generuje obrazów podczas wizyty.

MASTER 113 ma dodatkowe dwa kadry zestawu „Jasna cegła i dąb”. Link `/konfigurator/prenovi-113/#jasna-cegla` otwiera tę propozycję od razu. Ujęcie pod kątem jest dostępne przy zgodnych ustawieniach elewacji, dachu i stolarki. Zmiany materiałów można śledzić na wprost. Zestaw wymaga potwierdzenia przez Prenovi.

Maski nowych modeli są w `app/elevations.ts`, w układzie o szerokości 800 jednostek. Pole `center` określa współrzędną Y środka pliku, a `frame` określa środek i rozmiar kadru na ekranie. Po wymianie plików sprawdź pozycje okien, krawędzi dachu i tarasu. Test `python scripts/test_cinema.py` sprawdza standardowe próbki wszystkich domów i zapisuje zrzuty w `audyt/`. Adres serwera można zmienić przez `PRENOVI_URL`.

Pod adresem `/konfigurator/` otwiera się STARTER 87. Pozostałe dziewięć projektów ma adresy `/konfigurator/<slug>/`. Wybór domu rozpoczyna nową konfigurację. Etapy obejmują elewację, dach, stolarkę, dodatki i podsumowanie. Edycja etapu oraz otwarcie galerii zachowują dotychczasowe wybory.

Zakres zmian oparto na kartach technicznych w `public/<slug>-0.pdf` oraz na [opisie konfiguracji Prenovi](https://prenovi.pl/etapy/). Ceny dotyczą bazowego stanu deweloperskiego. Dopłaty wymagają indywidualnej wyceny. Kolory, sposób rozmieszczenia materiałów, wymiary i detale brył są poglądowe. Preferencje dotyczące dachu i tarasu trafiają do zapytania po wybraniu próbki i są oznaczone jako wymagające potwierdzenia. Dodatki takie jak garaż i klimatyzacja trafiają do podsumowania i nie mają osobnych modeli 3D.

Scena używa WebGL 2 i Three.js. Bez WebGL dostępne są widoki bazowe. Materiały z Poly Haven na licencji CC0 obejmują [Meadow 2](https://polyhaven.com/a/meadow_2), [Grass Ground](https://polyhaven.com/a/grass_ground) i [White Stucco 02](https://polyhaven.com/a/white_stucco_02).

Formularz przyjmuje opis wariantu w adresie. Dane kontaktowe i plik pozostają lokalne. Żadna wiadomość nie trafia do handlowca.

### Wizualizacja MASTER 120

Pod adresem `/konfigurator/master-120/` konfigurator od pierwszego kroku pokazuje dom w 2D. Każda próbka materiału od razu aktualizuje podgląd. Przy wyborze tarasu widać ogród, a przy wyborze drzwi front. W kroku „Stolarka” można przybliżyć wejście. Przycisk 360° uruchamia model WebGL na żądanie. Link z końcówką `#wizualizacja` otwiera podsumowanie.

Komponent `app/HousePreview.tsx` wykorzystuje po trzy wygenerowane wcześniej obrazy na ujęcie. Współrzędne masek SVG odpowiadają rozdzielczości 1672 × 941. Po podmianie materiałów źródłowych sprawdź dopasowanie masek. Pliki WebP znajdują się w `public/master-120/film/`. Prompty zapisano w `audyt/master120-prompts.md`. Test `scripts/test_live_2d.py` porównuje zrzuty widoku domu dla poszczególnych próbek oraz sprawdza zmianę ujęć na lokalnym serwerze.

Przeglądarka nakłada wybrane fragmenty na wspólne tło i koryguje odcienie. Podgląd uwzględnia kolor i profil dachu, orynnowanie, tynk, okładzinę, okna, drzwi i taras. Odcienie i detale są poglądowe. Garaż, urządzenia oraz zmiany wnętrza pozostają w podsumowaniu. Konfigurator nie wysyła ustawień do generatora.

Widoki frontu i ogrodu w trybie 2D zmieniają się przez krótkie przenikanie zdjęć. Przy ograniczonym ruchu zmiana jest natychmiastowa. Test przełączania ujęć znajduje się w `scripts/test_camera.py`.

### Wybór działki

Na `/zakup-dzialki/#mapa` wpisz adres, miejscowość z numerem działki lub pełny identyfikator, np. `143402_1.0009.44`. Wybranie domu otwiera 3D. Formularz przygotowuje treść i link do otwarcia w poczcie. Trasa POST `/api/dzialki/` wymaga działającego serwera Next.js z dostępem do UUG i ULDK GUGiK. Przeglądarka pobiera podkład i granice działek z WMS Geoportalu, opcjonalnie mapę ulic z OpenStreetMap. Wyszukiwana lokalizacja trafia do GUGiK. Do momentu użycia linku do poczty dane kontaktowe pozostają w przeglądarce. Test `scripts/test_parcel.py` korzysta z publicznych usług.

Obliczenia w `app/plotGeometry.ts` wykorzystują metry w EPSG:2180. Algorytm szuka prostokąta o minimalnych wymiarach działki z karty projektu w obu orientacjach względem maksymalnie trzech kierunków krawędzi. Sprawdza granice i otwory. Może pominąć inne ustawienia. Nie uwzględnia przeznaczenia gruntu, wjazdu, istniejącej zabudowy ani ograniczeń prawnych. Przed produkcją warto ograniczyć częstotliwość zapytań i zweryfikować warunki korzystania z usług mapowych.

Przed publikacją zweryfikuj ofertę i treści prawne, podłącz obsługę formularzy i dostosuj ustawienia indeksowania. Aktualna konfiguracja wyłącza indeksację.

### Katalog

Przy domyślnych ustawieniach `/katalog/` prowadzi do demonstracji na `/katalog-prenovi/`. Dane pozostają w przeglądarce. Aby włączyć dostarczanie załącznika, skonfiguruj na serwerze przed budowaniem `CATALOG_DELIVERY=smtp`, `SMTP_HOST`, `SMTP_PORT` (587 STARTTLS albo 465 TLS), `SMTP_USER`, `SMTP_PASSWORD` i `SMTP_FROM`. Utrzymaj te ustawienia także podczas działania aplikacji. Jedynie adres e-mail trafia do endpointu. Formularz nie zapisuje leadów w CRM. Wysyłka ma limit jednego listu na odbiorcę i 50 łącznie w ciągu 10 minut na proces. W przypadku wielu instancji zastosuj wspólny limit na serwerze wejściowym. Test `node scripts/test_catalog_mail.cjs` sprawdza załącznik i błędy na lokalnym SMTP z tymczasowym certyfikatem. Wymaga OpenSSL.

### Landing reklamowy i wysyłka konfiguracji

`/domy-przyszlosci/` i `/landing/` wyświetlają tę samą stronę bez przekierowania. Parametry kampanii zostają w adresie. Samo zachowanie adresu nie przekazuje danych do narzędzi analitycznych.

Domyślnie formularz landingu pobiera rzuty w PDF lokalnie, a konfigurator otwiera szkic w programie pocztowym klienta. Aby włączyć pocztę serwerową, ustaw przed budową i w środowisku uruchomieniowym:

- `PRENOVI_MAIL=smtp`, `SMTP_HOST`, `SMTP_PORT` (587 STARTTLS albo 465 TLS), `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`
- `LEADS_TO` z adresem skrzynki przyjmującej zgłoszenia
- `PRENOVI_SITE_URL` z publicznym adresem HTTPS witryny. Na Vercelu domyślnie używana jest domena produkcyjna projektu z `VERCEL_PROJECT_PRODUCTION_URL`.

Po ponownym wdrożeniu landing przekazuje zgłoszenie wraz z wybranym modelem i zgodami na `LEADS_TO` przed pobraniem PDF. W konfiguratorze klient otrzymuje link z modelem i opcjami. Tylko przy osobnej zgodzie na oferty e-mail wysyłamy także powiadomienie na `LEADS_TO`. Nie ma bezpośredniego zapisu do CRM. Przed kampanią sprawdź dostarczenie na obie skrzynki i skonfiguruj wspólne ograniczenie ruchu dla `/api/mail/` przy wielu instancjach. Lokalny limit wynosi 50 wiadomości w ciągu 10 minut na proces i jedno zgłoszenie danego rodzaju na adres w tym czasie. Test `node scripts/test_catalog_mail.cjs` korzysta wyłącznie z lokalnego serwera SMTP.

### Porównanie renderów

`/konfigurator/master-120/#unreal` pokazuje dwa zapisane ujęcia tarasu. Wersja przeglądarkowa jest z Three.js, a render pochodzi z projektu opisanego w `unreal/README.md`. Oba obrazy są niezależne od bieżącego wykończenia domu.
