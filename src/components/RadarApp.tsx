"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  LayoutGrid,
  MapPin,
  Navigation,
  Plus,
  Search,
  SlidersHorizontal,
  Store,
  Tag,
  X,
} from "lucide-react";
import {
  DEFAULT_RADIUS_KM,
  RADIUS_OPTIONS_KM,
  type RadiusOptionKm,
} from "@/services/geo.service";
import {
  applyVote,
  computeThermometerScore,
  filterOffersBySearch,
  filterOffersByStore,
  filterStoreSummaries,
  sortAndFilterOffers,
  summarizeStores,
  type OfferSortMode,
} from "@/services/offer.service";
import type { OfferItem, UserLocation } from "@/types/offer";
import { OfferCard } from "./OfferCard";
import { OfferDetailModal } from "./OfferDetailModal";
import { PostOfferModal } from "./PostOfferModal";
import { BrandLogo } from "./BrandLogo";

const DEVICE_ID_STORAGE_KEY = "tabarato_device_id";

const SIMULATED_LOCATION: UserLocation = {
  latitude: -15.8697,
  longitude: -47.7967,
  label: "Jardim Botânico",
  mode: "simulated",
};

function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server";
  const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
  if (existing) return existing;
  const generated =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
  return generated;
}

export function RadarApp() {
  const [deviceId, setDeviceId] = useState<string>("");
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [gpsStatus, setGpsStatus] = useState<
    "idle" | "locating" | "ready" | "error"
  >("idle");
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState<RadiusOptionKm>(DEFAULT_RADIUS_KM);
  const [sortMode, setSortMode] = useState<OfferSortMode>("HOTTEST");
  const [activeOnly, setActiveOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedStore, setSelectedStore] = useState<string | null>(null);
  const [isStorePickerOpen, setIsStorePickerOpen] = useState<boolean>(false);
  const [storeSearchQuery, setStoreSearchQuery] = useState<string>("");

  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [votingOfferId, setVotingOfferId] = useState<string | null>(null);

  const [isPostOpen, setIsPostOpen] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<OfferItem | null>(null);

  useEffect(() => {
    setDeviceId(getOrCreateDeviceId());
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFiltersOpen(false);
        setIsPostOpen(false);
        setSelectedOffer(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const requestBrowserGps = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("error");
      setGpsError("Geolocalização não é suportada neste navegador.");
      return;
    }

    setGpsStatus("locating");
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          label: "GPS Atual",
          mode: "gps",
        });
        setGpsStatus("ready");
      },
      (err) => {
        setGpsStatus("error");
        setGpsError(
          err.message ||
            "Não foi possível acessar o GPS. Use a localização simulada."
        );
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    requestBrowserGps();
  }, [requestBrowserGps]);

  const useSimulatedLocation = () => {
    setLocation(SIMULATED_LOCATION);
    setGpsStatus("ready");
    setGpsError(null);
  };

  const fetchOffers = useCallback(async () => {
    if (!location || !deviceId) return;
    setLoadingOffers(true);
    setFeedError(null);

    try {
      const params = new URLSearchParams({
        lat: String(location.latitude),
        lon: String(location.longitude),
        radius: String(radiusKm),
        deviceId,
      });
      const res = await fetch(`/api/offers?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Falha ao carregar ofertas próximas.");
      }
      setOffers(data.offers);
    } catch (err) {
      setFeedError(
        err instanceof Error ? err.message : "Falha ao carregar ofertas."
      );
    } finally {
      setLoadingOffers(false);
    }
  }, [location, radiusKm, deviceId]);

  useEffect(() => {
    fetchOffers();
  }, [fetchOffers]);

  const handleVote = async (offerId: string, type: "UP" | "DOWN") => {
    if (!deviceId) return;

    const previousOffers = offers;
    const target = offers.find((item) => item.id === offerId);
    if (target) {
      const optimistic = applyVote({
        currentUpvotes: target.upvotes,
        currentDownvotes: target.downvotes,
        existingVoteType: target.userVote,
        newVoteType: type,
      });

      if (optimistic.changed) {
        setOffers((prev) =>
          prev.map((item) =>
            item.id === offerId
              ? {
                  ...item,
                  upvotes: optimistic.upvotes,
                  downvotes: optimistic.downvotes,
                  thermometerScore: computeThermometerScore(
                    optimistic.upvotes,
                    optimistic.downvotes
                  ),
                  userVote: type,
                }
              : item
          )
        );
      }
    }

    setVotingOfferId(offerId);
    try {
      const res = await fetch(`/api/offers/${offerId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId, type }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Falha ao registrar voto.");
      }

      setOffers((prev) =>
        prev.map((item) =>
          item.id === offerId
            ? {
                ...item,
                upvotes: data.offer.upvotes,
                downvotes: data.offer.downvotes,
                thermometerScore: data.offer.thermometerScore,
                userVote: data.userVote,
              }
            : item
        )
      );
    } catch (err) {
      console.error("Erro ao votar:", err);
      setOffers(previousOffers);
    } finally {
      setVotingOfferId(null);
    }
  };

  const handleReportExpired = async (offerId: string) => {
    if (!deviceId) return;
    try {
      const res = await fetch(`/api/offers/${offerId}/report-expired`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Falha ao reportar oferta esgotada.");
      }

      setOffers((prev) =>
        prev.map((item) =>
          item.id === offerId
            ? {
                ...item,
                expiredReports: data.offer.expiredReports,
                status: data.offer.status,
                userReportedExpired: data.userReportedExpired,
              }
            : item
        )
      );
    } catch (err) {
      console.error("Erro ao reportar expiração:", err);
    }
  };

  const storeSummaries = summarizeStores(offers);
  const filteredStores = filterStoreSummaries(storeSummaries, storeSearchQuery);
  const storeFilteredOffers = filterOffersByStore(offers, selectedStore);
  const searchedOffers = filterOffersBySearch(storeFilteredOffers, searchQuery);
  const visibleOffers = sortAndFilterOffers(searchedOffers, sortMode, activeOnly);
  const hasActiveFilters =
    selectedStore !== null || activeOnly || radiusKm !== DEFAULT_RADIUS_KM;

  return (
    <div className="mx-auto min-h-screen max-w-md bg-[#F8FAFC] pb-28">
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-[#F8FAFC]/85 px-4 pb-3 pt-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BrandLogo size={28} className="shrink-0" />
            <span className="font-heading text-[18px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
              TáBarato
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsFiltersOpen(true)}
            className="inline-flex max-w-[230px] items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#059669]/40"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#059669]" strokeWidth={1.75} />
            <span className="truncate">
              {location ? location.label : "Definir local"}
            </span>
            <span className="text-[#94A3B8]">•</span>
            <span className="shrink-0 text-[#059669]">{radiusKm} km</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#059669]" strokeWidth={1.75} />
          </button>
        </div>

        <div className="relative mt-2.5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            inputMode="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar produto ou mercado..."
            aria-label="Buscar produto ou mercado"
            className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2 pl-8 pr-8 text-xs text-[#0F172A] placeholder-[#94A3B8] outline-none transition-colors focus:border-[#059669]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#94A3B8] hover:bg-slate-100 hover:text-[#475569]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div
          className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-[#E2E8F0]/70 p-1"
          role="tablist"
          aria-label="Ordenar ofertas"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sortMode === "HOTTEST"}
            onClick={() => setSortMode("HOTTEST")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
              sortMode === "HOTTEST"
                ? "border border-[#E2E8F0] bg-white text-[#0F172A]"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            <Tag className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Mais Baratos</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sortMode === "NEAREST"}
            onClick={() => setSortMode("NEAREST")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
              sortMode === "NEAREST"
                ? "border border-[#E2E8F0] bg-white text-[#0F172A]"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Mais Perto</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sortMode === "RECENT"}
            onClick={() => setSortMode("RECENT")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
              sortMode === "RECENT"
                ? "border border-[#E2E8F0] bg-white text-[#0F172A]"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Recentes</span>
          </button>
        </div>
      </header>

      <main className="px-4 pt-4">
        {!location && (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#059669]">
              <Compass className="h-6 w-6" />
            </div>
            <h1 className="font-heading mt-3 text-base font-bold tracking-[-0.02em] text-[#0F172A]">
              {gpsStatus === "locating"
                ? "Buscando sua localização..."
                : "Ative o GPS ou Simule sua Localização"}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              {gpsError ??
                "Precisamos das suas coordenadas para mostrar ofertas de supermercados perto de você."}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={useSimulatedLocation}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#059669] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
              >
                <Navigation className="h-4 w-4" />
                Usar Localização Simulada
              </button>
              <button
                type="button"
                onClick={requestBrowserGps}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#475569] hover:bg-slate-100"
              >
                Tentar GPS Novamente
              </button>
            </div>
          </div>
        )}

        {location && (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
              <span className="font-medium">
                {loadingOffers
                  ? "Buscando ofertas..."
                  : `${visibleOffers.length} ${
                      visibleOffers.length === 1 ? "oferta" : "ofertas"
                    } em até ${radiusKm} km`}
              </span>
              <div className="flex items-center gap-1.5">
                {selectedStore && (
                  <button
                    type="button"
                    onClick={() => setSelectedStore(null)}
                    className="max-w-[160px] truncate rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]"
                  >
                    {selectedStore} ✕
                  </button>
                )}
                {activeOnly && (
                  <button
                    type="button"
                    onClick={() => setActiveOnly(false)}
                    className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]"
                  >
                    Somente ativas ✕
                  </button>
                )}
              </div>
            </div>

            {feedError && (
              <div className="mb-3 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
                {feedError}
              </div>
            )}

            {loadingOffers && visibleOffers.length === 0 ? (
              <div className="space-y-3" aria-label="Carregando ofertas">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="flex animate-pulse items-stretch gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white p-3"
                  >
                    <div className="h-[92px] w-[92px] shrink-0 rounded-xl bg-slate-100" />
                    <div className="flex flex-1 flex-col justify-between py-0.5">
                      <div className="space-y-2">
                        <div className="h-3 w-2/3 rounded bg-slate-100" />
                        <div className="h-4 w-5/6 rounded bg-slate-100" />
                      </div>
                      <div className="h-5 w-24 rounded bg-slate-100" />
                      <div className="flex justify-between">
                        <div className="h-7 w-24 rounded-full bg-slate-100" />
                        <div className="h-7 w-12 rounded-full bg-slate-100" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleOffers.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7 text-center">
                <Tag className="mx-auto h-9 w-9 text-[#94A3B8]" />
                <h2 className="font-heading mt-3 text-base font-bold tracking-[-0.02em] text-[#0F172A]">
                  Nenhuma oferta encontrada
                </h2>
                <p className="mt-1 text-xs text-[#475569]">
                  {searchQuery.trim()
                    ? "Tente buscar outro produto ou limpar o campo de busca."
                    : `Aumente o raio nos filtros ou publique a primeira promoção em até ${radiusKm} km.`}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    searchQuery.trim()
                      ? setSearchQuery("")
                      : setIsPostOpen(true)
                  }
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#047857]"
                >
                  {searchQuery.trim() ? "Limpar busca" : "Postar Oferta"}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleOffers.map((offer) => (
                  <OfferCard
                    key={offer.id}
                    offer={offer}
                    onVote={handleVote}
                    onSelect={(item) => setSelectedOffer(item)}
                    votingOfferId={votingOfferId}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <nav
        aria-label="Navegação principal"
        className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/60 bg-white/60 p-1.5 text-slate-700 shadow-[0_8px_32px_rgba(15,23,42,0.12)] ring-1 ring-slate-900/5 backdrop-blur-2xl backdrop-saturate-150"
      >
        <button
          type="button"
          onClick={() => {
            setIsFiltersOpen(false);
            setIsPostOpen(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs transition-colors ${
            !isFiltersOpen && !isPostOpen
              ? "bg-emerald-50/90 font-semibold text-emerald-700"
              : "font-medium text-slate-600 hover:text-slate-900"
          }`}
        >
          <LayoutGrid className="h-4 w-4" strokeWidth={1.75} />
          <span>Explorar</span>
        </button>

        <button
          type="button"
          onClick={() => setIsPostOpen(true)}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#059669] px-4 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#047857]"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          <span>Postar</span>
        </button>

        <button
          type="button"
          onClick={() => setIsFiltersOpen(true)}
          className={`relative inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs transition-colors ${
            isFiltersOpen
              ? "bg-emerald-50/90 font-semibold text-emerald-700"
              : "font-medium text-slate-600 hover:text-slate-900"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
          <span>Filtros</span>
          {hasActiveFilters && !isFiltersOpen && (
            <span
              className="absolute right-2.5 top-2 h-1.5 w-1.5 rounded-full bg-[#059669]"
              aria-hidden="true"
            />
          )}
        </button>
      </nav>

      {isFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="filters-title"
          onClick={() => setIsFiltersOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border-t border-[#E2E8F0] bg-white px-5 pb-7 pt-3"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" />
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2
                id="filters-title"
                className="font-heading text-lg font-bold tracking-[-0.02em] text-[#0F172A]"
              >
                Localização e Filtros
              </h2>
              <button
                type="button"
                onClick={() => setIsFiltersOpen(false)}
                aria-label="Fechar filtros"
                className="rounded-full bg-[#F8FAFC] p-1.5 text-[#475569] hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-[75vh] space-y-5 overflow-y-auto pr-0.5">
              <div>
                <p className="text-xs font-semibold text-[#475569]">
                  Raio de busca
                </p>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {RADIUS_OPTIONS_KM.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setRadiusKm(option)}
                      className={`rounded-xl border py-2 text-xs font-bold transition-colors ${
                        radiusKm === option
                          ? "border-[#059669]/40 bg-[#ECFDF5] text-[#059669]"
                          : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:bg-slate-100"
                      }`}
                    >
                      {option} km
                    </button>
                  ))}
                </div>
              </div>

              {storeSummaries.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#475569]">
                    Supermercado
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsStorePickerOpen((prev) => !prev)}
                    aria-expanded={isStorePickerOpen}
                    aria-label="Selecionar supermercado"
                    className="mt-2 flex w-full items-center justify-between gap-2 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-left transition-colors hover:border-[#059669]/40"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Store
                        className={`h-4 w-4 shrink-0 ${
                          selectedStore ? "text-[#059669]" : "text-[#64748B]"
                        }`}
                        strokeWidth={1.75}
                      />
                      <span
                        className={`truncate text-sm font-semibold ${
                          selectedStore ? "text-[#059669]" : "text-[#0F172A]"
                        }`}
                      >
                        {selectedStore ?? "Todos os mercados"}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-xs text-[#64748B]">
                      <span>{storeSummaries.length} locais</span>
                      {isStorePickerOpen ? (
                        <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
                      ) : (
                        <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
                      )}
                    </span>
                  </button>

                  {isStorePickerOpen && (
                    <div className="mt-2 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
                      <div className="relative border-b border-[#E2E8F0] bg-[#F8FAFC] p-2">
                        <Search className="pointer-events-none absolute left-4.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
                        <input
                          type="text"
                          inputMode="search"
                          value={storeSearchQuery}
                          onChange={(e) => setStoreSearchQuery(e.target.value)}
                          placeholder="Filtrar mercados..."
                          aria-label="Filtrar mercados"
                          className="w-full rounded-xl border border-[#E2E8F0] bg-white py-1.5 pl-8 pr-7 text-xs text-[#0F172A] placeholder-[#94A3B8] outline-none focus:border-[#059669]"
                        />
                        {storeSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setStoreSearchQuery("")}
                            aria-label="Limpar busca de mercado"
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#94A3B8] hover:text-[#475569]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <div
                        className="max-h-48 divide-y divide-[#E2E8F0] overflow-y-auto"
                        role="listbox"
                        aria-label="Lista de supermercados"
                      >
                        {!storeSearchQuery.trim() && (
                          <button
                            type="button"
                            role="option"
                            aria-selected={selectedStore === null}
                            onClick={() => {
                              setSelectedStore(null);
                              setIsStorePickerOpen(false);
                            }}
                            className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition-colors ${
                              selectedStore === null
                                ? "bg-emerald-50/70 font-semibold text-[#059669]"
                                : "text-[#0F172A] hover:bg-slate-50"
                            }`}
                          >
                            <span>Todos os mercados</span>
                            <span className="flex items-center gap-2 text-[11px] text-[#64748B]">
                              <span>{offers.length} ofertas</span>
                              {selectedStore === null && (
                                <Check
                                  className="h-3.5 w-3.5 text-[#059669]"
                                  strokeWidth={2}
                                />
                              )}
                            </span>
                          </button>
                        )}

                        {filteredStores.length === 0 ? (
                          <p className="px-3.5 py-4 text-center text-xs text-[#94A3B8]">
                            Nenhum mercado encontrado.
                          </p>
                        ) : (
                          filteredStores.map((store) => {
                            const isSelected = selectedStore === store.storeName;
                            return (
                              <button
                                key={store.storeName}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => {
                                  setSelectedStore(store.storeName);
                                  setIsStorePickerOpen(false);
                                }}
                                className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition-colors ${
                                  isSelected
                                    ? "bg-emerald-50/70 font-semibold text-[#059669]"
                                    : "text-[#0F172A] hover:bg-slate-50"
                                }`}
                              >
                                <span className="truncate">
                                  {store.storeName}
                                </span>
                                <span className="flex shrink-0 items-center gap-2 text-[11px] text-[#64748B]">
                                  <span>
                                    {store.offerCount}{" "}
                                    {store.offerCount === 1
                                      ? "oferta"
                                      : "ofertas"}
                                  </span>
                                  {isSelected && (
                                    <Check
                                      className="h-3.5 w-3.5 text-[#059669]"
                                      strokeWidth={2}
                                    />
                                  )}
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    Somente ofertas ativas
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Ocultar promoções marcadas como encerradas
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={activeOnly}
                  onClick={() => setActiveOnly((prev) => !prev)}
                  className={`relative h-6 w-11 rounded-full transition-colors ${
                    activeOnly ? "bg-[#059669]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-white transition-transform ${
                      activeOnly ? "translate-x-5.5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-2 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                  <MapPin className="h-3.5 w-3.5 text-[#059669]" />
                  <span>
                    {location
                      ? `Ativo: ${location.label}`
                      : "Nenhuma localização ativa"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      useSimulatedLocation();
                      setIsFiltersOpen(false);
                    }}
                    className="rounded-xl border border-[#059669]/30 bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#059669]"
                  >
                    Usar Simulada
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      requestBrowserGps();
                      setIsFiltersOpen(false);
                    }}
                    className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#475569]"
                  >
                    Tentar GPS
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsFiltersOpen(false)}
                className="w-full rounded-full bg-[#0F172A] py-3 text-sm font-semibold text-white"
              >
                Aplicar Filtros
              </button>
            </div>
          </div>
        </div>
      )}

      <PostOfferModal
        isOpen={isPostOpen}
        onClose={() => setIsPostOpen(false)}
        onCreated={fetchOffers}
        location={location}
      />

      <OfferDetailModal
        offer={selectedOffer}
        deviceId={deviceId}
        onClose={() => setSelectedOffer(null)}
        onVote={handleVote}
        onReportExpired={handleReportExpired}
        onCommentAdded={fetchOffers}
      />
    </div>
  );
}
