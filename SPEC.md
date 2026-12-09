# Spec Lean: MVP TáBarato

## 1. Overview & Scope

A mobile-first collaborative web app (Pelando/Waze style) where local shoppers post real-time photos of discounted products at nearby supermarkets. Zero operational cost, no mandatory login (rate/vote control handled via an anonymous `deviceId` stored in `localStorage`).

**Out of Scope (Do NOT build):** User authentication/OAuth, AI receipt/label OCR, admin dashboards, paid map APIs (e.g., Google Maps).

## 2. Data Model (Prisma / SQLite)

- `Store`:
    - `id`: String (UUID, primary key)
    - `name`: String
    - `normalizedName`: String
    - `latitude`: Float
    - `longitude`: Float
    - `createdAt`: DateTime (default `now()`)
- `Offer`:
    - `id`: String (UUID, primary key)
    - `productName`: String
    - `price`: Float
    - `storeName`: String
    - `storeId`: String (optional relation to `Store`)
    - `imageUrl`: String
    - `latitude`: Float
    - `longitude`: Float
    - `upvotes`: Int (default `0`)
    - `downvotes`: Int (default `0`)
    - `expiredReports`: Int (default `0`)
    - `status`: String (`"ACTIVE"` | `"EXPIRED"`, default `"ACTIVE"`)
    - `createdAt`: DateTime (default `now()`)
- `Vote`:
    - `id`: String (UUID, primary key)
    - `offerId`: String (relation to `Offer`)
    - `deviceId`: String
    - `type`: String (`"UP"` | `"DOWN"`)
    - _(Unique constraint on `[offerId, deviceId]` so one device can only vote once per offer)_
- `ExpirationReport`:
    - `id`: String (UUID, primary key)
    - `offerId`: String (relation to `Offer`)
    - `deviceId`: String
    - `createdAt`: DateTime (default `now()`)
    - _(Unique constraint on `[offerId, deviceId]` so one device can only report expiration once per offer)_
- `Comment`:
    - `id`: String (UUID, primary key)
    - `offerId`: String (relation to `Offer`)
    - `authorName`: String (default `"Anonymous Neighbor"`)
    - `text`: String
    - `createdAt`: DateTime (default `now()`)

## 3. Business Rules (Given / When / Then)

- **Scenario 1: Proximity Filtering & Distance Calculation**
    - _Given_ active offers with latitude/longitude and the user's current coordinates
    - _When_ the feed loads with a radius filter (default `10km`, options: `2km`, `5km`, `10km`, `25km`)
    - _Then_ `geo.service.ts` computes exact distances via the Haversine formula, filters out offers outside the radius, and displays the distance on each card (e.g., `"1.2 km"`).
- **Scenario 2: Posting a New Offer**
    - _Given_ a user on the "Post Offer" form with an uploaded photo, product name, price, store name, and GPS coordinates
    - _When_ they submit the form
    - _Then_ the image is saved locally to `public/uploads/`, the offer is created with status `ACTIVE`, and it immediately appears in the feed.
- **Scenario 3: Unified Net-Score Stepper & Detail-Only Stock Expiration**
    - _Given_ an `ACTIVE` offer
    - _When_ a user taps `▲` (up) or `▼` (down) on the unified net-score stepper pill (`[ ▲ 12 ▼ ]`), it updates `upvotes`/`downvotes` and the net score (`upvotes - downvotes`) without changing the offer's `ACTIVE` status.
    - _When_ a user opens the Offer Detail view and taps `"🚨 Avisar que acabou"` (without displaying the report count in the UI) and `expiredReports` reaches **3 or more** unique `deviceId` reports (`expiredReports >= 3`), `offer.service.ts` automatically transitions the offer's status to `EXPIRED`, and the feed visually marks it as `ENCERRADA`/dimmed with a grayscale thumbnail.
- **Scenario 4: Duplicate Vote & Expiration Report Prevention**
    - _Given_ a `deviceId` that has already voted or reported expiration on a specific `offerId`
    - _When_ the same `deviceId` submits another vote or `"Acabou"` report on that offer
    - _Then_ the service prevents duplicate counting (rejecting duplicate identical votes/reports and switching opposite votes cleanly without inflating totals).

## 4. Verification Checklist (Final Gate)

- [ ] SQLite database configured and Prisma migrations applied cleanly.
- [ ] `src/services/geo.service.ts` implemented with Haversine formula and 100% covered by Vitest unit tests.
- [ ] `src/services/offer.service.ts` implemented with 3-action system (price thermometer votes + auto-expiration at `expiredReports >= 3`) and duplicate vote/report handling, 100% covered by Vitest unit tests.
- [ ] Local image upload endpoint working and saving files to `public/uploads/`.
- [ ] Mobile-first feed UI working with browser GPS + a **"Use Simulated Location"** fallback button (so desktop users and automated browser tests work without hardware GPS).
- [ ] Offer detail view/modal with working comments list and form.
- [ ] `npm test` and `npm run build` pass with zero errors.
