import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  findNearbyDuplicateStores,
  rankStoresByProximity,
  validateNewStoreInput,
} from "@/services/store.service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const latParam = searchParams.get("lat");
    const lonParam = searchParams.get("lon");
    const q = searchParams.get("q") ?? "";

    const lat = latParam !== null ? Number(latParam) : Number.NaN;
    const lon = lonParam !== null ? Number(lonParam) : Number.NaN;
    const userLocation =
      Number.isFinite(lat) && Number.isFinite(lon)
        ? { latitude: lat, longitude: lon }
        : null;

    const stores = await prisma.store.findMany({
      include: {
        _count: {
          select: { offers: true },
        },
      },
    });

    const mapped = stores.map((store) => ({
      id: store.id,
      name: store.name,
      normalizedName: store.normalizedName,
      latitude: store.latitude,
      longitude: store.longitude,
      offerCount: store._count.offers,
    }));

    const ranked = rankStoresByProximity(mapped, userLocation, q);
    return NextResponse.json({ stores: ranked });
  } catch (error) {
    console.error("Failed to fetch stores:", error);
    return NextResponse.json(
      { error: "Falha ao carregar supermercados." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const force = Boolean(body.force);

    const validation = validateNewStoreInput({
      name: body.name,
      latitude:
        typeof body.latitude === "string"
          ? Number(body.latitude)
          : body.latitude,
      longitude:
        typeof body.longitude === "string"
          ? Number(body.longitude)
          : body.longitude,
    });

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    if (!force) {
      const existingStores = await prisma.store.findMany();
      const duplicates = findNearbyDuplicateStores(
        existingStores,
        validation.data.name,
        {
          latitude: validation.data.latitude,
          longitude: validation.data.longitude,
        }
      );

      if (duplicates.length > 0) {
        return NextResponse.json(
          {
            error: "Já existe um mercado parecido por perto.",
            suggestions: duplicates,
          },
          { status: 409 }
        );
      }
    }

    const created = await prisma.store.create({
      data: validation.data,
    });

    return NextResponse.json({ store: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create store:", error);
    return NextResponse.json(
      { error: "Falha ao cadastrar supermercado." },
      { status: 500 }
    );
  }
}
