export type OfferStatus = "ACTIVE" | "EXPIRED";
export type VoteType = "UP" | "DOWN";
export type OfferSortMode = "HOTTEST" | "NEAREST" | "RECENT";

export const EXPIRATION_REPORTS_THRESHOLD = 3;
export const FRESH_OFFER_MAX_AGE_MS = 3 * 60 * 60 * 1000;
export const DEFAULT_AUTHOR_NAME = "Vizinho Anônimo";

/**
 * Formats a numeric price in Brazilian Real (e.g. "R$ 12,99").
 */
export function formatPriceBRL(price: number): string {
  const safePrice = Number.isFinite(price) ? price : 0;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  })
    .format(safePrice)
    .replace(/\u00A0/g, " ");
}

/**
 * Formats an ISO timestamp as a concise pt-BR relative time (e.g. "agora", "há 12m", "há 2h", "há 3d").
 */
export function formatRelativeTimePtBR(
  isoDate: string,
  now: Date = new Date()
): string {
  const created = new Date(isoDate);
  if (Number.isNaN(created.getTime())) {
    return "agora";
  }

  const diffSeconds = Math.max(
    0,
    Math.floor((now.getTime() - created.getTime()) / 1000)
  );

  if (diffSeconds < 60) {
    return "agora";
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `há ${diffMinutes} min`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `há ${diffHours}h`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return `há ${diffDays}d`;
}

/**
 * Returns true when an offer was posted less than 3 hours ago.
 */
export function isFreshOffer(
  isoDate: string,
  now: Date = new Date()
): boolean {
  const created = new Date(isoDate);
  if (Number.isNaN(created.getTime())) {
    return false;
  }
  const ageMs = now.getTime() - created.getTime();
  return ageMs >= 0 && ageMs < FRESH_OFFER_MAX_AGE_MS;
}

/**
 * Filters offers in real time by productName or storeName.
 */
export function filterOffersBySearch<
  T extends { productName: string; storeName: string },
>(offers: readonly T[], query: string): T[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...offers];
  }
  return offers.filter(
    (offer) =>
      offer.productName.toLowerCase().includes(normalized) ||
      offer.storeName.toLowerCase().includes(normalized)
  );
}

/**
 * Extracts unique non-empty store names from offers in order of appearance.
 */
export function extractUniqueStores<T extends { storeName: string }>(
  offers: readonly T[]
): string[] {
  const seen = new Set<string>();
  const stores: string[] = [];
  for (const offer of offers) {
    const trimmed = offer.storeName.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      stores.push(trimmed);
    }
  }
  return stores;
}

export interface StoreSummary {
  storeName: string;
  offerCount: number;
}

/**
 * Groups offers by storeName and returns alphabetical summaries with offer counts.
 */
export function summarizeStores<T extends { storeName: string }>(
  offers: readonly T[]
): StoreSummary[] {
  const counts = new Map<string, number>();
  for (const offer of offers) {
    const trimmed = offer.storeName.trim();
    if (trimmed) {
      counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([storeName, offerCount]) => ({ storeName, offerCount }))
    .sort((a, b) => a.storeName.localeCompare(b.storeName, "pt-BR"));
}

/**
 * Filters store summaries by a search query.
 */
export function filterStoreSummaries(
  stores: readonly StoreSummary[],
  query: string
): StoreSummary[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...stores];
  }
  return stores.filter((s) => s.storeName.toLowerCase().includes(normalized));
}

/**
 * Filters offers by exact storeName when a store chip is selected.
 */
export function filterOffersByStore<T extends { storeName: string }>(
  offers: readonly T[],
  selectedStore: string | null
): T[] {
  if (!selectedStore) {
    return [...offers];
  }
  return offers.filter((offer) => offer.storeName.trim() === selectedStore);
}

/**
 * Builds the pre-formatted WhatsApp share message for an offer.
 */
export function buildWhatsAppShareText(offer: {
  storeName: string;
  productName: string;
  price: number;
}): string {
  return `Olha esse preço no ${offer.storeName}: ${offer.productName} por ${formatPriceBRL(offer.price)} — vi no TáBarato!`;
}

/**
 * Sorts and optionally filters offers by active status and sort mode.
 * - HOTTEST: active offers first, then highest thermometerScore, then nearest distance.
 * - NEAREST: nearest distance first, then highest thermometerScore.
 * - RECENT: newest createdAt descending.
 */
export function sortAndFilterOffers<
  T extends {
    status: string;
    thermometerScore: number;
    distanceKm?: number;
    createdAt: string;
  },
>(
  offers: readonly T[],
  sortMode: OfferSortMode,
  activeOnly: boolean = false
): T[] {
  const filtered = activeOnly
    ? offers.filter((offer) => offer.status === "ACTIVE")
    : [...offers];

  return filtered.sort((a, b) => {
    if (sortMode === "RECENT") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }

    if (sortMode === "HOTTEST") {
      if (a.status !== b.status) {
        return a.status === "ACTIVE" ? -1 : 1;
      }
      if (b.thermometerScore !== a.thermometerScore) {
        return b.thermometerScore - a.thermometerScore;
      }
      return (a.distanceKm ?? 0) - (b.distanceKm ?? 0);
    }

    const distDiff = (a.distanceKm ?? 0) - (b.distanceKm ?? 0);
    if (distDiff !== 0) {
      return distDiff;
    }
    return b.thermometerScore - a.thermometerScore;
  });
}

export interface VoteCalculationInput {
  currentUpvotes: number;
  currentDownvotes: number;
  existingVoteType: VoteType | null;
  newVoteType: VoteType;
}

