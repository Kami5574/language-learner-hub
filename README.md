<div align="center">

# 🌊 ZenLingo

*A calm lofi study space for learning English*

[![pnpm](https://img.shields.io/badge/pnpm-workspaces-blueviolet?logo=pnpm&logoColor=white)](https://pnpm.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6.3-blueviolet?logo=vite&logoColor=white)](https://vite.dev)
[![License](https://img.shields.io/badge/license-MIT-green)](https://opensource.org/licenses/MIT)

**Pomodoro timer · Flashcards & word games · Practice modes · Spotify lofi · AI learning agent · Leaderboard**

</div>

---

## ✨ Features

- 🍅 **Focus Pomodoro** — a lofi-styled timer to structure your study sessions
- 📚 **Vocabulary** — spaced flashcards, plus card-flip and matching games; import your own words (xlsx supported)
- 🗣️ **Practice modes** — listening, speaking, writing & guided practice built on Web Speech
- 🎧 **Lofi radio** — curated Spotify streaming, synced through the Dynamic Island
- 💬 **Daily quotes & podcasts** to keep the session going
- 🤖 **Learning Agent** — an AI tutor that adapts to your level (Gemini)
- 🏆 **Leaderboard** — track your streaks against other learners
- 🔐 **Mock auth mode** — run locally without Firebase credentials, sessions persist to `localStorage`

## 🗂️ Repository layout

This is a pnpm workspace monorepo:

```
artifacts/
├── lofi-study/       # the web app (React + Vite)
├── api-server/       # Node API (Spotify, health, ...)
└── mockup-sandbox/   # design/prototype playground
lib/
├── api-spec/         # OpenAPI spec + codegen config
├── api-client-react/ # generated React client
├── api-zod/          # generated zod schemas
└── db/               # drizzle schema & client
```

## 🚀 Getting started

**Prereqs:** [Node.js](https://nodejs.org) 20+ and [pnpm](https://pnpm.io)

```bash
# 1. install dependencies
pnpm install

# 2. configure the API (artifacts/api-server/.env)
#    SPOTIFY_CLIENT_ID=...
#    SPOTIFY_CLIENT_SECRET=...

# 3. run it (or use ./run.sh)
pnpm --filter @workspace/api-server run dev &   # API on :4000
PORT=3000 BASE_PATH=/ pnpm --filter @workspace/lofi-study run dev   # app on :3000
```

> 💡 Local dev needs `BASE_PATH=/` so Vite serves from the root, and `PORT` to pick the dev-server port.
> No Firebase? The app boots in **mock auth mode** automatically — just log in and go.

### Handy scripts

| Command | What it does |
| --- | --- |
| `pnpm build` | typecheck + build every workspace |
| `pnpm typecheck` | typecheck libs, app & scripts |
| `./run.sh` | start API + app together |
