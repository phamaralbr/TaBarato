import { describe, expect, it } from "vitest";
import {
  applyExpirationReport,
  applyVote,
  buildWhatsAppShareText,
  computeThermometerScore,
  DEFAULT_AUTHOR_NAME,
  EXPIRATION_REPORTS_THRESHOLD,
  extractUniqueStores,
  filterOffersBySearch,
  filterOffersByStore,
  filterStoreSummaries,
  formatPriceBRL,
  formatRelativeTimePtBR,
  isFreshOffer,
  resolveOfferStatus,
  sortAndFilterOffers,
  summarizeStores,
  validateCommentInput,
  validateNewOfferInput,
} from "./offer.service";

describe("offer.service", () => {
  describe("resolveOfferStatus", () => {
    it("keeps ACTIVE when expiredReports are below threshold", () => {
      expect(resolveOfferStatus(0, "ACTIVE")).toBe("ACTIVE");
      expect(resolveOfferStatus(1, "ACTIVE")).toBe("ACTIVE");
      expect(resolveOfferStatus(2, "ACTIVE")).toBe("ACTIVE");
    });

    it("transitions ACTIVE to EXPIRED when expiredReports >= 3", () => {
      expect(resolveOfferStatus(EXPIRATION_REPORTS_THRESHOLD, "ACTIVE")).toBe(
        "EXPIRED"
      );
      expect(resolveOfferStatus(5, "ACTIVE")).toBe("EXPIRED");
    });

    it("keeps EXPIRED status once expired", () => {
      expect(resolveOfferStatus(0, "EXPIRED")).toBe("EXPIRED");
    });
  });

  describe("formatPriceBRL", () => {
    it("formats numbers in Brazilian Real (pt-BR)", () => {
      expect(formatPriceBRL(12.99)).toBe("R$ 12,99");
      expect(formatPriceBRL(5)).toBe("R$ 5,00");
      expect(formatPriceBRL(1234.5)).toBe("R$ 1.234,50");
    });
  });

  describe("formatRelativeTimePtBR", () => {
    const now = new Date("2026-12-09T12:00:00Z");

    it("formats seconds, minutes, hours, and days in pt-BR", () => {
      expect(formatRelativeTimePtBR("2026-12-09T11:59:30Z", now)).toBe("agora");
      expect(formatRelativeTimePtBR("2026-12-09T11:48:00Z", now)).toBe("há 12 min");
      expect(formatRelativeTimePtBR("2026-12-09T09:00:00Z", now)).toBe("há 3h");
      expect(formatRelativeTimePtBR("2026-12-07T12:00:00Z", now)).toBe("há 2d");
    });

    it("handles invalid dates gracefully", () => {
      expect(formatRelativeTimePtBR("not-a-date", now)).toBe("agora");
    });
  });

  describe("isFreshOffer", () => {
    const now = new Date("2026-12-09T12:00:00Z");

    it("returns true for offers posted less than 3 hours ago", () => {
      expect(isFreshOffer("2026-12-09T11:35:00Z", now)).toBe(true);
      expect(isFreshOffer("2026-12-09T09:01:00Z", now)).toBe(true);
    });

    it("returns false for offers 3 hours or older or invalid dates", () => {
      expect(isFreshOffer("2026-12-09T09:00:00Z", now)).toBe(false);
      expect(isFreshOffer("2026-12-09T06:00:00Z", now)).toBe(false);
      expect(isFreshOffer("invalid", now)).toBe(false);
    });
  });

  describe("filterOffersBySearch", () => {
    const items = [
      { productName: "Café Pilão 500g", storeName: "Dona de Casa" },
      { productName: "Leite Integral 1L", storeName: "Big Box" },
    ];

    it("returns all items when query is empty", () => {
      expect(filterOffersBySearch(items, "   ")).toHaveLength(2);
    });

    it("filters case-insensitively by productName or storeName", () => {
      expect(filterOffersBySearch(items, "pilão")).toHaveLength(1);
      expect(filterOffersBySearch(items, "big box")).toHaveLength(1);
      expect(filterOffersBySearch(items, "picanha")).toHaveLength(0);
    });
  });

  describe("extractUniqueStores, summarizeStores & filterOffersByStore", () => {
    const items = [
      { id: "1", storeName: "Big Box" },
      { id: "2", storeName: "Dona de Casa" },
      { id: "3", storeName: "Big Box" },
    ];

    it("extracts unique store names preserving order", () => {
      expect(extractUniqueStores(items)).toEqual(["Big Box", "Dona de Casa"]);
    });

    it("summarizes stores alphabetically with offer counts", () => {
      expect(summarizeStores(items)).toEqual([
        { storeName: "Big Box", offerCount: 2 },
        { storeName: "Dona de Casa", offerCount: 1 },
      ]);
    });

    it("filters store summaries by search query", () => {
      const summaries = summarizeStores(items);
      expect(filterStoreSummaries(summaries, "dona")).toEqual([
        { storeName: "Dona de Casa", offerCount: 1 },
      ]);
      expect(filterStoreSummaries(summaries, "")).toHaveLength(2);
    });

    it("filters offers by selected store or returns all when null", () => {
      expect(filterOffersByStore(items, null)).toHaveLength(3);
      expect(filterOffersByStore(items, "Big Box").map((i) => i.id)).toEqual([
        "1",
        "3",
      ]);
    });
  });

  describe("buildWhatsAppShareText", () => {
    it("formats the TáBarato WhatsApp share message", () => {
      expect(
        buildWhatsAppShareText({
          storeName: "Big Box",
          productName: "Café Pilão 500g",
          price: 15.99,
        })
      ).toBe(
        "Olha esse preço no Big Box: Café Pilão 500g por R$ 15,99 - vi no TáBarato!"
      );
    });
  });

  describe("sortAndFilterOffers", () => {
    const sample = [
      {
        id: "exp-hot",
        status: "EXPIRED",
        thermometerScore: 20,
        distanceKm: 0.5,
        createdAt: "2026-12-09T10:00:00Z",
      },
      {
        id: "act-mid",
        status: "ACTIVE",
        thermometerScore: 5,
        distanceKm: 1.0,
        createdAt: "2026-12-09T11:30:00Z",
      },
      {
        id: "act-hot",
        status: "ACTIVE",
        thermometerScore: 14,
        distanceKm: 3.0,
        createdAt: "2026-12-09T11:00:00Z",
      },
    ];

    it("sorts by HOTTEST with active offers first", () => {
      const sorted = sortAndFilterOffers(sample, "HOTTEST", false);
      expect(sorted.map((o) => o.id)).toEqual(["act-hot", "act-mid", "exp-hot"]);
    });

    it("sorts by NEAREST by distance ascending", () => {
      const sorted = sortAndFilterOffers(sample, "NEAREST", false);
      expect(sorted.map((o) => o.id)).toEqual(["exp-hot", "act-mid", "act-hot"]);
    });

    it("sorts by RECENT with newest createdAt first", () => {
      const sorted = sortAndFilterOffers(sample, "RECENT", false);
      expect(sorted.map((o) => o.id)).toEqual(["act-mid", "act-hot", "exp-hot"]);
    });

    it("filters out expired offers when activeOnly is true", () => {
      const filtered = sortAndFilterOffers(sample, "NEAREST", true);
      expect(filtered.map((o) => o.id)).toEqual(["act-mid", "act-hot"]);
    });
  });

  describe("computeThermometerScore", () => {
    it("returns upvotes minus downvotes", () => {
      expect(computeThermometerScore(5, 2)).toBe(3);
      expect(computeThermometerScore(1, 4)).toBe(-3);
      expect(computeThermometerScore(0, 0)).toBe(0);
    });
  });

  describe("applyVote", () => {
    it("creates a new UP vote and increments upvotes", () => {
      const result = applyVote({
        currentUpvotes: 2,
        currentDownvotes: 1,
        existingVoteType: null,
        newVoteType: "UP",
      });

      expect(result).toEqual({
        action: "CREATED",
        changed: true,
        upvotes: 3,
        downvotes: 1,
      });
    });

    it("creates a new DOWN vote without expiring the offer", () => {
      const result = applyVote({
        currentUpvotes: 0,
        currentDownvotes: 5,
        existingVoteType: null,
        newVoteType: "DOWN",
      });

      expect(result).toEqual({
        action: "CREATED",
        changed: true,
        upvotes: 0,
        downvotes: 6,
      });
    });

    it("rejects duplicate identical vote without inflating totals", () => {
      const result = applyVote({
        currentUpvotes: 4,
        currentDownvotes: 1,
        existingVoteType: "UP",
        newVoteType: "UP",
      });

      expect(result).toEqual({
        action: "REJECTED_DUPLICATE",
        changed: false,
        upvotes: 4,
        downvotes: 1,
      });
    });

    it("switches vote cleanly from UP to DOWN", () => {
      const result = applyVote({
        currentUpvotes: 1,
        currentDownvotes: 2,
        existingVoteType: "UP",
        newVoteType: "DOWN",
      });

      expect(result).toEqual({
        action: "SWITCHED",
        changed: true,
        upvotes: 0,
        downvotes: 3,
      });
    });

    it("switches vote cleanly from DOWN to UP without going negative", () => {
      const result = applyVote({
        currentUpvotes: 0,
        currentDownvotes: 0,
        existingVoteType: "DOWN",
        newVoteType: "UP",
      });

      expect(result).toEqual({
        action: "SWITCHED",
        changed: true,
        upvotes: 1,
        downvotes: 0,
      });
    });
  });

  describe("applyExpirationReport", () => {
    it("increments expiredReports while remaining ACTIVE below 3", () => {
      const result = applyExpirationReport({
        currentExpiredReports: 1,
        currentStatus: "ACTIVE",
        alreadyReported: false,
      });

      expect(result).toEqual({
        action: "REPORTED",
        changed: true,
        expiredReports: 2,
        status: "ACTIVE",
      });
    });

    it("transitions ACTIVE to EXPIRED when expiredReports reaches 3", () => {
      const result = applyExpirationReport({
        currentExpiredReports: 2,
        currentStatus: "ACTIVE",
        alreadyReported: false,
      });

      expect(result).toEqual({
        action: "REPORTED",
        changed: true,
        expiredReports: 3,
        status: "EXPIRED",
      });
    });

    it("rejects duplicate expiration report from same deviceId", () => {
      const result = applyExpirationReport({
        currentExpiredReports: 2,
        currentStatus: "ACTIVE",
        alreadyReported: true,
      });

      expect(result).toEqual({
        action: "REJECTED_DUPLICATE",
        changed: false,
        expiredReports: 2,
        status: "ACTIVE",
      });
    });
  });

  describe("validateNewOfferInput", () => {
    const validInput = {
      productName: "  Whole Milk 1L  ",
      price: 4.994,
      storeName: "  Supermarket Central ",
      imageUrl: "/uploads/milk.jpg",
      latitude: -23.56,
      longitude: -46.65,
    };

    it("accepts and normalizes valid input", () => {
      const result = validateNewOfferInput(validInput);
      expect(result).toEqual({
        valid: true,
        data: {
          productName: "Whole Milk 1L",
          price: 4.99,
          storeName: "Supermarket Central",
          imageUrl: "/uploads/milk.jpg",
          latitude: -23.56,
          longitude: -46.65,
        },
      });
    });

    it("rejects missing productName", () => {
      expect(validateNewOfferInput({ ...validInput, productName: "   " }).valid).toBe(false);
    });

    it("rejects missing storeName", () => {
      expect(validateNewOfferInput({ ...validInput, storeName: "" }).valid).toBe(false);
    });

    it("rejects missing imageUrl", () => {
      expect(validateNewOfferInput({ ...validInput, imageUrl: "" }).valid).toBe(false);
    });

    it("rejects non-positive or invalid price", () => {
      expect(validateNewOfferInput({ ...validInput, price: 0 }).valid).toBe(false);
      expect(validateNewOfferInput({ ...validInput, price: -3 }).valid).toBe(false);
      expect(validateNewOfferInput({ ...validInput, price: Number.NaN }).valid).toBe(false);
    });

    it("rejects out-of-range coordinates", () => {
      expect(validateNewOfferInput({ ...validInput, latitude: 95 }).valid).toBe(false);
      expect(validateNewOfferInput({ ...validInput, latitude: -95 }).valid).toBe(false);
      expect(validateNewOfferInput({ ...validInput, longitude: 185 }).valid).toBe(false);
      expect(validateNewOfferInput({ ...validInput, longitude: -185 }).valid).toBe(false);
    });
  });

  describe("validateCommentInput", () => {
    it("trims text and defaults blank authorName to Vizinho Anônimo", () => {
      const result = validateCommentInput({ authorName: "  ", text: " Ainda tem! " });
      expect(result).toEqual({
        valid: true,
        data: {
          authorName: DEFAULT_AUTHOR_NAME,
          text: "Ainda tem!",
        },
      });
    });

    it("preserves provided authorName", () => {
      const result = validateCommentInput({ authorName: "Maria", text: "Ótima oferta" });
      expect(result).toEqual({
        valid: true,
        data: {
          authorName: "Maria",
          text: "Ótima oferta",
        },
      });
    });

    it("rejects empty comment text", () => {
      expect(validateCommentInput({ text: "   " }).valid).toBe(false);
    });
  });
});
