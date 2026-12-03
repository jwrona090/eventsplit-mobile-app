# EventSplit — Mobilna aplikacja do zarządzania wydarzeniami grupowymi, zadaniami i rozliczeniami

Wieloplatformowa aplikacja mobilna wspomagająca planowanie oraz realizację wydarzeń organizowanych przez grupy osób. Łączy w jednym miejscu koordynację zadań, zarządzanie uczestnikami oraz automatyczne rozliczanie wspólnych wydatków. Projekt powstał jako praca dyplomowa inżynierska na kierunku Informatyka na Politechnice Świętokrzyskiej.

---

## Główne funkcjonalności

- **Uwierzytelnianie użytkowników i trwałość sesji:** Rejestracja i logowanie oparte o Supabase Auth (JWT), automatyczne tworzenie profilu w tabeli `public.users` przy pomocy wyzwalacza (triggera) SQL oraz zapamiętywanie sesji na urządzeniu z wykorzystaniem `AsyncStorage`.
- **Zarządzanie wydarzeniami i rolami:** Tworzenie przestrzeni wydarzeń, zapraszanie zarejestrowanych użytkowników po adresie e-mail, przypisywanie ról (`admin` / `member`) oraz bezpieczne usuwanie uczestników wraz z automatycznym czyszczeniem ich zadań i udziałów w wydatkach.
- **Moduł zadań (CRUD):** Tworzenie, przypisywanie do konkretnych uczestników, filtrowanie oraz oznaczanie zadań jako ukończone (z obsługą powiadomień push).
- **Śledzenie wydatków i automatyczne rozliczenia:** Rejestrowanie wspólnych kosztów, podział wydatków na uczestników, przegląd historii transakcji oraz bieżące wyliczanie indywidualnego salda (*Do zwrotu* lub *Twój dług*).
- **Responsywny interfejs mobilny:** Interfejs zbudowany w oparciu o bibliotekę React Native Paper, przetestowany na ekranach smartfonów i tabletów.

---

## Stos technologiczny

- **Frontend:** React Native, Expo, JavaScript / TypeScript, React Native Paper
- **Backend i baza danych (BaaS):** Supabase (Auth, PostgREST API, PostgreSQL, Storage)
- **Narzędzia dodatkowe:** AsyncStorage, Expo Push Notifications, Android Studio Emulator, Expo Go

---

## Architektura bazy danych

Relacyjny schemat w bazie **PostgreSQL** składa się z 6 powiązanych tabel, które zapewniają spójność danych dzięki kluczom obcym i relacjom wiele-do-wielu:

- `users` — publiczne profile użytkowników powiązane w relacji 1:1 z tabelą `auth.users` przez trigger SQL.
- `events` — informacje o utworzonych wydarzeniach oraz ich właścicielach (`owner_id`).
- `event_participants` — tabela pośrednicząca łącząca użytkowników z wydarzeniami wraz z określeniem roli.
- `tasks` — lista zadań przypisanych do wydarzenia (`event_id`), z flagą ukończenia (`is_completed`) i osobą odpowiedzialną (`assignee_id`).
- `expenses` — zarejestrowane wydatki grupowe, kwoty, płatnicy (`payer_id`) oraz opcjonalne linki do paragonów.
- `expense_shares` — szczegółowy podział każdego wydatku na poszczególnych uczestników wydarzenia.

---

## Struktura projektu

```text
EventSplit/
├── App.js                  # Punkt wejścia, nawigacja oraz nasłuchiwanie sesji Supabase
├── app.json                # Konfiguracja projektu Expo
├── index.js                # Rejestracja głównego komponentu aplikacji
├── lib/
│   └── supabase.js         # Inicjalizacja klienta Supabase z obsługą AsyncStorage
├── assets/                 # Ikony aplikacji i ekrany powitalne
└── .env.example            # Szablon zmiennych środowiskowych
```

---

## Uruchomienie projektu lokalnie

### Wymagania wstępne
- Node.js (zalecana wersja LTS)
- Expo CLI / aplikacja Expo Go (lub emulator w Android Studio)
- Projekt w usłudze Supabase ze skonfigurowanym schematem bazy PostgreSQL

### Instalacja krok po kroku

1. **Sklonuj repozytorium:**
   ```bash
   git clone https://github.com/jwrona090/EventSplit.git
   cd EventSplit
   ```

2. **Zainstaluj zależności:**
   ```bash
   npm install
   ```

3. **Skonfiguruj zmienne środowiskowe:**
   Utwórz w głównym katalogu plik `.env` na podstawie `.env.example`:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=adres_twojego_projektu_supabase
   EXPO_PUBLIC_SUPABASE_ANON_KEY=twój_klucz_publiczny_supabase
   ```

4. **Uruchom aplikację:**
   ```bash
   npx expo start
   ```
   Zeskanuj kod QR w aplikacji **Expo Go** na telefonie lub naciśnij `a`, aby uruchomić projekt na emulatorze Androida.

---

## Testowanie i weryfikacja

Aplikacja została zweryfikowana za pomocą testów funkcjonalnych (metodą czarnej skrzynki) oraz bezpośredniej kontroli rekordów w bazie Supabase:
- Rejestracja konta i synchronizacja profilu przez wyzwalacz SQL (`TC-01`)
- Tworzenie wydarzenia i automatyczne nadawanie roli administratora (`TC-02`)
- Wyszukiwanie uczestników po e-mailu i blokada duplikatów (`TC-03`)
- Tworzenie zadań i przypisywanie ich do członków wydarzenia (`TC-04`)
- Dodawanie wydatków, równy podział kosztów oraz przeliczanie sald (`TC-05`, `TC-06`)
- Kaskadowe usuwanie zadań i udziałów finansowych przy usuwaniu uczestnika z grupy
- Responsywność interfejsu na emulatorach smartfonu (Pixel 6 Pro) oraz tabletu (Pixel Tablet)

---

## Autor

**Jakub Wrona**  
GitHub: [@jwrona090](https://github.com/jwrona090)