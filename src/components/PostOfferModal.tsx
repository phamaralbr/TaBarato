"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Camera,
  Check,
  ChevronDown,
  Loader2,
  MapPin,
  Plus,
  Search,
  Store,
  X,
} from "lucide-react";
import { rankStoresByProximity } from "@/services/store.service";
import type { UserLocation } from "@/types/offer";

interface StoreOption {
  id: string;
  name: string;
  normalizedName: string;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
  formattedDistance: string | null;
}

interface PostOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
  location: UserLocation | null;
}

export function PostOfferModal({
  isOpen,
  onClose,
  onCreated,
  location,
}: PostOfferModalProps) {
  const [productName, setProductName] = useState("");
  const [price, setPrice] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [latitude, setLatitude] = useState<string>(
    location ? String(location.latitude) : "-15.8697"
  );
  const [longitude, setLongitude] = useState<string>(
    location ? String(location.longitude) : "-47.7967"
  );

  const [stores, setStores] = useState<StoreOption[]>([]);
  const [loadingStores, setLoadingStores] = useState(false);
  const [selectedStore, setSelectedStore] = useState<StoreOption | null>(null);
  const [isStoreDropdownOpen, setIsStoreDropdownOpen] = useState(false);
  const [storeQuery, setStoreQuery] = useState("");
  const [creatingStore, setCreatingStore] = useState(false);
  const [duplicateSuggestions, setDuplicateSuggestions] = useState<
    StoreOption[]
  >([]);
  const [pendingStoreName, setPendingStoreName] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const lat = location ? location.latitude : -15.8697;
    const lon = location ? location.longitude : -47.7967;
    setLatitude(String(lat));
    setLongitude(String(lon));

    let cancelled = false;
    const loadStores = async () => {
      setLoadingStores(true);
      try {
        const res = await fetch(`/api/stores?lat=${lat}&lon=${lon}`);
        const data = await res.json();
        if (!cancelled && res.ok) {
          setStores(data.stores ?? []);
        }
      } finally {
        if (!cancelled) setLoadingStores(false);
      }
    };

    loadStores();
    return () => {
      cancelled = true;
    };
  }, [isOpen, location]);

  if (!isOpen) return null;

  const userCoords =
    Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))
      ? { latitude: Number(latitude), longitude: Number(longitude) }
      : null;

  const filteredStores = rankStoresByProximity(stores, userCoords, storeQuery);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    setFile(selected);
    if (selected) {
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleUseCurrentLocation = () => {
    if (location) {
      setLatitude(String(location.latitude));
      setLongitude(String(location.longitude));
    }
  };

  const handleSelectStore = (store: StoreOption) => {
    setSelectedStore(store);
    setLatitude(String(store.latitude));
    setLongitude(String(store.longitude));
    setIsStoreDropdownOpen(false);
    setStoreQuery("");
    setDuplicateSuggestions([]);
    setPendingStoreName(null);
    setError(null);
  };

  const handleCreateStore = async (name: string, force: boolean = false) => {
    setError(null);
    setCreatingStore(true);
    try {
      const res = await fetch("/api/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          latitude: Number(latitude),
          longitude: Number(longitude),
          force,
        }),
      });
      const data = await res.json();

      if (res.status === 409 && Array.isArray(data.suggestions)) {
        setDuplicateSuggestions(data.suggestions);
        setPendingStoreName(name);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Não foi possível cadastrar o mercado.");
      }

      const created: StoreOption = {
        ...data.store,
        distanceKm: 0,
        formattedDistance: "0.0 km",
      };
      setStores((prev) => [created, ...prev]);
      handleSelectStore(created);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao cadastrar mercado."
      );
    } finally {
      setCreatingStore(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!file) {
      setError("Por favor, anexe uma foto do produto em promoção.");
      return;
    }

    if (!selectedStore) {
      setError("Por favor, selecione ou adicione o supermercado.");
      setIsStoreDropdownOpen(true);
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();

      if (!uploadRes.ok) {
        throw new Error(uploadData.error || "Falha ao enviar a imagem.");
      }

      const offerRes = await fetch("/api/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName,
          price: Number(price),
          storeId: selectedStore.id,
          storeName: selectedStore.name,
          imageUrl: uploadData.imageUrl,
          latitude: Number(latitude),
          longitude: Number(longitude),
        }),
      });
      const offerData = await offerRes.json();

      if (!offerRes.ok) {
        throw new Error(
          offerData.error || "Não foi possível publicar a oferta."
        );
      }

      setProductName("");
      setPrice("");
      setSelectedStore(null);
      setStoreQuery("");
      setFile(null);
      setPreviewUrl(null);
      onCreated();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ocorreu um erro inesperado."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const trimmedQuery = storeQuery.trim();
  const hasExactMatch = filteredStores.some(
    (s) => s.name.toLowerCase() === trimmedQuery.toLowerCase()
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-offer-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="no-scrollbar max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-[#E2E8F0] bg-white px-5 pb-7 pt-3"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" />

        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <h2
            id="post-offer-title"
            className="font-heading text-lg font-bold tracking-[-0.02em] text-[#0F172A]"
          >
            Nova Oferta
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar nova oferta"
            className="rounded-full bg-[#F8FAFC] p-1.5 text-[#475569] hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#475569]">
              Foto do Produto *
            </label>
            <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] p-4 text-center transition-colors hover:border-[#059669] hover:bg-[#ECFDF5]/50">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Pré-visualização da oferta"
                  className="max-h-40 rounded-xl object-contain"
                />
              ) : (
                <>
                  <Camera className="h-7 w-7 text-[#94A3B8]" />
                  <span className="mt-2 text-xs font-semibold text-[#475569]">
                    Toque para enviar foto da gôndola ou produto
                  </span>
                  <span className="mt-0.5 text-[11px] text-[#94A3B8]">
                    JPEG, PNG, WebP até 5MB
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Foto do Produto"
              />
            </label>
          </div>

          <div>
            <label
              htmlFor="offer-product-name"
              className="block text-xs font-semibold text-[#475569]"
            >
              Nome do Produto *
            </label>
            <input
              id="offer-product-name"
              type="text"
              required
              placeholder="Ex.: Café Pilão Tradicional 500g"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#059669] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="offer-price"
              className="block text-xs font-semibold text-[#475569]"
            >
              Preço (R$) *
            </label>
            <input
              id="offer-price"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="14,99"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm tabular-nums text-[#0F172A] outline-none focus:border-[#059669] focus:bg-white"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#475569]">
              Supermercado *
            </span>
            <button
              type="button"
              onClick={() => setIsStoreDropdownOpen((prev) => !prev)}
              aria-expanded={isStoreDropdownOpen}
              aria-label="Selecionar supermercado da oferta"
              className="mt-1 flex w-full items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-left text-sm transition-colors hover:border-[#059669]/40"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Store
                  className={`h-4 w-4 shrink-0 ${
                    selectedStore ? "text-[#059669]" : "text-[#94A3B8]"
                  }`}
                  strokeWidth={1.75}
                />
                <span
                  className={`truncate ${
                    selectedStore
                      ? "font-semibold text-[#0F172A]"
                      : "text-[#94A3B8]"
                  }`}
                >
                  {selectedStore
                    ? selectedStore.name
                    : "Selecionar ou adicionar mercado..."}
                </span>
              </span>
              <ChevronDown
                className="h-4 w-4 shrink-0 text-[#64748B]"
                strokeWidth={1.75}
              />
            </button>

            {isStoreDropdownOpen && (
              <div className="mt-2 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
                <div className="relative border-b border-[#E2E8F0] bg-[#F8FAFC] p-2">
                  <Search className="pointer-events-none absolute left-4.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    type="text"
                    inputMode="search"
                    value={storeQuery}
                    onChange={(e) => {
                      setStoreQuery(e.target.value);
                      setDuplicateSuggestions([]);
                      setPendingStoreName(null);
                    }}
                    placeholder="Buscar mercado próximo..."
                    aria-label="Buscar mercado próximo"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-white py-1.5 pl-8 pr-7 text-xs text-[#0F172A] placeholder-[#94A3B8] outline-none focus:border-[#059669]"
                  />
                  {storeQuery && (
                    <button
                      type="button"
                      onClick={() => setStoreQuery("")}
                      aria-label="Limpar busca de mercado"
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#94A3B8] hover:text-[#475569]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {duplicateSuggestions.length > 0 && pendingStoreName && (
                  <div className="border-b border-amber-200 bg-amber-50 p-3 text-xs">
                    <div className="flex items-start gap-2 font-semibold text-amber-900">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>
                        Já existe um mercado parecido por perto. Você quis dizer:
                      </span>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {duplicateSuggestions.map((sug) => (
                        <button
                          key={sug.id}
                          type="button"
                          onClick={() => handleSelectStore(sug)}
                          className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-white px-3 py-2 text-left font-semibold text-[#0F172A] hover:border-[#059669]"
                        >
                          <span className="truncate">{sug.name}</span>
                          {sug.formattedDistance && (
                            <span className="shrink-0 text-[11px] text-[#059669]">
                              {sug.formattedDistance}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={creatingStore}
                      onClick={() => handleCreateStore(pendingStoreName, true)}
                      className="mt-2 text-[11px] font-semibold text-amber-800 underline hover:text-amber-950"
                    >
                      Não, cadastrar &ldquo;{pendingStoreName}&rdquo; mesmo assim
                    </button>
                  </div>
                )}

                <div className="max-h-44 divide-y divide-[#E2E8F0] overflow-y-auto">
                  {loadingStores ? (
                    <div className="flex items-center justify-center gap-2 py-4 text-xs text-[#64748B]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#059669]" />
                      Buscando mercados próximos...
                    </div>
                  ) : (
                    <>
                      {filteredStores.map((store) => {
                        const isSelected = selectedStore?.id === store.id;
                        return (
                          <button
                            key={store.id}
                            type="button"
                            onClick={() => handleSelectStore(store)}
                            className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition-colors ${
                              isSelected
                                ? "bg-emerald-50/70 font-semibold text-[#059669]"
                                : "text-[#0F172A] hover:bg-slate-50"
                            }`}
                          >
                            <span className="truncate">{store.name}</span>
                            <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-[#64748B]">
                              {store.formattedDistance && (
                                <span>{store.formattedDistance}</span>
                              )}
                              {isSelected && (
                                <Check
                                  className="h-3.5 w-3.5 text-[#059669]"
                                  strokeWidth={2}
                                />
                              )}
                            </span>
                          </button>
                        );
                      })}

                      {trimmedQuery.length >= 2 && !hasExactMatch && (
                        <button
                          type="button"
                          disabled={creatingStore}
                          onClick={() => handleCreateStore(trimmedQuery, false)}
                          className="flex w-full items-center gap-2 bg-[#ECFDF5]/60 px-3.5 py-2.5 text-left text-xs font-semibold text-[#059669] hover:bg-[#ECFDF5] disabled:opacity-60"
                        >
                          {creatingStore ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                          <span>
                            Adicionar mercado: &ldquo;{trimmedQuery}&rdquo;
                          </span>
                        </button>
                      )}

                      {filteredStores.length === 0 && trimmedQuery.length < 2 && (
                        <p className="px-3.5 py-4 text-center text-xs text-[#94A3B8]">
                          Digite o nome do mercado para buscar ou cadastrar.
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                <MapPin className="h-3.5 w-3.5 text-[#059669]" />
                Coordenadas
              </span>
              {location && (
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  className="text-xs font-semibold text-[#059669] hover:underline"
                >
                  Usar localização ativa
                </button>
              )}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input
                type="number"
                step="any"
                required
                aria-label="Latitude"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs tabular-nums text-[#475569] outline-none focus:border-[#059669]"
              />
              <input
                type="number"
                step="any"
                required
                aria-label="Longitude"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs tabular-nums text-[#475569] outline-none focus:border-[#059669]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#059669] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? "Publicando Oferta..." : "Publicar Oferta"}
          </button>
        </form>
      </div>
    </div>
  );
}
