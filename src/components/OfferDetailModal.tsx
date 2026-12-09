"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  MapPin,
  Send,
  Share2,
  Store,
  X,
} from "lucide-react";
import {
  buildWhatsAppShareText,
  formatPriceBRL,
  formatRelativeTimePtBR,
  isFreshOffer,
} from "@/services/offer.service";
import type { OfferDetail, OfferItem } from "@/types/offer";

interface OfferDetailModalProps {
  offer: OfferItem | null;
  deviceId: string;
  onClose: () => void;
  onVote: (offerId: string, type: "UP" | "DOWN") => Promise<void>;
  onReportExpired: (offerId: string) => Promise<void>;
  onCommentAdded: () => void;
}

export function OfferDetailModal({
  offer,
  deviceId,
  onClose,
  onVote,
  onReportExpired,
  onCommentAdded,
}: OfferDetailModalProps) {
  const [detail, setDetail] = useState<OfferDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  useEffect(() => {
    if (!offer) {
      setDetail(null);
      return;
    }

    let cancelled = false;
    const loadDetail = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/offers/${offer.id}?deviceId=${encodeURIComponent(deviceId)}`
        );
        const data = await res.json();
        if (!cancelled && res.ok) {
          setDetail({
            ...data.offer,
            formattedDistance: offer.formattedDistance,
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadDetail();
    return () => {
      cancelled = true;
    };
  }, [offer, deviceId]);

  if (!offer) return null;

  const current = detail ?? offer;
  const isExpired = current.status === "EXPIRED";
  const relativeTime = formatRelativeTimePtBR(current.createdAt);
  const fresh = !isExpired && isFreshOffer(current.createdAt);

  const refreshDetail = async () => {
    const res = await fetch(
      `/api/offers/${current.id}?deviceId=${encodeURIComponent(deviceId)}`
    );
    if (res.ok) {
      const data = await res.json();
      setDetail({
        ...data.offer,
        formattedDistance: offer.formattedDistance,
      });
    }
  };

  const handleVoteClick = async (type: "UP" | "DOWN") => {
    await onVote(current.id, type);
    await refreshDetail();
  };

  const handleReportExpiredClick = async () => {
    await onReportExpired(current.id);
    await refreshDetail();
  };

  const handleShareWhatsApp = async () => {
    const message = buildWhatsAppShareText({
      storeName: current.storeName,
      productName: current.productName,
      price: current.price,
    });

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `TáBarato: ${current.productName}`,
          text: message,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to WhatsApp URL
      }
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommentError(null);
    if (!commentText.trim()) {
      setCommentError("Por favor, escreva um comentário.");
      return;
    }

    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/offers/${current.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName,
          text: commentText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Não foi possível publicar o comentário.");
      }

      setCommentText("");
      setDetail((prev) =>
        prev
          ? { ...prev, comments: [data.comment, ...prev.comments] }
          : prev
      );
      onCommentAdded();
    } catch (err) {
      setCommentError(
        err instanceof Error
          ? err.message
          : "Não foi possível publicar o comentário."
      );
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offer-detail-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="no-scrollbar max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-[#E2E8F0] bg-white pb-7"
      >
        <div className="relative h-52 w-full bg-slate-100">
          <img
            src={current.imageUrl}
            alt={current.productName}
            className={`h-full w-full object-cover ${
              isExpired ? "grayscale opacity-80" : ""
            }`}
          />
          <div className="absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded-full bg-white/70" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes da oferta"
            className="absolute right-3 top-3 rounded-full bg-[#0F172A]/75 p-2 text-white backdrop-blur-xs hover:bg-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>
          {isExpired ? (
            <span className="absolute bottom-3 left-3 rounded-full bg-[#0F172A]/85 px-3 py-1 text-[11px] font-bold tracking-wider text-white">
              ENCERRADA
            </span>
          ) : (
            offer.formattedDistance && (
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#0F172A]/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                <MapPin className="h-3 w-3 text-[#059669]" />
                {offer.formattedDistance}
              </span>
            )
          )}
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#475569]">
              <Store className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
              <span className="truncate">{current.storeName}</span>
            </span>
            {fresh ? (
              <span className="shrink-0 font-medium text-[#059669]">
                {relativeTime}
              </span>
            ) : (
              <span className="shrink-0 text-[#94A3B8]">{relativeTime}</span>
            )}
          </div>

          <div className="mt-1.5 flex items-start justify-between gap-3">
            <h2
              id="offer-detail-title"
              className="font-heading text-lg font-bold leading-snug tracking-[-0.02em] text-[#0F172A]"
            >
              {current.productName}
            </h2>
            <span
              className={`font-heading shrink-0 text-2xl font-extrabold tracking-[-0.02em] tabular-nums ${
                isExpired ? "text-slate-400 line-through" : "text-[#0F172A]"
              }`}
            >
              {formatPriceBRL(current.price)}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-y border-[#E2E8F0] py-3">
            <div
              className={`inline-flex h-9 items-center overflow-hidden rounded-full border transition-colors ${
                current.userVote === "UP"
                  ? "border-emerald-200/80 bg-gradient-to-r from-emerald-100/90 via-emerald-50/70 to-slate-50"
                  : current.userVote === "DOWN"
                  ? "border-rose-200/80 bg-gradient-to-r from-slate-50 via-rose-50/70 to-rose-100/90"
                  : "border-slate-200/80 bg-slate-50"
              }`}
            >
              <button
                type="button"
                onClick={() => handleVoteClick("UP")}
                aria-label="Tá Barato"
                className={`inline-flex h-full items-center justify-center px-3 transition-colors hover:bg-black/[0.03] ${
                  current.userVote === "UP"
                    ? "text-[#059669]"
                    : "text-[#64748B] hover:text-[#059669]"
                }`}
              >
                <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
              </button>

              <span
                className={`px-3 text-sm font-extrabold tabular-nums ${
                  current.userVote === "UP"
                    ? "text-[#059669]"
                    : current.userVote === "DOWN"
                    ? "text-rose-600"
                    : "text-[#0F172A]"
                }`}
              >
                {current.thermometerScore}
              </span>

              <button
                type="button"
                onClick={() => handleVoteClick("DOWN")}
                aria-label="Tá Normal"
                className={`inline-flex h-full items-center justify-center px-3 transition-colors hover:bg-black/[0.03] ${
                  current.userVote === "DOWN"
                    ? "text-rose-600"
                    : "text-[#64748B] hover:text-slate-700"
                }`}
              >
                <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <button
              type="button"
              disabled={current.userReportedExpired || isExpired}
              onClick={handleReportExpiredClick}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors disabled:cursor-default ${
                current.userReportedExpired || isExpired
                  ? "border-[#059669]/30 bg-[#ECFDF5] text-[#059669]"
                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              }`}
            >
              {current.userReportedExpired || isExpired ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Você avisou que acabou</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Avisar que acabou</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#059669] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
          >
            <Share2 className="h-4 w-4" />
            Compartilhar no WhatsApp
          </button>

          <div className="mt-5">
            <h3 className="font-heading text-sm font-bold tracking-[-0.02em] text-[#0F172A]">
              Comentários dos Vizinhos (
              {detail?.comments.length ?? offer.commentsCount ?? 0})
            </h3>

            <form onSubmit={handleCommentSubmit} className="mt-3 space-y-2">
              {commentError && (
                <p className="text-xs font-medium text-rose-600">
                  {commentError}
                </p>
              )}
              <input
                type="text"
                placeholder="Seu nome (opcional, padrão: Vizinho Anônimo)"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#059669] focus:bg-white"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ainda tem na prateleira? Conte para os vizinhos..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] outline-none focus:border-[#059669] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={submittingComment}
                  aria-label="Enviar comentário"
                  className="inline-flex items-center justify-center rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
                >
                  {submittingComment ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </div>
            </form>

            <div className="mt-4 space-y-2.5">
              {loading && !detail ? (
                <div className="flex items-center gap-2 py-4 text-xs text-[#64748B]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Carregando comentários...
                </div>
              ) : detail && detail.comments.length > 0 ? (
                detail.comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0F172A]">
                        {comment.authorName}
                      </span>
                      <span className="text-[#94A3B8]">
                        {formatRelativeTimePtBR(comment.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#475569]">{comment.text}</p>
                  </div>
                ))
              ) : (
                <p className="py-3 text-center text-xs text-[#94A3B8]">
                  Nenhum comentário ainda. Seja o primeiro vizinho a avisar!
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
