const EARTH_RADIUS_KM = 6371;

export const RADIUS_OPTIONS_KM = [2, 5, 10, 25] as const;
export type RadiusOptionKm = (typeof RADIUS_OPTIONS_KM)[number];
export const DEFAULT_RADIUS_KM: RadiusOptionKm = 10;

export interface Coordinates {
  latitude: number;
  longitude: number;
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Computes the great-circle distance in kilometers between two coordinates
 * using the Haversine formula.
 */
export function calculateHaversineDistanceKm(
  from: Coordinates,
  to: Coordinates
): number {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);

  const fromLatRad = toRadians(from.latitude);
  const toLatRad = toRadians(to.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(fromLatRad) *
      Math.cos(toLatRad) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Formats a distance in kilometers for display on offer cards (e.g. "1.2 km").
 */
export function formatDistanceKm(distanceKm: number): string {
  const safeDistance = Math.max(0, distanceKm);
  return `${safeDistance.toFixed(1)} km`;
}

/**
 * Validates whether a radius value is within allowed bounds.
 */
export function normalizeRadiusKm(radiusKm: number | null | undefined): number {
  if (typeof radiusKm !== "number" || !Number.isFinite(radiusKm) || radiusKm <= 0) {
    return DEFAULT_RADIUS_KM;
  }
  return radiusKm;
}

export type WithDistance<T> = T & {
  distanceKm: number;
  formattedDistance: string;
};

/**
 * Annotates items with Haversine distance, filters to those within radiusKm,
 * and sorts by nearest first.
 */
export function filterAndSortByProximity<T extends Coordinates>(
  items: readonly T[],
  userLocation: Coordinates,
  radiusKm: number = DEFAULT_RADIUS_KM
): Array<WithDistance<T>> {
  const effectiveRadius = normalizeRadiusKm(radiusKm);

  return items
    .map((item) => {
      const distanceKm = calculateHaversineDistanceKm(userLocation, {
        latitude: item.latitude,
        longitude: item.longitude,
      });
      return {
        ...item,
        distanceKm,
        formattedDistance: formatDistanceKm(distanceKm),
      };
    })
    .filter((item) => item.distanceKm <= effectiveRadius)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
