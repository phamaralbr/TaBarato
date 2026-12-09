import { PrismaClient } from "@prisma/client";
import { access, mkdir, rm, writeFile } from "fs/promises";
import path from "path";

function normalizeStoreName(name: string): string {
  const filler = new Set([
    "supermercado",
    "supermercados",
    "mercado",
    "mercados",
    "hipermercado",
    "minimercado",
    "mini",
    "loja",
    "de",
    "do",
    "da",
    "dos",
    "das",
  ]);
  const cleaned = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .trim();
  if (!cleaned) return "";
  const tokens = cleaned
    .split(/\s+/)
    .filter((token) => token.length > 0 && !filler.has(token));
  return tokens.length > 0 ? tokens.join(" ") : cleaned.replace(/\s+/g, " ");
}

const prisma = new PrismaClient();

interface SeedOffer {
  filename: string;
  photoUrl: string;
  productName: string;
  price: number;
  storeName: string;
  latitude: number;
  longitude: number;
  upvotes: number;
  downvotes: number;
  expiredReports: number;
  status: "ACTIVE" | "EXPIRED";
  minutesAgo: number;
  comments: Array<{ authorName: string; text: string }>;
}

// Base coordinates: Jardim Botânico, Brasília - DF (-15.8697, -47.7967)
const SEED_OFFERS: SeedOffer[] = [
  {
    filename: "seed-cafe-pilao.jpg",
    photoUrl:
      "https://plus.unsplash.com/premium_photo-1725408081103-609b298e3397?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    productName: "Café Pilão Tradicional 500g",
    price: 15.99,
    storeName: "Supermercado Dona de Casa — Jardim Botânico",
    latitude: -15.8732,
    longitude: -47.7938,
    upvotes: 14,
    downvotes: 1,
    expiredReports: 0,
    status: "ACTIVE",
    minutesAgo: 12,
    comments: [
      {
        authorName: "Camila S.",
        text: "Acabei de passar no corredor 3, ainda tem bastante pacote na prateleira!",
      },
      {
        authorName: "Rafael M.",
        text: "Preço excelente, ontem estava R$ 21,90.",
      },
    ],
  },
  {
    filename: "seed-leite-integral.jpg",
    photoUrl:
      "https://plus.unsplash.com/premium_photo-1664305044490-e87211947cbd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    productName: "Leite Integral Piracanjuba 1L",
    price: 4.29,
    storeName: "Big Box — Jardim Botânico",
    latitude: -15.8615,
    longitude: -47.8075,
    upvotes: 9,
    downvotes: 0,
    expiredReports: 0,
    status: "ACTIVE",
    minutesAgo: 28,
    comments: [
      {
        authorName: "Vizinho Anônimo",
        text: "Limite de 12 caixas por CPF, mas o estoque tá cheio.",
      },
    ],
  },
  {
    filename: "seed-arroz-5kg.jpg",
    photoUrl:
      "https://plus.unsplash.com/premium_photo-1686981905845-474e850e1a67?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    productName: "Arroz Branco Tipo 1 Tio João 5kg",
    price: 24.9,
    storeName: "Supermercado Bellavia — Jardins Mangueiral",
    latitude: -15.891,
    longitude: -47.7815,
    upvotes: 7,
    downvotes: 1,
    expiredReports: 0,
    status: "ACTIVE",
    minutesAgo: 45,
    comments: [
      {
        authorName: "Marcos Vinicius",
        text: "Validade longa, lote novo!",
      },
    ],
  },
  {
    filename: "seed-azeite-gallo.jpg",
    photoUrl:
      "https://plus.unsplash.com/premium_photo-1690339279876-e865c887b7b4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    productName: "Azeite Extra Virgem Gallo 500ml",
    price: 34.9,
    storeName: "Pão de Açúcar — Lago Sul QI 11",
    latitude: -15.8445,
    longitude: -47.835,
    upvotes: 15,
    downvotes: 2,
    expiredReports: 1,
    status: "ACTIVE",
    minutesAgo: 62,
    comments: [
      {
        authorName: "Juliana T.",
        text: "Ótimo preço pro Gallo vidro escuro!",
      },
    ],
  },
  {
    filename: "seed-picanha.jpg",
    photoUrl:
      "https://plus.unsplash.com/premium_photo-1723672929404-36ba6ed8ab50?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    productName: "Picanha Bovina Resfriada (kg)",
    price: 54.9,
    storeName: "Oba Hortifruti — Lago Sul QI 05",
    latitude: -15.839,
    longitude: -47.852,
    upvotes: 18,
    downvotes: 1,
    expiredReports: 0,
    status: "ACTIVE",
    minutesAgo: 85,
    comments: [
      {
        authorName: "Eduardo Lima",
        text: "Peças bonitas e bem marmorizadas no açougue hoje.",
      },
    ],
  },
  {
    filename: "seed-heineken.jpg",
    photoUrl:
      "https://images.unsplash.com/photo-1618885472179-5e474019f2a9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    productName: "Cerveja Heineken Long Neck 330ml (Pack c/ 6)",
    price: 32.94,
    storeName: "Carrefour Bairro — Lago Sul",
    latitude: -15.831,
    longitude: -47.871,
    upvotes: 11,
    downvotes: 2,
    expiredReports: 0,
    status: "ACTIVE",
    minutesAgo: 105,
    comments: [],
  },
  {
    filename: "seed-sabao-omo.jpg",
    photoUrl:
      "https://plus.unsplash.com/premium_photo-1681284938563-852a6e4a45e7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    productName: "Sabão em Pó Omo Lavagem Perfeita 1,6kg",
    price: 19.9,
    storeName: "Supermercado Comper — Asa Sul 214",
    latitude: -15.8225,
    longitude: -47.899,
    upvotes: 4,
    downvotes: 1,
    expiredReports: 3,
    status: "EXPIRED",
    minutesAgo: 150,
    comments: [
      {
        authorName: "Fernanda R.",
        text: "Acabou o estoque promocional, agora voltou para R$ 28,90.",
      },
      {
        authorName: "Vizinho Anônimo",
        text: "Confirmado, placa de promoção já foi retirada.",
      },
    ],
  },
  {
    filename: "seed-feijao-carioca.jpg",
    photoUrl:
      "https://plus.unsplash.com/premium_photo-1726729279950-224b83ae7a75?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    productName: "Feijão Carioca Kicaldo 1kg",
    price: 6.49,
    storeName: "Atacadão Dia a Dia — SIA / Park Sul",
    latitude: -15.815,
    longitude: -47.925,
    upvotes: 6,
    downvotes: 0,
    expiredReports: 0,
    status: "ACTIVE",
    minutesAgo: 185,
    comments: [],
  },
  {
    filename: "seed-queijo-mussarela.jpg",
    photoUrl:
      "https://plus.unsplash.com/premium_photo-1733259709671-9dbf22bf02cc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    productName: "Queijo Mussarela Fatiado (kg)",
    price: 38.9,
    storeName: "Supermercado Veneza — Asa Sul 408",
    latitude: -15.8105,
    longitude: -47.895,
    upvotes: 5,
    downvotes: 1,
    expiredReports: 0,
    status: "ACTIVE",
    minutesAgo: 210,
    comments: [
      {
        authorName: "Patrícia G.",
        text: "Fatiado na hora na padaria, bem fresquinho.",
      },
    ],
  },
  {
    filename: "seed-oleo-soja.jpg",
    photoUrl:
      "https://plus.unsplash.com/premium_photo-1668616815449-b61c3f4d4f44?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
    productName: "Óleo de Soja Liza 900ml",
    price: 5.79,
    storeName: "Supermercado Big Box — Asa Norte 206",
    latitude: -15.768,
    longitude: -47.882,
    upvotes: 8,
    downvotes: 0,
    expiredReports: 0,
    status: "ACTIVE",
    minutesAgo: 240,
    comments: [],
  },
];

