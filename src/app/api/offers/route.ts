import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_RADIUS_KM,
  filterAndSortByProximity,
} from "@/services/geo.service";
import {
  computeThermometerScore,
  validateNewOfferInput,
} from "@/services/offer.service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const latParam = searchParams.get("lat");
    const lonParam = searchParams.get("lon");
    const radiusParam = searchParams.get("radius");
    const deviceId = searchParams.get("deviceId")?.trim() || null;

    const lat = latParam !== null ? Number(latParam) : Number.NaN;
    const lon = lonParam !== null ? Number(lonParam) : Number.NaN;
    const radius =
      radiusParam !== null ? Number(radiusParam) : DEFAULT_RADIUS_KM;

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return NextResponse.json(
        { error: "Parâmetros lat e lon válidos são obrigatórios." },
        { status: 400 }
      );
    }

    const offers = await prisma.offer.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { comments: true },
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

    const enriched = offers.map((offer) => ({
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
      commentsCount: offer._count.comments,
      thermometerScore: computeThermometerScore(offer.upvotes, offer.downvotes),
      userVote:
        Array.isArray(offer.votes) && offer.votes.length > 0
          ? offer.votes[0].type
          : null,
      userReportedExpired:
        Array.isArray(offer.expirationReports) &&
        offer.expirationReports.length > 0,
    }));

    const filtered = filterAndSortByProximity(
      enriched,
      { latitude: lat, longitude: lon },
      radius
    );

    return NextResponse.json({ offers: filtered });
  } catch (error) {
    console.error("Failed to fetch offers:", error);
    return NextResponse.json(
      { error: "Falha ao carregar ofertas." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const storeId =
      typeof body.storeId === "string" && body.storeId.trim()
        ? body.storeId.trim()
        : null;

    let resolvedStoreName = body.storeName;
    let resolvedLat =
      typeof body.latitude === "string" ? Number(body.latitude) : body.latitude;
    let resolvedLon =
      typeof body.longitude === "string"
        ? Number(body.longitude)
        : body.longitude;

    if (storeId) {
      const canonicalStore = await prisma.store.findUnique({
        where: { id: storeId },
      });
      if (!canonicalStore) {
        return NextResponse.json(
          { error: "Supermercado selecionado não encontrado." },
          { status: 404 }
        );
      }
      resolvedStoreName = canonicalStore.name;
      if (!Number.isFinite(resolvedLat) || !Number.isFinite(resolvedLon)) {
        resolvedLat = canonicalStore.latitude;
        resolvedLon = canonicalStore.longitude;
      }
    }

    const validation = validateNewOfferInput({
      productName: body.productName,
      price: typeof body.price === "string" ? Number(body.price) : body.price,
      storeName: resolvedStoreName,
      imageUrl: body.imageUrl,
      latitude: resolvedLat,
      longitude: resolvedLon,
    });

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const created = await prisma.offer.create({
      data: {
        ...validation.data,
        storeId,
        status: "ACTIVE",
      },
    });

    return NextResponse.json({ offer: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create offer:", error);
    return NextResponse.json(
      { error: "Falha ao criar oferta." },
      { status: 500 }
    );
  }
}
