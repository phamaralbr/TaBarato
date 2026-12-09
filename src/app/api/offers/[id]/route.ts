import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeThermometerScore } from "@/services/offer.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const deviceId = searchParams.get("deviceId")?.trim() || null;

    const offer = await prisma.offer.findUnique({
      where: { id },
      include: {
        comments: {
          orderBy: { createdAt: "desc" },
        },
        votes: deviceId
          ? {
              where: { deviceId },
              select: { type: true },
            }
          : false,
        expirationReports: deviceId
          ? {
              where: { deviceId },
              select: { id: true },
            }
          : false,
      },
    });

    if (!offer) {
      return NextResponse.json(
        { error: "Oferta não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      offer: {
        id: offer.id,
        productName: offer.productName,
        price: offer.price,
        storeName: offer.storeName,
        imageUrl: offer.imageUrl,
        latitude: offer.latitude,
        longitude: offer.longitude,
        upvotes: offer.upvotes,
        downvotes: offer.downvotes,
        expiredReports: offer.expiredReports,
        status: offer.status,
        createdAt: offer.createdAt.toISOString(),
        thermometerScore: computeThermometerScore(offer.upvotes, offer.downvotes),
        userVote:
          Array.isArray(offer.votes) && offer.votes.length > 0
            ? offer.votes[0].type
            : null,
        userReportedExpired:
          Array.isArray(offer.expirationReports) &&
          offer.expirationReports.length > 0,
        comments: offer.comments.map((c) => ({
          id: c.id,
          offerId: c.offerId,
          authorName: c.authorName,
          text: c.text,
          createdAt: c.createdAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    console.error("Failed to fetch offer detail:", error);
    return NextResponse.json(
      { error: "Falha ao carregar detalhes da oferta." },
      { status: 500 }
    );
  }
}
