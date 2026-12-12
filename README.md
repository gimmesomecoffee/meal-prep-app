# Meal Planner – planer posiłków

## Opis projektu
Aplikacja webowa dla osoby, która planuje swoje posiłki. Użytkownik zapisuje przepisy (z kaloriami i składnikami), układa je w tygodniowym planie, a aplikacja liczy kalorie na dzień i generuje zsumowaną listę zakupów ze składników zaplanowanych posiłków.

Najważniejsze funkcje:
- CRUD przepisów ze składnikami, wyszukiwanie, filtr kcal, sortowanie, stronicowanie,
- plan tygodnia (śniadanie, lunch, obiad, przekąska) z sumą kcal na dzień,
- lista zakupów z zakresu dat, z odhaczaniem pozycji,
- responsywny układ: górny pasek nawigacji (zwijany na telefonie) i siatka kart.

Główny zasób CRUD: **przepis**. Zasoby powiązane: **składnik** (część przepisu) i **wpis planu** (przepis przypisany do dnia i posiłku).

## Wykorzystane frameworki
| Framework | Wersja | Kategoria | Rola w projekcie | Wykorzystane elementy |
|---|---|---|---|---|
| Next.js | 16.5.1 | A – aplikacja | interfejs i API REST w jednym projekcie | App Router (routing plikowy, strona dynamiczna `/przepisy/[id]`), route handlers (`app/api/**/route.js`), komponenty serwerowe i klienckie, `Suspense`, konfiguracja nagłówków w `next.config.mjs` |
| Bootstrap | 5.3.9 | B – UI | wygląd i responsywność | siatka (`row`/`col`, `row-cols-*`), navbar z rozwijanym menu, karty, modal, breadcrumb, formularze i walidacja (`is-invalid`, `invalid-feedback`), listy (`list-group`), pasek postępu, alerty, spinner, nadpisane zmienne kolorów (motyw granatowo-pomarańczowy) |
| Playwright | 1.65 | C – testy | testy automatyczne | testy E2E w przeglądarce (desktop i mobilny profil Pixel 7), testy API (`request`), `webServer` uruchamiający build produkcyjny |

Dodatkowo: React 19 (wchodzi w skład Next.js) i SQLite przez `better-sqlite3` (trwały zapis danych).

### Dlaczego te frameworki
- **Next.js zamiast Nuxt/SvelteKit**: te same możliwości fullstack, ale React i Next.js były omawiane na zajęciach; jedna aplikacja zawiera UI i API, więc nie jest potrzebny osobny backend.
- **Bootstrap zamiast Tailwind/Material UI**: gotowe komponenty i siatka pozwalają zbudować czytelny, responsywny interfejs bez pisania dużej ilości CSS. Tailwind daje większą kontrolę nad wyglądem, ale wymaga więcej pracy przy każdym elemencie.
- **Playwright zamiast Cypress/Vitest**: jedno narzędzie do testów przeglądarkowych i API, wbudowane profile urządzeń mobilnych oraz automatyczne uruchamianie serwera. Vitest służy głównie do testów jednostkowych, a w tej aplikacji ważniejsze są scenariusze użytkownika.

## Wymagania
- Node.js 24 (na tej wersji aplikacja była rozwijana i testowana),
- npm,
- przy pierwszym uruchomieniu testów: `npx playwright install chromium`.

## Instalacja i uruchomienie
```bash
npm install
cp .env.example .env      # opcjonalnie, domyślne wartości działają bez pliku
npm run dev               # tryb deweloperski: http://localhost:3000
```
Wersja produkcyjna:
```bash
npm run build
npm start                 # http://localhost:3000
```

Zmienne środowiskowe (`.env.example`):

| Zmienna | Opis | Domyślnie |
|---|---|---|
| `DB_FILE` | ścieżka do pliku bazy SQLite | `./mealplanner.db` |

