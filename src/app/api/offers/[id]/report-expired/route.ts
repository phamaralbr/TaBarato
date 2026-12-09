import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  applyExpirationReport,
  computeThermometerScore,
  OfferStatus,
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

    if (!deviceId) {
      return NextResponse.json(
        { error: "deviceId é obrigatório." },
        { status: 400 }
      );
    }

    const txResult = await prisma.$transaction(async (tx) => {
      const offer = await tx.offer.findUnique({ where: { id: offerId } });
      if (!offer) {
        return { notFound: true as const };
      }

      const existingReport = await tx.expirationReport.findUnique({
        where: {
          offerId_deviceId: {
            offerId,
            deviceId,
          },
        },
      });

      const reportResult = applyExpirationReport({
        currentExpiredReports: offer.expiredReports,
        currentStatus: offer.status as OfferStatus,
        alreadyReported: Boolean(existingReport),
      });

      if (!reportResult.changed) {
        return {
          notFound: false as const,
          action: reportResult.action,
          offer,
          userReportedExpired: true,
        };
      }

      await tx.expirationReport.create({
        data: {
          offerId,
          deviceId,
        },
      });

      const updatedOffer = await tx.offer.update({
        where: { id: offerId },
        data: {
          expiredReports: reportResult.expiredReports,
          status: reportResult.status,
        },
      });

      return {
        notFound: false as const,
        action: reportResult.action,
        offer: updatedOffer,
        userReportedExpired: true,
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
      userReportedExpired: txResult.userReportedExpired,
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
    console.error("Expiration report failed:", error);
    return NextResponse.json(
      { error: "Falha ao reportar estoque esgotado." },
      { status: 500 }
    );
  }
}
