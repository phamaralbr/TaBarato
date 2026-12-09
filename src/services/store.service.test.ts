import { describe, expect, it } from "vitest";
import {
  findNearbyDuplicateStores,
  isSimilarStoreName,
  normalizeStoreName,
  rankStoresByProximity,
  validateNewStoreInput,
} from "./store.service";

describe("store.service", () => {
  describe("normalizeStoreName", () => {
    it("strips accents, punctuation, and common supermarket prefixes", () => {
      expect(normalizeStoreName("Supermercado Dona de Casa - Jardim Botânico")).toBe(
        "dona casa jardim botanico"
      );
      expect(normalizeStoreName("Supermercado Big-Box")).toBe("big box");
      expect(normalizeStoreName("Pão de Açúcar")).toBe("pao acucar");
    });

    it("handles empty or filler-only names safely", () => {
      expect(normalizeStoreName("   ")).toBe("");
      expect(normalizeStoreName("Supermercado")).toBe("supermercado");
    });
  });

  describe("isSimilarStoreName", () => {
    it("detects variations of the same market", () => {
      expect(isSimilarStoreName("Big Box", "Supermercado Big-Box")).toBe(true);
      expect(isSimilarStoreName("Big Box", "BigBox")).toBe(true);
      expect(isSimilarStoreName("Pão de Açúcar", "Pao de Acucar")).toBe(true);
      expect(
        isSimilarStoreName("Big Box - Jardim Botânico", "Big Box")
      ).toBe(true);
      expect(isSimilarStoreName("Carrefour", "Carrefur")).toBe(true);
    });

    it("does not match clearly different markets or empty strings", () => {
      expect(isSimilarStoreName("Big Box", "Oba Hortifruti")).toBe(false);
      expect(isSimilarStoreName("", "Big Box")).toBe(false);
    });
  });

  describe("findNearbyDuplicateStores", () => {
    const stores = [
      {
        id: "1",
        name: "Big Box - Jardim Botânico",
        normalizedName: "big box jardim botanico",
        latitude: -15.8697,
        longitude: -47.7967,
      },
      {
        id: "2",
        name: "Big Box - Asa Norte",
        normalizedName: "big box asa norte",
        latitude: -15.768,
        longitude: -47.882,
      },
      {
        id: "3",
        name: "Oba Hortifruti",
        normalizedName: "oba hortifruti",
        latitude: -15.8698,
        longitude: -47.7968,
      },
    ];

    it("finds similar stores within 0.5km and ignores distant ones", () => {
      const duplicates = findNearbyDuplicateStores(stores, "Supermercado BigBox", {
        latitude: -15.8699,
        longitude: -47.7969,
      });

      expect(duplicates.map((d) => d.id)).toEqual(["1"]);
      expect(duplicates[0].formattedDistance).toBe("0.0 km");
    });
  });

  describe("rankStoresByProximity", () => {
    const stores = [
      { id: "far", name: "Asa Sul Market", latitude: -15.82, longitude: -47.9 },
      { id: "near", name: "Jardim Botânico", latitude: -15.87, longitude: -47.797 },
    ];

    it("sorts nearest first when userLocation is provided", () => {
      const ranked = rankStoresByProximity(stores, {
        latitude: -15.8697,
        longitude: -47.7967,
      });
      expect(ranked.map((s) => s.id)).toEqual(["near", "far"]);
      expect(ranked[0].formattedDistance).toBe("0.0 km");
    });

    it("filters accent-insensitively by query and sorts alphabetically without location", () => {
      const ranked = rankStoresByProximity(stores, null, "botanico");
      expect(ranked.map((s) => s.id)).toEqual(["near"]);
      expect(ranked[0].distanceKm).toBeNull();
    });
  });

  describe("validateNewStoreInput", () => {
    it("accepts valid store input and computes normalizedName", () => {
      const result = validateNewStoreInput({
        name: "  Supermercado Big Box  ",
        latitude: -15.86,
        longitude: -47.79,
      });
      expect(result).toEqual({
        valid: true,
        data: {
          name: "Supermercado Big Box",
          normalizedName: "big box",
          latitude: -15.86,
          longitude: -47.79,
        },
      });
    });

    it("rejects short names and invalid coordinates", () => {
      expect(
        validateNewStoreInput({ name: "A", latitude: -15.86, longitude: -47.79 })
          .valid
      ).toBe(false);
      expect(
        validateNewStoreInput({ name: "Big Box", latitude: 100, longitude: -47.79 })
          .valid
      ).toBe(false);
      expect(
        validateNewStoreInput({ name: "Big Box", latitude: -15.86, longitude: 200 })
          .valid
      ).toBe(false);
    });
  });
});
