# Prywatność w Parcelerator24 2.25

## Dane zapisane lokalnie

Rozszerzenie przechowuje listę paczek, numery, nazwy, miniatury, zdarzenia, wybór przewoźników i ustawienia w profilu przeglądarki. Kadr mapy jest zapisywany lokalnie pod kluczem zawierającym numer przesyłki. Funkcja **Usuń** usuwa paczkę i jej kadr. Historia odwiedzonych stron może pozostać w przeglądarce.

## Połączenia zewnętrzne

Zapis i odświeżenie przekazują numer przesyłki do wybranych źródeł. Są to global.cainiao.com, tracktrace.dpd.com.pl, api-shipx-pl.easypack24.net lub t.17track.net. Zwykłe karty korzystają z bieżącego profilu, w tym z jego ustawień i sesji. Zasady prywatności odwiedzanych stron obowiązują również w kartach tymczasowych.

**Ważne przy aktualizacji.** Wcześniej zapisane krajowe przesyłki z jednym źródłem mogą zostać automatycznie sprawdzone w Cainiao przy pierwszym otwarciu po aktualizacji. Jeśli nie chcesz wysyłać tych numerów do Cainiao, usuń je przed aktualizacją. Dla nowych paczek wybierz opcję pominięcia Cainiao w formularzu.

## AliExpress i dodatkowe źródła

Automatyczny odczyt AliExpress jest opcjonalny. Włączenie przełącznika wymaga dostępu do https://*.aliexpress.com/*. Rozszerzenie otwiera w tle listę zamówień i do ośmiu stron śledzenia w bieżącym profilu. Odczytuje identyfikatory zamówień, numery przesyłek i daty zgłoszenia wysyłki. Dopasowanie odbywa się lokalnie. Adresy z identyfikatorami zamówień mogą pozostać w historii przeglądarki. Wyłączenie funkcji cofa opcjonalny dostęp i zachowuje zapisane zdarzenia.

Kliknięcie ikony rozszerzenia na stronie śledzenia AliExpress pozwala również odczytać bieżącą kartę dzięki uprawnieniu activeTab. W trybie automatycznym numer może być dodatkowo przekazany do 17TRACK, a powiązany numer z Cainiao do rozpoznanego przewoźnika lub 17TRACK.

## Uprawnienia

- Dostęp do stron przewoźników i wykonywanie skryptów pozwalają odczytać widoczny tekst statusów.
- Pamięć lokalna zachowuje dane między uruchomieniami.
- Alarmy i powiadomienia służą do opcjonalnego odświeżania w tle. Nazwa paczki i status mogą pojawić się w powiadomieniach systemowych.
- Geolokalizacja działa po kliknięciu odpowiedniego przycisku. Rozszerzenie nie zapisuje współrzędnych urządzenia w historii przesyłek. Wybrane miasto docelowe jest zapisywane. Usługa lokalizacji przeglądarki może korzystać z sieci.
- Opcjonalne uprawnienie `clipboardRead` umożliwia działanie przycisku „Wklej zdjęcie”. Ctrl+V i wybór pliku nie wymagają tej zgody. Odczyt zdjęcia ze schowka następuje po poleceniu wklejenia. Miniatura zostaje w profilu.

Projekt nie używa własnego serwera ani telemetrii.

## Allegro Delivery

Po przyznaniu opcjonalnego dostępu do allegro.pl rozszerzenie wysyła numer przesyłki do strony śledzenia Allegro i odczytuje widoczną historię. Może otworzyć kartę lub okno pomocnicze i rozpoznać otwartą stronę zapisanej przesyłki. Adres z numerem może pozostać w historii przeglądarki.