export interface VoteCalculationResult {
  action: "CREATED" | "SWITCHED" | "REJECTED_DUPLICATE";
  changed: boolean;
  upvotes: number;
  downvotes: number;
}

export interface ExpirationReportInput {
  currentExpiredReports: number;
  currentStatus: OfferStatus;
  alreadyReported: boolean;
}

export interface ExpirationReportResult {
  action: "REPORTED" | "REJECTED_DUPLICATE";
  changed: boolean;
  expiredReports: number;
  status: OfferStatus;
}

/**
 * Determines offer status based on independent "Acabou" stock/promo reports.
 * An ACTIVE offer transitions to EXPIRED when expiredReports >= 3.
 * Once EXPIRED, it remains EXPIRED.
 */
export function resolveOfferStatus(
  expiredReports: number,
  currentStatus: OfferStatus = "ACTIVE"
): OfferStatus {
  if (currentStatus === "EXPIRED") {
    return "EXPIRED";
  }
  if (expiredReports >= EXPIRATION_REPORTS_THRESHOLD) {
    return "EXPIRED";
  }
  return "ACTIVE";
}

/**
 * Computes net thermometer score (upvotes - downvotes).
 */
export function computeThermometerScore(upvotes: number, downvotes: number): number {
  return upvotes - downvotes;
}

/**
 * Applies a price-quality vote ("Tá valendo" / "Não tá valendo") without inflating totals.
 * Price votes only affect thermometer counts and never expire an offer.
 */
export function applyVote(input: VoteCalculationInput): VoteCalculationResult {
  const { currentUpvotes, currentDownvotes, existingVoteType, newVoteType } =
    input;

  if (existingVoteType === newVoteType) {
    return {
      action: "REJECTED_DUPLICATE",
      changed: false,
      upvotes: currentUpvotes,
      downvotes: currentDownvotes,
    };
  }

  let upvotes = currentUpvotes;
  let downvotes = currentDownvotes;
  let action: "CREATED" | "SWITCHED";

  if (existingVoteType === null) {
    action = "CREATED";
    if (newVoteType === "UP") {
      upvotes += 1;
    } else {
      downvotes += 1;
    }
  } else {
    action = "SWITCHED";
    if (existingVoteType === "UP" && newVoteType === "DOWN") {
      upvotes = Math.max(0, upvotes - 1);
      downvotes += 1;
    } else {
      downvotes = Math.max(0, downvotes - 1);
      upvotes += 1;
    }
  }

  return {
    action,
    changed: true,
    upvotes,
    downvotes,
  };
}

/**
 * Applies an independent "Acabou" stock/promo report from a deviceId.
 * Duplicate reports from the same deviceId are rejected without inflating expiredReports.
 * Transitions ACTIVE -> EXPIRED when expiredReports >= 3.
 */
export function applyExpirationReport(
  input: ExpirationReportInput
): ExpirationReportResult {
  const { currentExpiredReports, currentStatus, alreadyReported } = input;

  if (alreadyReported) {
    return {
      action: "REJECTED_DUPLICATE",
      changed: false,
      expiredReports: currentExpiredReports,
      status: currentStatus,
    };
  }

  const expiredReports = currentExpiredReports + 1;
  const status = resolveOfferStatus(expiredReports, currentStatus);

  return {
    action: "REPORTED",
    changed: true,
    expiredReports,
    status,
  };
}

export interface NewOfferInput {
  productName: string;
  price: number;
  storeName: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
}

export type ValidationResult<T> =
  | { valid: true; data: T }
  | { valid: false; error: string };

/**
 * Validates and normalizes new offer payload.
 */
export function validateNewOfferInput(
  input: Partial<NewOfferInput>
): ValidationResult<NewOfferInput> {
  const productName = input.productName?.trim() ?? "";
  if (!productName) {
    return { valid: false, error: "O nome do produto é obrigatório." };
  }

  const storeName = input.storeName?.trim() ?? "";
  if (!storeName) {
    return { valid: false, error: "O nome do supermercado é obrigatório." };
  }

  const imageUrl = input.imageUrl?.trim() ?? "";
  if (!imageUrl) {
    return { valid: false, error: "A foto da oferta é obrigatória." };
  }

  if (typeof input.price !== "number" || !Number.isFinite(input.price) || input.price <= 0) {
    return { valid: false, error: "O preço deve ser um valor positivo." };
  }

  if (
    typeof input.latitude !== "number" ||
    !Number.isFinite(input.latitude) ||
    input.latitude < -90 ||
    input.latitude > 90
  ) {
    return { valid: false, error: "Latitude válida (-90 a 90) é obrigatória." };
  }

  if (
    typeof input.longitude !== "number" ||
    !Number.isFinite(input.longitude) ||
    input.longitude < -180 ||
    input.longitude > 180
  ) {
    return { valid: false, error: "Longitude válida (-180 a 180) é obrigatória." };
  }

  return {
    valid: true,
    data: {
      productName,
      price: Math.round(input.price * 100) / 100,
      storeName,
      imageUrl,
      latitude: input.latitude,
      longitude: input.longitude,
    },
  };
}

export interface NewCommentInput {
  authorName?: string;
  text: string;
}

/**
 * Validates and normalizes a new comment payload.
 */
export function validateCommentInput(
  input: Partial<NewCommentInput>
): ValidationResult<{ authorName: string; text: string }> {
  const text = input.text?.trim() ?? "";
  if (!text) {
    return { valid: false, error: "O texto do comentário é obrigatório." };
  }

  const authorName = input.authorName?.trim() || DEFAULT_AUTHOR_NAME;

  return {
    valid: true,
    data: {
      authorName,
      text,
    },
  };
}