async function downloadProductPhoto(
  url: string,
  destPath: string
): Promise<void> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const arrayBuffer = await res.arrayBuffer();
    await writeFile(destPath, Buffer.from(arrayBuffer));
  } catch (err) {
    try {
      await access(destPath);
    } catch {
      throw new Error(
        `Failed to download ${url} and no local file exists: ${String(err)}`
      );
    }
  }
}

async function main() {
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });

  // Clean up previous SVG seed files if present
  for (const oldSvg of [
    "seed-cafe-pilao.svg",
    "seed-leite-integral.svg",
    "seed-arroz-5kg.svg",
    "seed-azeite-gallo.svg",
    "seed-picanha.svg",
    "seed-heineken.svg",
    "seed-sabao-omo.svg",
    "seed-feijao-carioca.svg",
    "seed-queijo-mussarela.svg",
    "seed-oleo-soja.svg",
  ]) {
    await rm(path.join(uploadsDir, oldSvg), { force: true });
  }

  await prisma.expirationReport.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.vote.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.store.deleteMany();

  const now = Date.now();

  for (const item of SEED_OFFERS) {
    const destPath = path.join(uploadsDir, item.filename);
    await downloadProductPhoto(item.photoUrl, destPath);

    const store = await prisma.store.create({
      data: {
        name: item.storeName,
        normalizedName: normalizeStoreName(item.storeName),
        latitude: item.latitude,
        longitude: item.longitude,
      },
    });

    const createdOffer = await prisma.offer.create({
      data: {
        productName: item.productName,
        price: item.price,
        storeName: store.name,
        storeId: store.id,
        imageUrl: `/uploads/${item.filename}`,
        latitude: item.latitude,
        longitude: item.longitude,
        upvotes: item.upvotes,
        downvotes: item.downvotes,
        expiredReports: item.expiredReports,
        status: item.status,
        createdAt: new Date(now - item.minutesAgo * 60_000),
        comments: {
          create: item.comments.map((c, idx) => ({
            authorName: c.authorName,
            text: c.text,
            createdAt: new Date(now - (item.minutesAgo - idx - 1) * 60_000),
          })),
        },
      },
    });

    if (item.expiredReports > 0) {
      await prisma.expirationReport.createMany({
        data: Array.from({ length: item.expiredReports }, (_, idx) => ({
          offerId: createdOffer.id,
          deviceId: `seed-reporter-${idx + 1}`,
        })),
      });
    }
  }

  console.log(
    `Seeded ${SEED_OFFERS.length} offers with real product photos around Brasília - DF.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
