import {
  calculateHaversineDistanceKm,
  formatDistanceKm,
  type Coordinates,
} from "./geo.service";
import type { ValidationResult } from "./offer.service";

export const NEARBY_DUPLICATE_RADIUS_KM = 0.5;

const FILLER_TOKENS = new Set([
  "supermercado",
  "supermercados",
  "mercado",
  "mercados",
  "hipermercado",
  "minimercado",
  "mini",
  "loja",
  "de",
  "do",
  "da",
  "dos",
  "das",
]);

function stripDiacritics(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/**
 * Normalizes a supermarket name for deduplication and matching:
 * lowercases, strips accents/punctuation, and drops common filler words.
 */
export function normalizeStoreName(name: string): string {
  const cleaned = stripDiacritics(name)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .trim();

  if (!cleaned) return "";

  const tokens = cleaned
    .split(/\s+/)
    .filter((token) => token.length > 0 && !FILLER_TOKENS.has(token));

  return tokens.length > 0 ? tokens.join(" ") : cleaned.replace(/\s+/g, " ");
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  return dp[m][n];
}

/**
 * Returns true if two store names are likely variations of the same market.
 */
export function isSimilarStoreName(a: string, b: string): boolean {
  const normA = normalizeStoreName(a);
  const normB = normalizeStoreName(b);

  if (!normA || !normB) return false;
  if (normA === normB) return true;

  const compactA = normA.replace(/\s+/g, "");
  const compactB = normB.replace(/\s+/g, "");
  if (compactA === compactB) return true;

  if (
    Math.min(compactA.length, compactB.length) >= 4 &&
    (compactA.includes(compactB) || compactB.includes(compactA))
  ) {
    return true;
  }

  if (Math.min(compactA.length, compactB.length) >= 5) {
    return levenshteinDistance(compactA, compactB) <= 2;
  }

  return false;
}

export interface StoreCandidate extends Coordinates {
  id: string;
  name: string;
  normalizedName: string;
}

export type RankedStore<T> = T & {
  distanceKm: number | null;
  formattedDistance: string | null;
};

/**
 * Finds existing stores within maxDistanceKm whose names match or resemble candidateName.
 */
export function findNearbyDuplicateStores<T extends StoreCandidate>(
  stores: readonly T[],
  candidateName: string,
  location: Coordinates,
  maxDistanceKm: number = NEARBY_DUPLICATE_RADIUS_KM
): Array<T & { distanceKm: number; formattedDistance: string }> {
  return stores
    .map((store) => {
      const distanceKm = calculateHaversineDistanceKm(location, {
        latitude: store.latitude,
        longitude: store.longitude,
      });
      return {
        ...store,
        distanceKm,
        formattedDistance: formatDistanceKm(distanceKm),
      };
    })
    .filter(
      (store) =>
        store.distanceKm <= maxDistanceKm &&
        isSimilarStoreName(store.name, candidateName)
    )
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/**
 * Filters stores by query (accent-insensitive) and ranks by proximity when userLocation is provided.
 */
export function rankStoresByProximity<
  T extends { id: string; name: string; latitude: number; longitude: number },
>(
  stores: readonly T[],
  userLocation: Coordinates | null,
  query: string = ""
): Array<RankedStore<T>> {
  const normalizedQuery = stripDiacritics(query).trim().toLowerCase();

  const filtered = normalizedQuery
    ? stores.filter((store) =>
        stripDiacritics(store.name).toLowerCase().includes(normalizedQuery)
      )
    : [...stores];

  const withDistance = filtered.map((store) => {
    if (!userLocation) {
      return {
        ...store,
        distanceKm: null,
        formattedDistance: null,
      };
    }
    const distanceKm = calculateHaversineDistanceKm(userLocation, {
      latitude: store.latitude,
      longitude: store.longitude,
    });
    return {
      ...store,
      distanceKm,
      formattedDistance: formatDistanceKm(distanceKm),
    };
  });

  return withDistance.sort((a, b) => {
    if (a.distanceKm !== null && b.distanceKm !== null) {
      return a.distanceKm - b.distanceKm;
    }
    return a.name.localeCompare(b.name, "pt-BR");
  });
}

export interface NewStoreInput {
  name: string;
  latitude: number;
  longitude: number;
}

/**
 * Validates and normalizes a new canonical Store payload.
 */
export function validateNewStoreInput(
  input: Partial<NewStoreInput>
): ValidationResult<NewStoreInput & { normalizedName: string }> {
  const name = input.name?.trim() ?? "";
  if (name.length < 2) {
    return {
      valid: false,
      error: "O nome do supermercado deve ter pelo menos 2 caracteres.",
    };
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
      name,
      normalizedName: normalizeStoreName(name),
      latitude: input.latitude,
      longitude: input.longitude,
    },
  };
}
