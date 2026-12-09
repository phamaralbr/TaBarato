# Project Rules: TáBarato

## Stack & Architecture

- **Framework:** Next.js (App Router) with strict TypeScript (`strict: true`).
- **Styling:** Tailwind CSS (Mobile-First responsive design).
- **Database:** SQLite via Prisma ORM.
- **Separation of Concerns:** All business logic, domain rules, and calculations (e.g., Haversine distance, offer expiration rules, vote deduplication) MUST be isolated as pure functions inside `src/services/`. Never embed business logic inside API route handlers or React UI components.
- **Keep It Minimal:** Do not introduce external paid APIs, authentication providers, or unrequested abstractions. Keep operational cost at zero.
- **Language & Locale:** All user-facing UI text, labels, placeholders, error messages, and currency formatting (`R$ 0,00`) MUST be in Brazilian Portuguese (pt-BR). Keep code, variables, comments, and database fields in English.
- **Design System:** High-contrast Emerald Economy minimalism (`#F8FAFC` canvas, `#FFFFFF` flat cards with `1px solid #E2E8F0` borders, `#059669` primary brand accent, `#047857` hover, `#ECFDF5` soft active pill tint, `Plus Jakarta Sans` headings/tabular-nums prices + `Inter` body, compact horizontal cards with minimalist `1.5px`-stroke net-score stepper pill, horizontal nearby store filter chips, and light frosted-glass floating pill bottom navbar `bg-white/80 backdrop-blur-xl`).
- **Brand Identity:** Official Verified Checkmark Price Tag vector mark in `src/components/BrandLogo.tsx` (emerald `#10B981`→`#047857` squircle with white tilted tag and checkmark cutout), synced with `src/app/icon.svg`, `src/app/apple-icon.svg`, and `src/app/manifest.ts`.

## Quality & Verification (Harness)

- **Unit Testing:** Every service file in `src/services/` MUST have corresponding unit tests using Vitest covering happy paths and edge cases.
- **Deterministic Gates:** Never consider a task complete without running `npm test` (all tests passing) and `npm run build` (zero TypeScript or build errors).
- **Visual Verification:** Whenever creating or modifying UI screens, launch the app in the integrated browser, verify the user flow end-to-end, and ensure there are zero console or runtime errors.
