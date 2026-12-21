# MASTER 120 w Unreal Engine 5.8

## Obrót w przeglądarce

Po każdej zmianie klatek i masek uruchom na końcu `node unreal/orbit-previews.cjs`. Skrypt składa mniejsze ujęcia i ich maski do obrotu w ruchu. Przy podmianie arkuszy odśwież też wersję ich adresów w `app/tour/Orbit.tsx`.

Uruchom `.\unreal\orbit.ps1` z katalogu projektu. Edytor wykona ujęcie rozgrzewkowe i 120 klatek w odstępach co 3° w `unreal/Temp/orbit-v2`. Istniejące pliki są pomijane. Do pełnego ponownego renderu wybierz nowy folder w `orbit.py` oraz `pack.cjs`. Następnie `node unreal/pack.cjs` utworzy serię WebP w dwóch rozdzielczościach do `public/master-120/turn`.

W widoku `/konfigurator/master-120/#360` przeglądarka nakłada wykończenia na gotowe klatki. Po eksporcie geometrii przez `node unreal/export.cjs` odtwórz maski poleceniem `node unreal/finish-masks.cjs`. Oświetlenie i odbicia pochodzą z renderu bazowego.

Wariant bez tarasu korzysta z osobnych ujęć ogrodu. Uruchom kolejno `node unreal/export.cjs --no-deck`, `.\unreal\orbit.ps1 -NoDeck` i `node unreal/pack.cjs --no-deck`.

Po renderze obu wariantów przywróć geometrię z tarasem przez `node unreal/export.cjs`. Uruchom `node unreal/finish-masks.cjs`, a na końcu `node unreal/grounds.cjs`. Pierwszy skrypt liczy światło dachówki na podstawie klatek PNG z `orbit-v2`. Drugi nakłada ogród, ścieżkę i tło z tej samej kamery, po czym zapisuje WebP dla obu wariantów. Ponowne uruchomienie `pack.cjs` zastąpi te pliki zwykłymi klatkami. Do podglądu ustaw katalog wyjściowy w `PRENOVI_TURN_OUT` i podaj numery ujęć, np. `node unreal/grounds.cjs 0 14 80 110`. Przy zmianie formatu masek zmień także wersję zasobów w `app/tour/Orbit.tsx`.

Projekt `Prenovi.uproject` otwiera zapisaną mapę `/Game/Terrace`. Do obejrzenia ujęcia wybierz kamerę „Master120 Camera” i tryb Path Tracing. To osobne studium oświetlenia i materiałów, bez połączenia z wyborem działki w aplikacji.

## Ponowne wygenerowanie kadru

W PowerShell w katalogu PRENOVI uruchom `.\unreal\run.ps1`. Skrypt korzysta z lokalnej instalacji UE 5.8 na dysku E i zależności Node projektu. Trzyma pliki pośrednie w folderach Temp i Cache. Przebudowuje elementy o nazwach zaczynających się od „Master120 ” na mapie Terrace i materiały M_ w Content/Master120. Zapisuje mapę oraz zastępuje plik `audyt/master120-unreal-112.png`. Własne poprawki w tych obiektach zachowaj na kopii mapy i materiałów.

- `export.cjs` pobiera bryłę z app/architecture.ts i wyposażenie tarasu z app/orbitGarden.ts. Zamienia jednostki na centymetry i tworzy geometrię wnętrza do ujęcia z ogrodu.
- `render.py` odtwarza siatki, materiały, światła i kamerę. Wykorzystuje DX12 oraz 160 próbek na piksel.
- `bootstrap.py` kończy pracę edytora po wygenerowaniu obrazu. Log edytora znajdziesz w Saved/Logs/Prenovi.log.

Bryła ma wymiary przybliżone na podstawie katalogu. Układ mebli, wykończenie i ogród to ilustracja. Panorama i tekstury z public/landscape pochodzą z zasobów Poly Haven użytych w konfiguratorze. Ogród w tym ujęciu jest scenografią i nie zawiera danych z GUGiK.

## Spacer po wnętrzu MASTER 120

Z katalogu głównego projektu wykonaj kolejno poniższe polecenia. Potrzebna jest przygotowana mapa Terrace z materiałami oraz karta z obsługą śledzenia promieni w DX12.

1. `node unreal/rooms.cjs --rooms` eksportuje model i pozycje kamer z `app/tour` oraz ustawia pełne zadanie w `unreal/Temp/tour/job.json`. Uruchomienie bez flagi zachowuje istniejące ustawienia.
2. `.\unreal\orbit.ps1 -Interior` renderuje po sześć ścian panoramy dla każdej kamery. Domyślna rozdzielczość wynosi 1152 × 1152 pikseli przy 54 próbkach na piksel. Salon i kuchnia korzystają z 1408 × 1408 pikseli i 72 próbek. Przy zmienionej geometrii wybierz nowy folder w ustawieniach zadania.
3. `node unreal/pack-rooms.cjs` zapisuje obrazy WebP do `public/master-120/panorama`. Sprawdź podgląd w `audyt/cube-sheet.jpg`.
4. Aby odświeżyć rzut i minimapę, uruchom `node unreal/rooms.cjs --plan`, potem `.\unreal\orbit.ps1 -Interior` i `node unreal/pack-rooms.cjs`. Wyniki znajdziesz w `public/master-120/rooms`.
5. Przy działającym serwerze na porcie 3100 uruchom `python scripts/tour_previews.py`, aby odświeżyć miniatury. Skrypt wymaga Playwright i lokalnej przeglądarki Chromium.

Przeglądarka pobiera sześć obrazów bieżącego punktu. Użytkownik rozgląda się z ustalonej pozycji i przechodzi do kolejnego pomieszczenia ikoną, miniaturą lub przez rzut. Po zmianie pozycji kamer lub wykończenia wygeneruj panoramy ponownie.
