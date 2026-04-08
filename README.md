# Tic-Tac-Toe Arena

Clean Tic-Tac-Toe game built with **HTML, CSS, and JavaScript**.

## Features

- Mode picker popup on app start
- Player vs Player mode
- AI vs Human mode with progressive difficulty
- Simple score tracking (X / O / Draw)
- **PWA enabled**:
  - Installable on desktop/mobile
  - Works offline after first successful load

## Files Added for PWA

- `manifest.webmanifest`
- `service-worker.js`
- `icons/icon-192.png`
- `icons/icon-512.png`
- `icons/icon-192-maskable.png`
- `icons/icon-512-maskable.png`

## Run Locally (Required for PWA)

PWA/service worker does **not** work on `file://` open.
Run with a local server:

1. In this folder, run:
   - `python -m http.server 5500`
2. Open:
   - `http://localhost:5500`

## Install as App

1. Open the app in Chrome/Edge.
2. Click the install icon in the address bar (or browser menu -> Install app).

## Notes

- If you update cached files and want a clean refresh, hard reload once (`Ctrl + F5`).
- Service worker scope is project root (`./`).
