"use client";

import { ChevronDown, ChevronUp, MessageSquare } from "lucide-react";
import {
  formatPriceBRL,
  formatRelativeTimePtBR,
  isFreshOffer,
} from "@/services/offer.service";
import type { OfferItem } from "@/types/offer";

interface OfferCardProps {
  offer: OfferItem;
  onVote: (offerId: string, type: "UP" | "DOWN") => void;
  onSelect: (offer: OfferItem) => void;
  votingOfferId: string | null;
}

export function OfferCard({
  offer,
  onVote,
  onSelect,
  votingOfferId,
}: OfferCardProps) {
  const isExpired = offer.status === "EXPIRED";
  const isVoting = votingOfferId === offer.id;
  const relativeTime = formatRelativeTimePtBR(offer.createdAt);
  const fresh = !isExpired && isFreshOffer(offer.createdAt);

  return (
    <article
      onClick={() => onSelect(offer)}
      className={`group flex cursor-pointer items-stretch gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white p-3 transition-colors hover:border-[#059669]/40 ${
        isExpired ? "opacity-65" : ""
      }`}
    >
      <div className="relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-xl bg-slate-100">
        <img
          src={offer.imageUrl}
          alt={offer.productName}
          className={`h-full w-full object-cover ${
            isExpired ? "grayscale" : ""
          }`}
        />
        {isExpired ? (
          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[#0F172A]/85 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white">
            ENCERRADA
          </span>
        ) : (
          offer.formattedDistance && (
            <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[#0F172A]/75 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
              {offer.formattedDistance}
            </span>
          )
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-[12px] text-[#64748B]">
            <span className="truncate font-medium text-[#475569]">
              {offer.storeName}
            </span>
            {fresh ? (
              <span className="shrink-0 font-medium text-[#059669]">
                {relativeTime}
              </span>
            ) : (
              <span className="shrink-0 text-[#94A3B8]">{relativeTime}</span>
            )}
          </div>

          <h2 className="font-heading mt-0.5 line-clamp-2 text-[15px] font-semibold leading-[1.25] tracking-[-0.02em] text-[#0F172A]">
            {offer.productName}
          </h2>
        </div>

        <div className="mt-1.5 flex items-end justify-between gap-2">
          <span
            className={`font-heading text-[20px] font-extrabold leading-none tracking-[-0.02em] tabular-nums ${
              isExpired ? "text-slate-400 line-through" : "text-[#0F172A]"
            }`}
          >
            {formatPriceBRL(offer.price)}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <div
            className={`inline-flex h-7 items-center overflow-hidden rounded-full border transition-colors ${
              offer.userVote === "UP"
                ? "border-emerald-200/80 bg-gradient-to-r from-emerald-100/90 via-emerald-50/70 to-slate-50"
                : offer.userVote === "DOWN"
                ? "border-rose-200/80 bg-gradient-to-r from-slate-50 via-rose-50/70 to-rose-100/90"
                : "border-slate-200/80 bg-slate-50"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={isVoting}
              onClick={(e) => {
                e.stopPropagation();
                onVote(offer.id, "UP");
              }}
              aria-label={`Tá Barato: ${offer.productName}`}
              title="Tá Barato"
              className={`inline-flex h-full items-center justify-center px-2.5 transition-colors hover:bg-black/[0.03] disabled:opacity-50 ${
                offer.userVote === "UP"
                  ? "text-[#059669]"
                  : "text-[#64748B] hover:text-[#059669]"
              }`}
            >
              <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <span
              className={`px-2 text-xs font-bold tabular-nums ${
                offer.userVote === "UP"
                  ? "text-[#059669]"
                  : offer.userVote === "DOWN"
                  ? "text-rose-600"
                  : "text-[#0F172A]"
              }`}
            >
              {offer.thermometerScore}
            </span>

            <button
              type="button"
              disabled={isVoting}
              onClick={(e) => {
                e.stopPropagation();
                onVote(offer.id, "DOWN");
              }}
              aria-label={`Tá Normal: ${offer.productName}`}
              title="Tá Normal"
              className={`inline-flex h-full items-center justify-center px-2.5 transition-colors hover:bg-black/[0.03] disabled:opacity-50 ${
                offer.userVote === "DOWN"
                  ? "text-rose-600"
                  : "text-[#64748B] hover:text-slate-700"
              }`}
            >
              <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(offer);
            }}
            aria-label={`Ver ${offer.commentsCount ?? 0} comentários`}
            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 text-xs font-semibold text-[#475569] transition-colors hover:bg-slate-100"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#64748B]" strokeWidth={1.5} />
            <span className="tabular-nums">{offer.commentsCount ?? 0}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
