import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  applyVote,
  computeThermometerScore,
  VoteType,
} from "@/services/offer.service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: offerId } = await context.params;
    const body = await request.json();

    const deviceId =
      typeof body.deviceId === "string" ? body.deviceId.trim() : "";
    const voteType = body.type;

    if (!deviceId) {
      return NextResponse.json(
        { error: "deviceId é obrigatório." },
        { status: 400 }
      );
    }

    if (voteType !== "UP" && voteType !== "DOWN") {
      return NextResponse.json(
        { error: "Tipo de voto deve ser UP ou DOWN." },
        { status: 400 }
      );
    }

    const txResult = await prisma.$transaction(async (tx) => {
      const offer = await tx.offer.findUnique({ where: { id: offerId } });
      if (!offer) {
        return { notFound: true as const };
      }

      const existingVote = await tx.vote.findUnique({
        where: {
          offerId_deviceId: {
            offerId,
            deviceId,
          },
        },
      });

      const voteResult = applyVote({
        currentUpvotes: offer.upvotes,
        currentDownvotes: offer.downvotes,
        existingVoteType: (existingVote?.type as VoteType | undefined) ?? null,
        newVoteType: voteType,
      });

      if (!voteResult.changed) {
        return {
          notFound: false as const,
          action: voteResult.action,
          offer,
          userVote: existingVote?.type ?? voteType,
        };
      }

      await tx.vote.upsert({
        where: {
          offerId_deviceId: {
            offerId,
            deviceId,
          },
        },
        update: { type: voteType },
        create: {
          offerId,
          deviceId,
          type: voteType,
        },
      });

      const updatedOffer = await tx.offer.update({
        where: { id: offerId },
        data: {
          upvotes: voteResult.upvotes,
          downvotes: voteResult.downvotes,
        },
      });

      return {
        notFound: false as const,
        action: voteResult.action,
        offer: updatedOffer,
        userVote: voteType,
      };
    });

    if (txResult.notFound) {
      return NextResponse.json(
        { error: "Oferta não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      action: txResult.action,
      userVote: txResult.userVote,
      offer: {
        ...txResult.offer,
        createdAt: txResult.offer.createdAt.toISOString(),
        thermometerScore: computeThermometerScore(
          txResult.offer.upvotes,
          txResult.offer.downvotes
        ),
      },
    });
  } catch (error) {
    console.error("Vote failed:", error);
    return NextResponse.json(
      { error: "Falha ao registrar voto." },
      { status: 500 }
    );
  }
}
