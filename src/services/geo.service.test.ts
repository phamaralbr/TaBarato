import { describe, expect, it } from "vitest";
import {
  calculateHaversineDistanceKm,
  DEFAULT_RADIUS_KM,
  filterAndSortByProximity,
  formatDistanceKm,
  normalizeRadiusKm,
  RADIUS_OPTIONS_KM,
} from "./geo.service";

describe("geo.service", () => {
  const paulista = { latitude: -23.561414, longitude: -46.6558819 };
  const ibirapuera = { latitude: -23.5874162, longitude: -46.6576336 };
  const campinas = { latitude: -22.9099384, longitude: -47.0626332 };

  describe("calculateHaversineDistanceKm", () => {
    it("returns 0 for identical coordinates", () => {
      expect(calculateHaversineDistanceKm(paulista, paulista)).toBe(0);
    });

    it("computes accurate distance between nearby city landmarks", () => {
      const distance = calculateHaversineDistanceKm(paulista, ibirapuera);
      expect(distance).toBeGreaterThan(2.5);
      expect(distance).toBeLessThan(3.2);
    });

    it("computes accurate longer distance between cities", () => {
      const distance = calculateHaversineDistanceKm(paulista, campinas);
      expect(distance).toBeGreaterThan(80);
      expect(distance).toBeLessThan(90);
    });
  });

  describe("formatDistanceKm", () => {
    it("formats distance with one decimal place and km unit", () => {
      expect(formatDistanceKm(1.234)).toBe("1.2 km");
      expect(formatDistanceKm(0)).toBe("0.0 km");
      expect(formatDistanceKm(10)).toBe("10.0 km");
    });

    it("clamps negative distances to 0.0 km", () => {
      expect(formatDistanceKm(-2.5)).toBe("0.0 km");
    });
  });

  describe("normalizeRadiusKm", () => {
    it("returns valid positive radius values as-is", () => {
      for (const option of RADIUS_OPTIONS_KM) {
        expect(normalizeRadiusKm(option)).toBe(option);
      }
    });

    it("falls back to DEFAULT_RADIUS_KM for invalid values", () => {
      expect(normalizeRadiusKm(null)).toBe(DEFAULT_RADIUS_KM);
      expect(normalizeRadiusKm(undefined)).toBe(DEFAULT_RADIUS_KM);
      expect(normalizeRadiusKm(0)).toBe(DEFAULT_RADIUS_KM);
      expect(normalizeRadiusKm(-5)).toBe(DEFAULT_RADIUS_KM);
      expect(normalizeRadiusKm(Number.NaN)).toBe(DEFAULT_RADIUS_KM);
      expect(normalizeRadiusKm(Number.POSITIVE_INFINITY)).toBe(DEFAULT_RADIUS_KM);
    });
  });

  describe("filterAndSortByProximity", () => {
    const offers = [
      { id: "far", ...campinas },
      { id: "mid", ...ibirapuera },
      { id: "near", ...paulista },
    ];

    it("filters out offers outside the given radius and sorts nearest first", () => {
      const result = filterAndSortByProximity(offers, paulista, 5);
      expect(result.map((o) => o.id)).toEqual(["near", "mid"]);
      expect(result[0].formattedDistance).toBe("0.0 km");
      expect(result[1].distanceKm).toBeGreaterThan(2.5);
    });

    it("excludes mid-range offer when radius is tightened to 2km", () => {
      const result = filterAndSortByProximity(offers, paulista, 2);
      expect(result.map((o) => o.id)).toEqual(["near"]);
    });

    it("uses DEFAULT_RADIUS_KM when radius is omitted", () => {
      const result = filterAndSortByProximity(offers, paulista);
      expect(result.map((o) => o.id)).toEqual(["near", "mid"]);
    });

    it("returns empty array when no offers are within radius", () => {
      const result = filterAndSortByProximity([offers[0]], paulista, 25);
      expect(result).toEqual([]);
    });
  });
});