Plik `.env` jest w `.gitignore`, w repozytorium jest tylko `.env.example`. Baza tworzy się automatycznie przy pierwszym uruchomieniu.

### Dane przykładowe (opcjonalnie)
`npm run seed` wczytuje przepisy z `data/recipes.json` i `data/ingredients.json` (katalog `data/` jest w `.gitignore`; dane nie są częścią repozytorium) oraz układa plan na 7 dni od dziś. **Seed czyści istniejące przepisy i plan.** Bez tych plików aplikacja startuje pusta, co nie wpływa na jej działanie ani na testy.

## Uruchomienie testów
```bash
npm test            # wszystkie testy (API + E2E desktop + E2E mobile)
npm run test:api    # tylko testy API
```
Testy same budują aplikację, uruchamiają ją na porcie 3200 z osobną, czyszczoną bazą `test.db` (nie dotykają danych deweloperskich) i zatrzymują ją po zakończeniu.

Testowane scenariusze (29 testów):
- **API**: tworzenie i odczyt (201), błędne dane (400, także niepoprawny JSON i ujemna ilość składnika), nieistniejący zasób (404), PATCH i PUT, usuwanie (204 i ponowne 404), szukanie, filtr kcal, sortowanie, stronicowanie, plan (walidacja daty, posiłku i przepisu), kaskadowe usuwanie wpisów planu, sumowanie składników na liście zakupów, zapytanie z próbą SQL injection.
- **Bezpieczeństwo**: nagłówki bezpieczeństwa i brak `X-Powered-By`, HTML w nazwie przepisu wyświetlany jako tekst.
- **E2E (desktop i telefon)**: dodanie przepisu formularzem, **scenariusz negatywny** (pusty formularz i komunikaty przy polach), dodanie przepisu do planu i zmiana sumy kcal, lista zakupów z odhaczaniem po przeładowaniu, edycja i usunięcie z potwierdzeniem, filtrowanie listy, nawigacja.

## API
Wszystkie odpowiedzi to JSON. Błędy walidacji: `400` z obiektem `errors` (pola), brak zasobu: `404` z `error`.

| Metoda | Ścieżka | Opis | Kody |
|---|---|---|---|
| GET | `/api/recipes` | lista (`q`, `max_kcal`, `sort`, `order`, `page`, `limit`) | 200 |
| POST | `/api/recipes` | dodanie przepisu | 201, 400 |
| GET | `/api/recipes/:id` | przepis ze składnikami | 200, 404 |
| PUT / PATCH | `/api/recipes/:id` | pełna / częściowa edycja | 200, 400, 404 |
| DELETE | `/api/recipes/:id` | usunięcie (wraz ze składnikami i wpisami planu) | 204, 404 |
| GET | `/api/plan?from=&to=` | wpisy planu z nazwą i kcal przepisu | 200, 400 |
| POST | `/api/plan` | dodanie przepisu do planu | 201, 400 |
| DELETE | `/api/plan/:id` | usunięcie wpisu planu | 204, 404 |
| GET | `/api/shopping?from=&to=` | zsumowane składniki z planu w zakresie dat | 200, 400 |

Parametry `/api/recipes`: `q` (nazwa/opis), `max_kcal`, `sort` (`id|name|kcal|created_at`), `order` (`asc|desc`), `page`, `limit` (maks. 100).

Reguły walidacji (serwer): `name` 3-100 znaków, `kcal` liczba całkowita 0-5000, `description` do 2000 znaków, składnik: `name` do 60 znaków, `unit` do 20, `amount` > 0 (maks. 50 składników), `date` w formacie `RRRR-MM-DD`, `meal` jedna z `breakfast|lunch|dinner|snack`.

