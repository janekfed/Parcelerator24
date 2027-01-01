# Parcelerator24™

**Every scan. One map.**

Dawniej AliGeoTracker. [Pobierz wersję 2.25](downloads/Parcelerator24_v2.25.zip?raw=true) · [Instalacja](#jak-zainstalować-rozszerzenie-z-dysku) · [Aktualizacja](#aktualizacja-bez-utraty-paczek)

Wybierz kraj w polu **Trasa**, aby ograniczyć wyszukiwanie miejscowości do tego kraju. Mapa dopasuje skalę do trasy i pokaże rozpoznane przystanki po drodze.

**Jedna mapa dla międzynarodowego i krajowego etapu przesyłki.** Rozszerzenie do Edge i Chrome na komputerze, z polskim interfejsem. Wersja testowa 2.25.

![Mapa podróży z Guangzhou przez Szanghaj do Krakowa](docs/mapa.png)

Na zrzutach widać działający interfejs z fikcyjnymi danymi. Linia ciągła łączy rozpoznane miejsca w kolejności skanów. Przerywana prowadzi do celu. Pozycja paczki między skanami pozostaje nieznana.

## Co nowego w wersji 2.25?

<img src="extension/van.png" width="64" alt="Bus"> <img src="extension/jet.png" width="64" alt="Samolot"> <img src="extension/parcel.png" width="64" alt="Paczka">

- **Mapa** – paczka 3D oznacza odprawę, oczekiwanie na odbiór lub doręczenie. Przy braku lokalizacji odprawy status pojawia się w rogu mapy.
- **Allegro Delivery** – dla obsługiwanych numerów AD0 rozszerzenie prosi o dostęp do allegro.pl. Ręczne odświeżanie może otworzyć aktywną kartę, a automatyczne – okno pomocnicze. Jeśli odczyt zawiedzie, zachowujemy historię.
- **Odświeżanie** – po otwarciu widoku i powrocie do karty zobaczysz postęp sprawdzania wybranej przesyłki, jeśli automatyka jest włączona.
- **Historia** – polskie opisy zdarzeń celnych i lotniczych oraz łączenie odpowiadających sobie wpisów AliExpress i Cainiao.

## Co nowego w wersji 2.7?

- **AliExpress w nagłówku** – przełącznik „Sprawdzaj wysyłkę w AliExpress” jest domyślnie wyłączony. Dopiero po jego włączeniu rozszerzenie prosi o dostęp do stron sklepu. Aktualizacja zachowuje wcześniejszy wybór.
- **Jedna historia przesyłki** – zgłoszenie wysyłki przez sprzedawcę jest oddzielone od rejestracji danych przez DPD. Przy tej samej minucie zgłoszenie widnieje nad rejestracją. Powtórzenia i odnośniki do przewoźników znajdziesz w sekcji „Źródła i szczegóły”.
- **Powiązane numery** – rozszerzenie może sprawdzić dodatkowy numer z Cainiao. Przy braku skanów w trybie automatycznym może też wysłać numer do 17TRACK.

### Jak włączyć sprawdzanie AliExpress?

Zaloguj się do AliExpress w tym samym profilu przeglądarki. Włącz przełącznik obok „Dodaj paczkę” i zaakceptuj dostęp. Gdy brakuje skanów, rozszerzenie szuka deklaracji wysyłki w maksymalnie ośmiu rozpoznanych zamówieniach z pierwszej strony. Dopasowanie wymaga zgodnego numeru. Funkcja jest eksperymentalna i zależy od języka, układu strony oraz aktywnej sesji. Możesz ją wyłączyć w każdej chwili.

## Skąd pomysł na Parcelerator24?

Paczka kupiona na AliExpress od kilku dni była w drodze. Po wpisaniu jej numeru na stronie polskiego przewoźnika widziałem tylko „Zarejestrowano dane przesyłki, przesyłka jeszcze nienadana”. Tymczasem ten sam numer w Cainiao pokazywał już wyjazd z sortowni, odprawę eksportową i oczekiwanie na lot.

Chciałem móc otworzyć jedną mapę świata i od razu zobaczyć, **skąd paczka wyruszyła, przez jakie miejsca przeszła, jaki ma teraz status i dokąd zmierza**. Tak powstał Parcelerator24. Jego celem jest odtworzenie możliwie pełnej drogi przesyłki od pierwszego skanu do doręczenia, również wtedy, gdy po drodze zmienia się przewoźnik lub numer przesyłki.

Historia łączy wpisy obu przewoźników i przelicza godziny na strefę czasową przeglądarki. Na mapie widać, jak zmienia się etap podróży. Przykładowo po wyjeździe z sortowni mogą pojawić się kolejno statusy „Dotarcie do terminala transportowego”, „Rozpoczęto odprawę eksportową”, „Odprawa eksportowa zakończona” i „Oczekiwanie na lot”.

Powiązany numer znajdziesz pod głównym numerem paczki. Krótszy panel zostawia więcej miejsca na historię. Potwierdzenie zapisu znika po czterech sekundach.

Busik oznacza transport drogowy. Po wpisie „Opuszczenie kraju nadania” samolot pokazuje orientacyjny postęp na podstawie czasu od skanu. Po 12 godzinach zatrzymuje się na 75% trasy i czeka na kolejny status. Ikony nie pokazują lokalizacji GPS.

Powiadomienia korzystają z tych samych tłumaczeń co historia. Busik i samolot oznaczają te same etapy co na mapie. Przy pozostałych zdarzeniach widzisz logo Parcelerator24. Kliknięcie powiadomienia przywraca okno i wyświetla ostatnio zapisane dane właściwej przesyłki. Jeśli karta jest zamknięta, otwiera się nowa.

**Status może być nowszy niż lokalizacja.** Jeśli przewoźnik potwierdzi rozpoczęcie odprawy bez podania miasta, aplikacja pokaże ten status przy ostatniej znanej miejscowości. Dokładność trasy zależy od danych udostępnionych przez przewoźników.

### Czy mogę zainstalować Parcelerator24 na telefonie?

Wersja 2.25 jest przeznaczona do Edge i Chrome na komputerach. Nie wydaliśmy aplikacji na Androida ani iPhone’a. Wąski widok na zrzucie ekranu pokazuje zmniejszone okno przeglądarki. Lista paczek pozostaje w profilu komputera.

Na telefonie możesz sprawdzić sam status paczki. Skopiuj numer z zamówienia, otwórz stronę przewoźnika lub [Cainiao](https://global.cainiao.com/), wklej numer i wybierz **Track**. Stronę możesz dodać do ekranu głównego z menu przeglądarki. Ten skrót otwiera stronę śledzenia przewoźnika.

## Jak zainstalować rozszerzenie z dysku

### 1. Pobierz i rozpakuj

**[Pobierz Parcelerator24 2.25 w pliku ZIP](https://github.com/janekfed/Parcelerator24/raw/refs/heads/main/downloads/Parcelerator24_v2.25.zip)**

1. W Windows otwórz folder **Pobrane**. Kliknij prawym przyciskiem myszy plik **Parcelerator24_v2.25.zip**.
2. Wybierz **Wyodrębnij wszystkie…**, wskaż stałe miejsce, np. **Dokumenty**, i kliknij **Wyodrębnij**.
3. Otwórz wypakowany folder **Parcelerator24**. Jeśli widzisz w nim pliki **manifest.json**, **app.js** i **icon.png**, to właśnie ten folder wybierzesz w przeglądarce. Windows może ukrywać końcówki nazw plików.

**Zostaw ten folder na dysku.** Przeglądarka korzysta z jego zawartości przy każdym uruchomieniu. Sam plik ZIP możesz usunąć po instalacji.

### 2. Wybierz swoją przeglądarkę

#### Microsoft Edge

1. Otwórz nową kartę, wklej `edge://extensions` do paska adresu i naciśnij **Enter**.
2. Włącz **Tryb dewelopera** (Developer mode). Jeśli panel boczny jest schowany, rozwiń menu ☰.
3. Kliknij **Załaduj rozpakowane** (Load unpacked).
4. Wskaż wypakowany folder **Parcelerator24** z plikiem **manifest.json** i kliknij **Wybierz folder**.
5. Otwórz menu **Rozszerzenia** przy pasku adresu. Obok Parcelerator24 wybierz **Pokaż na pasku narzędzi**. Kliknij turkusową ikonę paczki.

#### Google Chrome

1. Otwórz nową kartę, wklej `chrome://extensions` do paska adresu i naciśnij **Enter**.
2. W prawym górnym rogu włącz **Tryb programisty** (Developer mode).
3. Kliknij **Załaduj rozpakowane** (Load unpacked).
4. Wskaż wypakowany folder **Parcelerator24** z plikiem **manifest.json** i kliknij **Wybierz folder**.
5. Kliknij ikonę puzzla przy pasku adresu, a następnie pinezkę obok Parcelerator24. Kliknij turkusową ikonę paczki.

### 3. Sprawdź, czy działa

Po kliknięciu ikony otworzy się karta z mapą i przyciskiem **Dodaj paczkę**. Przy pierwszym uruchomieniu lista przesyłek jest pusta.

**Jeśli pojawi się błąd**

- **Brak pliku manifestu** – wejdź o jeden folder głębiej. Wybierasz cały folder zawierający manifest, bez otwierania pliku. Okno wyboru folderu może pokazywać tylko podfoldery.
- **Pobrano kod przez Code → Download ZIP** – po rozpakowaniu wybierz **Parcelerator24-main → extension**. To drugi wariant pobierania.
- **Brak przycisku załadowania** – sprawdź, czy tryb dewelopera jest włączony. Na komputerze zarządzanym przez firmę administrator może ograniczyć instalowanie rozszerzeń.
- **Rozszerzenie jest na liście, ale nie widać ikony** – otwórz menu rozszerzeń i przypnij Parcelerator24 do paska.

### Aktualizacja bez utraty paczek

Zamknij kartę rozszerzenia. Zachowaj dotychczasową nazwę folderu, również jeśli jest to AliGeoTracker. Rozpakuj nową wersję i zastąp pliki w dotychczasowym folderze tak, aby ścieżka do **manifest.json** pozostała taka sama. Otwórz stronę rozszerzeń i kliknij okrągłą strzałkę na kafelku rozszerzenia (może jeszcze widnieć jako AliGeoTracker). **Nie odinstalowuj rozszerzenia** – możesz utracić historię i zdjęcia.

## Pierwsza paczka

Wpisz numer przesyłki, nazwę i miasto docelowe. Sprawdź sugerowanego przewoźnika. Przy trasie międzynarodowej lub nieznanej dla polskich numerów aplikacja domyślnie sprawdza też Cainiao. Możesz to wyłączyć przed zapisem. Jeśli sklep podał osobny numer na drugi etap, wskaż drugiego przewoźnika i wpisz ten numer.

![Dodawanie przesyłki i wybór źródeł](docs/dodawanie.png)

- Kliknij **Wklej zdjęcie** i zezwól na odczyt schowka albo użyj **Ctrl+V** bez dodatkowej zgody. Jeśli przeglądarka nie przekazuje skopiowanego pliku, wybierz **Kopiuj obraz** w ShareX lub **Wybierz plik** w formularzu.
- Pozostaw tymczasowe karty przewoźników w tle do zakończenia odczytu.
- Kliknij zdarzenie z rozpoznanym miastem, by przybliżyć mapę. Daty uwzględniają strefę czasową przeglądarki.

### Powiadomienia i automatyczne sprawdzanie

Nowa instalacja sprawdza status co godzinę. Aktualizacja zachowuje zapisane ustawienia. W ustawieniach znajdziesz opcję **Powiadamiaj o zmianie statusu przesyłki**. Wybierz odstęp między sprawdzeniami – 15 minut, godzinę, 3 lub 6 godzin. Odznaczenie pola wyłącza sprawdzanie w tle i powiadomienia. Przycisk „Odśwież” pozostaje dostępny. Po aktualizacji sprawdzanie w tle jest włączone, jeśli wcześniej były włączone powiadomienia. Po rozpoznaniu doręczenia rozszerzenie przestaje automatycznie sprawdzać tę paczkę. Przesyłki gotowe do odbioru nadal są monitorowane.

![Ustawienia powiadomień](docs/ustawienia.png)

[Widok historii w wąskim oknie](docs/historia.png) · [Instrukcja szczegółowa](extension/START.txt) · [Prywatność i uprawnienia](PRIVACY.md)

## Źródła i ograniczenia

Cainiao i DPD Polska korzystają z odczytu widocznej treści stron. InPost Polska korzysta z publicznego API ShipX. Pozostałe integracje używają strony 17TRACK, m.in. dla DHL, Poczty Polskiej, ORLEN Paczki, GLS, UPS, FedEx, Allegro, Packeta, YunExpress, Yanwen i 4PX.

Odczyt wielu operatorów jest eksperymentalny. Zmiany układu strony, języka, wymóg dodatkowej weryfikacji lub brak danych mogą zatrzymać aktualizację. Każdy przewoźnik udostępnia inny zakres informacji. Nie wszystkie integracje sprawdzono na rzeczywistych paczkach.

Mapa działa lokalnie. Punkty odpowiadają przybliżonym lokalizacjom miejscowości. Gdy zdarzenie eksportowe nie zawiera nowej miejscowości, jego etykieta może pojawić się przy ostatnim rozpoznanym miejscu tego samego przewoźnika. Źródłową kolejność skanów znajdziesz w historii.

## Rozwój i testy

Projekt używa Manifest V3 i zwykłego JavaScriptu. Nie wymaga kompilacji. Uruchom `node --test tests/*.test.cjs` z katalogu repozytorium (Node.js 20+). Testy używają danych syntetycznych i działają bez połączenia z przewoźnikami.

Przed zgłoszeniem błędu zamaskuj numery przesyłek, adresy i dane kontaktowe. Nie dołączaj plików HAR ani danych logowania.

## Dane geograficzne

- [Natural Earth](https://www.naturalearthdata.com/) – granice, domena publiczna, za pośrednictwem GeoPandas.
- [GeoNames](https://www.geonames.org/) – miejscowości, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), za pośrednictwem geonamescache. Wybrano część pól i zaokrąglono współrzędne.
- [Wikidata Q14474982](https://www.wikidata.org/wiki/Q14474982) – przybliżone dopasowanie Changdong Town, CC0.

Niezależny projekt. Nazwy przewoźników służą do identyfikacji obsługiwanych usług.
