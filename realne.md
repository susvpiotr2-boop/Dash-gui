# Telegram Bot Menu Dashboard - Dokumentacja

## Opis projektu

Dashboard do zarządzania menu w bocie Telegram z wizualnym edytorem pozycji oraz kolejnych opcji nastepujacych po kliknieciu. Aplikacja umozliwia takze import schematu menu z kodu PHP istniejacego bota.

## Zrzut ekranu

![Screenshot dzialajacego dashboardu](screenshot.png)

## Funkcjonalnosci

### Wizualny edytor menu
- Tworzenie i edycja nodow menu z przyciskami inline keyboard
- Drag-and-drop przyciskow w ramach wierszy/kolumn
- Wizualne polaczenia miedzy menu (parent -> submenu)
- Undo/redo z debouncowanym snapshotem historii
- Nawigacja miedzy polaczonymi menu przez podwojne klikniecie

### Trzy-panelowy interfejs
- **Lewy panel**: Nawigator drzewa menu z hierarchiczna lista
- **Centrum**: Canvas ReactFlow z customowymi nodami w stylu Telegram
- **Prawy panel**: Edytor wlasciwosci przyciskow (wyswietlany po zaznaczeniu)
- **Gora**: Toolbar z akcjami (Dodaj/Usun/Undo/Redo/Import/Eksport)

### Import z PHP
- Upload pliku przez drag-and-drop lub picker (tylko pliki .php, max 1MB)
- Parser obsluguje wiele wzorcow PHP:
  - Tablice `inline_keyboard`
  - Builder chains `Keyboard::make()->row()`
  - Wywolania `InlineKeyboardButton::make()`
  - Konstruktory `new InlineKeyboardMarkup([...])`
- Inteligentne dopasowanie krawedzi: dopasowuje callbacki przyciskow do etykiet menu
- Podglad przed importem z potwierdzeniem
- Ochrona DoS: max glebokosc nawiasow (200) i dlugosc skanowania (100K znakow)

### Eksport JSON
- Pelny eksport drzewa menu
- Kopiowanie do schowka i pobieranie pliku

## Stack technologiczny

| Komponent | Technologia |
|-----------|-------------|
| Frontend | React 18 + TypeScript + Vite |
| Styling | TailwindCSS (dark theme) |
| Edytor wizualny | ReactFlow |
| State management | Zustand |
| Backend | Express + TypeScript |
| Upload plikow | Multer |
| Testy | Vitest (44 testy) |
| Architektura | Monorepo z npm workspaces |

## Uruchomienie

```bash
# Instalacja zaleznosci
npm install

# Uruchomienie w trybie deweloperskim
npm run dev

# Build produkcyjny
npm run build

# Uruchomienie testow
npm test
```

## Konfiguracja

- `VITE_API_URL` - URL backendu (domyslnie: http://localhost:3001)

## Struktura projektu

```
Dash-gui/
├── frontend/           # React SPA
│   ├── src/
│   │   ├── components/ # Komponenty UI
│   │   ├── store/      # Zustand store
│   │   ├── context/    # React contexts
│   │   └── types/      # Typy TypeScript
│   └── ...
├── backend/            # Express API
│   ├── src/
│   │   ├── services/   # Logika biznesowa (parser PHP)
│   │   └── index.ts    # Serwer Express
│   └── ...
├── screenshot.png      # Zrzut ekranu aplikacji
└── package.json        # Konfiguracja monorepo
```
