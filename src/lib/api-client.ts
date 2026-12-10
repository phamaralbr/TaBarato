import {
  createInitialDemoState,
  type DemoState,
} from "@/data/demo-seed";
import { filterAndSortByProximity } from "@/services/geo.service";
import {
  applyExpirationReport,
  applyVote,
  computeThermometerScore,
  validateCommentInput,
  validateNewOfferInput,
} from "@/services/offer.service";
import {
  findNearbyDuplicateStores,
  rankStoresByProximity,
  validateNewStoreInput,
} from "@/services/store.service";
import type { OfferComment, OfferDetail, OfferItem } from "@/types/offer";

export const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const DEMO_STORAGE_KEY = "tabarato_demo_state_v1";

function withBasePath(url: string): string {
  if (!BASE_PATH || url.startsWith("data:") || url.startsWith("http")) {
    return url;
  }
  if (url.startsWith(BASE_PATH)) {
    return url;
  }
  return `${BASE_PATH}${url.startsWith("/") ? url : `/${url}`}`;
}

function loadDemoState(): DemoState {
  if (typeof window === "undefined") {
    return createInitialDemoState();
  }
  const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as DemoState;
    } catch {
      // fall through and re-seed
    }
  }
  const initial = createInitialDemoState();
  window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function saveDemoState(state: DemoState): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  }
}

export async function fetchOffersApi(params: {
  latitude: number;
  longitude: number;
  radiusKm: number;
  deviceId: string;
}): Promise<OfferItem[]> {
  if (!IS_DEMO_MODE) {
    const query = new URLSearchParams({
      lat: String(params.latitude),
      lon: String(params.longitude),
      radius: String(params.radiusKm),
      deviceId: params.deviceId,
    });
    const res = await fetch(`/api/offers?${query.toString()}`);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Falha ao carregar ofertas próximas.");
    }
    return data.offers;
  }

  const state = loadDemoState();
  const enriched: OfferItem[] = state.offers.map((offer) => {
    const userVote =
      state.votes.find(
        (v) => v.offerId === offer.id && v.deviceId === params.deviceId
      )?.type ?? null;
    const userReportedExpired = state.expirationReports.some(
      (r) => r.offerId === offer.id && r.deviceId === params.deviceId
    );
    const commentsCount = state.comments.filter(
      (c) => c.offerId === offer.id
    ).length;

    return {
      ...offer,
      imageUrl: withBasePath(offer.imageUrl),
      commentsCount,
      thermometerScore: computeThermometerScore(offer.upvotes, offer.downvotes),
      userVote,
      userReportedExpired,
    };
  });

  return filterAndSortByProximity(
    enriched,
    { latitude: params.latitude, longitude: params.longitude },
    params.radiusKm
  );
}

export async function fetchOfferDetailApi(
  offerId: string,
  deviceId: string
): Promise<OfferDetail> {
  if (!IS_DEMO_MODE) {
    const res = await fetch(
      `/api/offers/${offerId}?deviceId=${encodeURIComponent(deviceId)}`
    );
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Falha ao carregar detalhes da oferta.");
    }
    return data.offer;
  }

  const state = loadDemoState();
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    throw new Error("Oferta não encontrada.");
  }

  const comments = state.comments
    .filter((c) => c.offerId === offerId)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  return {
    ...offer,
    imageUrl: withBasePath(offer.imageUrl),
    thermometerScore: computeThermometerScore(offer.upvotes, offer.downvotes),
    userVote:
      state.votes.find((v) => v.offerId === offerId && v.deviceId === deviceId)
        ?.type ?? null,
    userReportedExpired: state.expirationReports.some(
      (r) => r.offerId === offerId && r.deviceId === deviceId
    ),
    comments,
  };
}