### Przykład: dodanie przepisu
```bash
curl -X POST localhost:3000/api/recipes -H 'content-type: application/json' \
  -d '{"name":"Owsianka","kcal":486,"ingredients":[{"name":"Płatki","amount":60,"unit":"g"}]}'
```
Odpowiedź `201`:
```json
{"id":1,"name":"Owsianka","description":"","kcal":486,"created_at":"2026-12-08 13:52:23","ingredients":[{"name":"Płatki","amount":60,"unit":"g"}]}
```
Odpowiedź `400` dla `{"name":"x","kcal":-1}`:
```json
{"errors":{"name":"Nazwa musi mieć 3-100 znaków","kcal":"kcal musi być liczbą całkowitą 0-5000"}}
```

### Przykład: lista zakupów
```bash
curl 'localhost:3000/api/shopping?from=2026-12-07&to=2026-12-13'
```
```json
{"from":"2026-12-07","to":"2026-12-13","items":[{"name":"mleko","unit":"ml","amount":300}]}
```

## Bezpieczeństwo
- **Audyt zależności**: `npm audit` – *found 0 vulnerabilities* (stan na 2026-12-08). Audyt warto powtórzyć przed oddaniem.
- **Walidacja po stronie serwera**: każdy endpoint zapisujący dane waliduje typ, długość i zakres niezależnie od formularza. Walidacja w interfejsie służy tylko szybszej informacji dla użytkownika.
- **SQL injection**: wszystkie zapytania są parametryzowane (`?`); nazwy kolumn sortowania pochodzą z białej listy. Jest na to test.
- **XSS**: React escapuje wyświetlane dane; test sprawdza, że HTML z nazwy przepisu nie jest wykonywany. Dodatkowo nagłówek `Content-Security-Policy` w trybie produkcyjnym.
- **Nagłówki**: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, wyłączony `X-Powered-By`.
- **Dane poufne**: brak haseł i kluczy w repozytorium; `.env` w `.gitignore`, wzór w `.env.example`; pliki baz `*.db` i katalog `data/` są ignorowane.
- **Ograniczenia**: aplikacja nie ma logowania ani ograniczenia liczby żądań, więc jest przeznaczona do użytku lokalnego jednego użytkownika. CSP używa `'unsafe-inline'` dla skryptów, bo Next.js wstawia inline-skrypty hydracji.

## Strony aplikacji
| Adres | Strona | Co zawiera |
|---|---|---|
| `/` | Plan tygodnia | podsumowanie kcal tygodnia, karta dla każdego dnia z posiłkami i sumą kcal, dodawanie przepisu przez modal z wyszukiwarką, usuwanie wpisu, zmiana tygodnia |
| `/przepisy` | Lista przepisów | siatka kart, szukanie, filtr maks. kcal, sortowanie, stronicowanie |
| `/przepisy/nowy` | Nowy przepis | formularz z dynamiczną listą składników i walidacją przy polach |
| `/przepisy/[id]` | Szczegóły przepisu (strona dynamiczna) | dane przepisu i składniki, edycja w tym samym formularzu, usuwanie z potwierdzeniem |
| `/zakupy` | Lista zakupów | wybór zakresu dat, zsumowane składniki z planu, odhaczanie (zapamiętywane w `localStorage`) i pasek postępu |

Komponenty wielokrotnego użytku: `AppNavbar`, `RecipeForm` (dodawanie i edycja), `RecipePicker` (modal wyboru przepisu), `RecipeDetail`.

## Zrzuty ekranu
| Plan (komputer) | Przepisy (komputer) |
|---|---|
| ![Plan](docs/screenshots/plan-desktop.png) | ![Przepisy](docs/screenshots/przepisy-desktop.png) |

| Plan (telefon) | Wybór przepisu (telefon) | Zakupy (telefon) |
|---|---|---|
| ![Plan na telefonie](docs/screenshots/plan-mobile.png) | ![Modal](docs/screenshots/modal-mobile.png) | ![Zakupy na telefonie](docs/screenshots/zakupy-mobile.png) |

Zrzuty przedstawiają własne, przykładowe dane.
