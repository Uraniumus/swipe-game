# Swipe Party 💘

A real-time party game for a group hanging out in the same room. The host loads up photos of people (classmates, coworkers, whoever), runs the game on a shared screen, and friends join from their own phones with a room code to swipe each card left or right — Tinder-style. At the end, a leaderboard shows who got the most likes and who got the most dislikes.

## Features

- **No accounts, just a room code** — the host creates a room, friends join with a 5-character code or a QR code. Everything lives for the lifetime of the room.
- **Host-controlled flow** — a "lobby" screen with the room code/QR/link, a shared "TV" screen during play, and a results screen at the end, all driven from one page (`/host/[code]`).
- **Real drag-to-swipe** — on a player's phone, dragging the card right/left reveals a heart/cross overlay that fades in with the drag distance; releasing past the threshold casts the vote with a fling-out animation. Buttons work too.
- **Live reactions** — every swipe pops a floating ❤️/💔 bubble on the shared screen in real time.
- **Rich profiles** — name, age, location, education and a free-text description, plus any number of host-defined custom fields (e.g. "Looking for", "Fun fact") — add as many as you want, they only show up if filled in.
- **Multi-photo slideshow** — a person can have several photos. Instead of separate cards, they get a single round where the photo auto-cycles every 5 seconds, synced across the host screen and every phone.
- **Photo cropping** — photos are cropped to a 3:4 portrait frame right when they're uploaded, so nothing gets stretched or cut off oddly later.
- **Live editing, mid-game** — open "Settings" in a new tab (from the lobby or the game screen) to add, edit, or delete people and photos while the game is already running. New people are queued into the current round order immediately; deleting whoever's currently on screen gracefully skips to the next one.
- **Results by person, not by photo** — likes/dislikes are aggregated per person, so someone with 3 photos still gets one leaderboard entry.
- **Multi-language UI** — English by default, Russian included, with a language switcher in the corner. All UI copy lives in one dictionary (`app/i18n/`), so adding another language is just adding another file.

## Tech stack

- [Nuxt 4](https://nuxt.com) (Vue 3 + TypeScript) for both the frontend and the backend (Nitro).
- Native WebSockets (via Nitro's built-in `crossws` integration) for real-time sync between the host screen and every player — no external real-time service.
- No database. Room state lives in server memory for the lifetime of the process; uploaded photos are written to a temp directory on disk.
- [`vue-advanced-cropper`](https://github.com/norserium/vue-advanced-cropper) for the photo crop step, [`qrcode`](https://github.com/soldair/node-qrcode) for the lobby's QR code.

## Getting started

Requires Node 18+ and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Production build

```bash
npm run build
node .output/server/index.mjs
```

## How to play

1. From the landing page, click **Create a game** (or go to `/host`).
2. Add each person: name and photo are enough, everything else (age, location, education, description, custom fields) is optional. A person can have multiple photos.
3. Once you have at least one person, move on to the **lobby** — it shows the room code, a shareable link, and a QR code.
4. Friends open the link (or scan the QR / enter the code at `/`) and join with their name from their own phone.
5. Hit **Start game**. The current person's photo shows on the shared screen; players swipe on their phones and reactions pop up live.
6. Use **Next** to move through rounds. After the last one, everyone sees the **results** — most liked and most hated.
7. Need to fix a typo or add a latecomer mid-game? Open **Settings** (in the lobby or on the game screen) — it opens in a new tab and lets you manage people without interrupting the game in the other tab.

## Project structure

```
app/
  pages/
    index.vue              landing page (join by code / create a game)
    host/
      index.vue             creates a room, redirects to its setup page
      [code]/
        setup.vue            add/edit/delete people & photos (also used for live mid-game editing)
      [code].vue              lobby → shared "TV" screen → results, driven by room status
    play/[code].vue          player: join → waiting room → swipe → results
  components/                PersonCard (with the photo slideshow), PersonEditorModal,
                              ReactionBubbles, ResultsBoard, PhotoCropper, QrCode, LocaleSwitch
  composables/
    useRoomSocket.ts          WebSocket client + reactive room state
    useI18n.ts                 t() / locale switching
  i18n/                       en.ts / ru.ts dictionaries
server/
  api/rooms/...               REST endpoints: create room, manage people/photos, start/advance the game
  routes/ws.ts                 WebSocket handler (join, swipe, live broadcasts)
  routes/uploads/[code]/[file] serves uploaded photos
  utils/roomStore.ts           in-memory room/person/vote state and game logic
shared/types.ts                types shared between client and server
```

## Notes

- Room state is entirely in-memory — restarting the server clears every active room.
- Uploaded photos are stored outside the project directory (the OS temp dir) so they don't get picked up by the dev server's file watcher; they're deleted automatically when a photo or person is removed.