export async function voteOfferApi(
  offerId: string,
  deviceId: string,
  type: "UP" | "DOWN"
): Promise<{
  upvotes: number;
  downvotes: number;
  thermometerScore: number;
  userVote: "UP" | "DOWN";
}> {
  if (!IS_DEMO_MODE) {
    const res = await fetch(`/api/offers/${offerId}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId, type }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Falha ao registrar voto.");
    }
    return {
      upvotes: data.offer.upvotes,
      downvotes: data.offer.downvotes,
      thermometerScore: data.offer.thermometerScore,
      userVote: data.userVote,
    };
  }

  const state = loadDemoState();
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    throw new Error("Oferta não encontrada.");
  }

  const existingVote = state.votes.find(
    (v) => v.offerId === offerId && v.deviceId === deviceId
  );

  const result = applyVote({
    currentUpvotes: offer.upvotes,
    currentDownvotes: offer.downvotes,
    existingVoteType: existingVote?.type ?? null,
    newVoteType: type,
  });

  if (result.changed) {
    offer.upvotes = result.upvotes;
    offer.downvotes = result.downvotes;
    if (existingVote) {
      existingVote.type = type;
    } else {
      state.votes.push({ offerId, deviceId, type });
    }
    saveDemoState(state);
  }

  return {
    upvotes: offer.upvotes,
    downvotes: offer.downvotes,
    thermometerScore: computeThermometerScore(offer.upvotes, offer.downvotes),
    userVote: existingVote?.type ?? type,
  };
}

export async function reportOfferExpiredApi(
  offerId: string,
  deviceId: string
): Promise<{
  expiredReports: number;
  status: "ACTIVE" | "EXPIRED";
  userReportedExpired: boolean;
}> {
  if (!IS_DEMO_MODE) {
    const res = await fetch(`/api/offers/${offerId}/report-expired`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Falha ao reportar oferta esgotada.");
    }
    return {
      expiredReports: data.offer.expiredReports,
      status: data.offer.status,
      userReportedExpired: data.userReportedExpired,
    };
  }

  const state = loadDemoState();
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    throw new Error("Oferta não encontrada.");
  }

  const alreadyReported = state.expirationReports.some(
    (r) => r.offerId === offerId && r.deviceId === deviceId
  );

  const result = applyExpirationReport({
    currentExpiredReports: offer.expiredReports,
    currentStatus: offer.status,
    alreadyReported,
  });

  if (result.changed) {
    offer.expiredReports = result.expiredReports;
    offer.status = result.status;
    state.expirationReports.push({ offerId, deviceId });
    saveDemoState(state);
  }

  return {
    expiredReports: offer.expiredReports,
    status: offer.status,
    userReportedExpired: true,
  };
}

export async function createCommentApi(
  offerId: string,
  payload: { authorName: string; text: string }
): Promise<OfferComment> {
  if (!IS_DEMO_MODE) {
    const res = await fetch(`/api/offers/${offerId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Não foi possível publicar o comentário.");
    }
    return data.comment;
  }

  const validation = validateCommentInput(payload);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const state = loadDemoState();
  const comment: OfferComment = {
    id: `demo-comment-${Date.now()}`,
    offerId,
    authorName: validation.data.authorName,
    text: validation.data.text,
    createdAt: new Date().toISOString(),
  };
  state.comments.push(comment);
  saveDemoState(state);
  return comment;
}

export interface StoreOption {
  id: string;
  name: string;
  normalizedName: string;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
  formattedDistance: string | null;
}

export async function fetchStoresApi(
  latitude: number,
  longitude: number
): Promise<StoreOption[]> {
  if (!IS_DEMO_MODE) {
    const res = await fetch(`/api/stores?lat=${latitude}&lon=${longitude}`);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Falha ao carregar supermercados.");
    }
    return data.stores ?? [];
  }

  const state = loadDemoState();
  return rankStoresByProximity(state.stores, { latitude, longitude }, "");
}

export class DuplicateStoreError extends Error {
  suggestions: StoreOption[];
  constructor(message: string, suggestions: StoreOption[]) {
    super(message);
    this.suggestions = suggestions;
  }
}

export async function createStoreApi(payload: {
  name: string;
  latitude: number;
  longitude: number;
  force: boolean;
}): Promise<StoreOption> {
  if (!IS_DEMO_MODE) {
    const res = await fetch("/api/stores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.status === 409 && Array.isArray(data.suggestions)) {
      throw new DuplicateStoreError(
        data.error || "Já existe um mercado parecido por perto.",
        data.suggestions
      );
    }
    if (!res.ok) {
      throw new Error(data.error || "Não foi possível cadastrar o mercado.");
    }
    return {
      ...data.store,
      distanceKm: 0,
      formattedDistance: "0.0 km",
    };
  }

  const validation = validateNewStoreInput(payload);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const state = loadDemoState();
  if (!payload.force) {
    const duplicates = findNearbyDuplicateStores(
      state.stores,
      validation.data.name,
      {
        latitude: validation.data.latitude,
        longitude: validation.data.longitude,
      }
    );
    if (duplicates.length > 0) {
      throw new DuplicateStoreError(
        "Já existe um mercado parecido por perto.",
        duplicates
      );
    }
  }

  const created = {
    id: `demo-store-${Date.now()}`,
    ...validation.data,
  };
  state.stores.push(created);
  saveDemoState(state);

  return {
    ...created,
    distanceKm: 0,
    formattedDistance: "0.0 km",
  };
}

export async function uploadImageApi(file: File): Promise<string> {
  if (!IS_DEMO_MODE) {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Falha ao enviar a imagem.");
    }
    return data.imageUrl;
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Falha ao ler a imagem."));
      }
    };
    reader.onerror = () => reject(new Error("Falha ao ler a imagem."));
    reader.readAsDataURL(file);
  });
}

export async function createOfferApi(payload: {
  productName: string;
  price: number;
  storeId: string;
  storeName: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
}): Promise<void> {
  if (!IS_DEMO_MODE) {
    const res = await fetch("/api/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Não foi possível publicar a oferta.");
    }
    return;
  }

  const validation = validateNewOfferInput(payload);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const state = loadDemoState();
  state.offers.unshift({
    id: `demo-offer-${Date.now()}`,
    ...validation.data,
    storeId: payload.storeId,
    upvotes: 0,
    downvotes: 0,
    expiredReports: 0,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  });
  saveDemoState(state);
}
