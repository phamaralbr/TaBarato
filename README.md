# TáBarato

A mobile-first, collaborative local price radar where shoppers share real-time photos of supermarket deals nearby, with zero operational cost and no login required.

**Live Demo:** [https://phamaralbr.github.io/TaBarato/](https://phamaralbr.github.io/TaBarato/) (client-side demo using `localStorage`)

<p align="center">
  <img src="docs/screenshots/feed.jpg" alt="TáBarato Mobile Feed" width="260" />
  <img src="docs/screenshots/offer-detail.jpg" alt="TáBarato Offer Detail" width="260" />
</p>

## Features

- **Proximity Feed:** Computes exact Haversine distances and filters offers by radius (`2 km`, `5 km`, `10 km`, `25 km`), with a **Usar Localização Simulada** fallback (`-15.8697, -47.7967`, Brasília - DF).
- **Search & Sorting:** Real-time search by product or store, searchable market filter inside **Filtros**, and 3 sort modes (**Mais Baratos**, **Mais Perto**, **Recentes**).
- **Net-Score Stepper & Stock Expiration:** Anonymous `deviceId` voting (`▲` / `▼`) for price quality, plus an independent **"Avisar que acabou"** action in the detail sheet that automatically marks an offer as `ENCERRADA` after 3 unique reports.
- **Canonical Store Directory:** Proximity-ranked store picker with name normalization and near-duplicate detection (`0.5 km`) to keep market names consistent.
- **Comments & Sharing:** Neighbor comments and one-tap WhatsApp sharing.

## Tech Stack

- **Framework:** Next.js (App Router) + TypeScript (`strict: true`)
- **Styling:** Tailwind CSS (`Plus Jakarta Sans` + `Inter`)
- **Database:** SQLite via Prisma ORM
- **Testing:** Vitest

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```

3. **Initialize SQLite database & seed sample Brasília offers:**
   ```bash
   npx prisma db push
   npx prisma db seed
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

- `npm run dev`: Start development server
- `npm run build`: Build for production
- `npm run start`: Start production server
- `npm test`: Run Vitest unit tests
