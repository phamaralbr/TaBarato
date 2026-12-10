import type { OfferComment } from "@/types/offer";

export interface DemoStoreRecord {
  id: string;
  name: string;
  normalizedName: string;
  latitude: number;
  longitude: number;
}

export interface DemoOfferRecord {
  id: string;
  productName: string;
  price: number;
  storeName: string;
  storeId: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  upvotes: number;
  downvotes: number;
  expiredReports: number;
  status: "ACTIVE" | "EXPIRED";
  createdAt: string;
}

export interface DemoVoteRecord {
  offerId: string;
  deviceId: string;
  type: "UP" | "DOWN";
}

export interface DemoExpirationReportRecord {
  offerId: string;
  deviceId: string;
}

export interface DemoState {
  stores: DemoStoreRecord[];
  offers: DemoOfferRecord[];
  votes: DemoVoteRecord[];
  expirationReports: DemoExpirationReportRecord[];
  comments: OfferComment[];
}

export function createInitialDemoState(): DemoState {
  const now = Date.now();

  const rawItems = [
    {
      id: "demo-offer-1",
      storeId: "demo-store-1",
      storeName: "Supermercado Dona de Casa - Jardim Botânico",
      normalizedName: "dona casa jardim botanico",
      productName: "Café Pilão Tradicional 500g",
      price: 15.99,
      imageUrl: "/uploads/seed-cafe-pilao.jpg",
      latitude: -15.8732,
      longitude: -47.7938,
      upvotes: 14,
      downvotes: 1,
      expiredReports: 0,
      status: "ACTIVE" as const,
      minutesAgo: 12,
      comments: [
        {
          id: "demo-c-1",
          authorName: "Camila S.",
          text: "Acabei de passar no corredor 3, ainda tem bastante pacote na prateleira!",
        },
        {
          id: "demo-c-2",
          authorName: "Rafael M.",
          text: "Preço excelente, ontem estava R$ 21,90.",
        },
      ],
    },
    {
      id: "demo-offer-2",
      storeId: "demo-store-2",
      storeName: "Big Box - Jardim Botânico",
      normalizedName: "big box jardim botanico",
      productName: "Leite Integral Piracanjuba 1L",
      price: 4.29,
      imageUrl: "/uploads/seed-leite-integral.jpg",
      latitude: -15.8615,
      longitude: -47.8075,
      upvotes: 9,
      downvotes: 0,
      expiredReports: 0,
      status: "ACTIVE" as const,
      minutesAgo: 28,
      comments: [
        {
          id: "demo-c-3",
          authorName: "Vizinho Anônimo",
          text: "Limite de 12 caixas por CPF, mas o estoque tá cheio.",
        },
      ],
    },
    {
      id: "demo-offer-3",
      storeId: "demo-store-3",
      storeName: "Supermercado Bellavia - Jardins Mangueiral",
      normalizedName: "bellavia jardins mangueiral",
      productName: "Arroz Branco Tipo 1 Tio João 5kg",
      price: 24.9,
      imageUrl: "/uploads/seed-arroz-5kg.jpg",
      latitude: -15.891,
      longitude: -47.7815,
      upvotes: 7,
      downvotes: 1,
      expiredReports: 0,
      status: "ACTIVE" as const,
      minutesAgo: 45,
      comments: [
        {
          id: "demo-c-4",
          authorName: "Marcos Vinicius",
          text: "Validade longa, lote novo!",
        },
      ],
    },
    {
      id: "demo-offer-4",
      storeId: "demo-store-4",
      storeName: "Pão de Açúcar - Lago Sul QI 11",
      normalizedName: "pao acucar lago sul qi 11",
      productName: "Azeite Extra Virgem Gallo 500ml",
      price: 34.9,
      imageUrl: "/uploads/seed-azeite-gallo.jpg",
      latitude: -15.8445,
      longitude: -47.835,
      upvotes: 15,
      downvotes: 2,
      expiredReports: 1,
      status: "ACTIVE" as const,
      minutesAgo: 62,
      comments: [
        {
          id: "demo-c-5",
          authorName: "Juliana T.",
          text: "Ótimo preço pro Gallo vidro escuro!",
        },
      ],
    },
    {
      id: "demo-offer-5",
      storeId: "demo-store-5",
      storeName: "Oba Hortifruti - Lago Sul QI 05",
      normalizedName: "oba hortifruti lago sul qi 05",
      productName: "Picanha Bovina Resfriada (kg)",
      price: 54.9,
      imageUrl: "/uploads/seed-picanha.jpg",
      latitude: -15.839,
      longitude: -47.852,
      upvotes: 18,
      downvotes: 1,
      expiredReports: 0,
      status: "ACTIVE" as const,
      minutesAgo: 85,
      comments: [
        {
          id: "demo-c-6",
          authorName: "Eduardo Lima",
          text: "Peças bonitas e bem marmorizadas no açougue hoje.",
        },
      ],
    },
    {
      id: "demo-offer-6",
      storeId: "demo-store-6",
      storeName: "Carrefour Bairro - Lago Sul",
      normalizedName: "carrefour bairro lago sul",
      productName: "Cerveja Heineken Long Neck 330ml (Pack c/ 6)",
      price: 32.94,
      imageUrl: "/uploads/seed-heineken.jpg",
      latitude: -15.831,
      longitude: -47.871,
      upvotes: 11,
      downvotes: 2,
      expiredReports: 0,
      status: "ACTIVE" as const,
      minutesAgo: 105,
      comments: [],
    },
    {
      id: "demo-offer-7",
      storeId: "demo-store-7",
      storeName: "Supermercado Comper - Asa Sul 214",
      normalizedName: "comper asa sul 214",
      productName: "Sabão em Pó Omo Lavagem Perfeita 1,6kg",
      price: 19.9,
      imageUrl: "/uploads/seed-sabao-omo.jpg",
      latitude: -15.8225,
      longitude: -47.899,
      upvotes: 4,
      downvotes: 1,
      expiredReports: 3,
      status: "EXPIRED" as const,
      minutesAgo: 150,
      comments: [
        {
          id: "demo-c-7",
          authorName: "Fernanda R.",
          text: "Acabou o estoque promocional, agora voltou para R$ 28,90.",
        },
        {
          id: "demo-c-8",
          authorName: "Vizinho Anônimo",
          text: "Confirmado, placa de promoção já foi retirada.",
        },
      ],
    },
    {
      id: "demo-offer-8",
      storeId: "demo-store-8",
      storeName: "Atacadão Dia a Dia - SIA / Park Sul",
      normalizedName: "atacadao dia a sia park sul",
      productName: "Feijão Carioca Kicaldo 1kg",
      price: 6.49,
      imageUrl: "/uploads/seed-feijao-carioca.jpg",
      latitude: -15.815,
      longitude: -47.925,
      upvotes: 6,
      downvotes: 0,
      expiredReports: 0,
      status: "ACTIVE" as const,
      minutesAgo: 185,
      comments: [],
    },
    {
      id: "demo-offer-9",
      storeId: "demo-store-9",
      storeName: "Supermercado Veneza - Asa Sul 408",
      normalizedName: "veneza asa sul 408",
      productName: "Queijo Mussarela Fatiado (kg)",
      price: 38.9,
      imageUrl: "/uploads/seed-queijo-mussarela.jpg",
      latitude: -15.8105,
      longitude: -47.895,
      upvotes: 5,
      downvotes: 1,
      expiredReports: 0,
      status: "ACTIVE" as const,
      minutesAgo: 210,
      comments: [
        {
          id: "demo-c-9",
          authorName: "Patrícia G.",
          text: "Fatiado na hora na padaria, bem fresquinho.",
        },
      ],
    },
    {
      id: "demo-offer-10",
      storeId: "demo-store-10",
      storeName: "Supermercado Big Box - Asa Norte 206",
      normalizedName: "big box asa norte 206",
      productName: "Óleo de Soja Liza 900ml",
      price: 5.79,
      imageUrl: "/uploads/seed-oleo-soja.jpg",
      latitude: -15.768,
      longitude: -47.882,
      upvotes: 8,
      downvotes: 0,
      expiredReports: 0,
      status: "ACTIVE" as const,
      minutesAgo: 240,
      comments: [],
    },
  ];

  const stores: DemoStoreRecord[] = rawItems.map((item) => ({
    id: item.storeId,
    name: item.storeName,
    normalizedName: item.normalizedName,
    latitude: item.latitude,
    longitude: item.longitude,
  }));

  const offers: DemoOfferRecord[] = rawItems.map((item) => ({
    id: item.id,
    productName: item.productName,
    price: item.price,
    storeName: item.storeName,
    storeId: item.storeId,
    imageUrl: item.imageUrl,
    latitude: item.latitude,
    longitude: item.longitude,
    upvotes: item.upvotes,
    downvotes: item.downvotes,
    expiredReports: item.expiredReports,
    status: item.status,
    createdAt: new Date(now - item.minutesAgo * 60_000).toISOString(),
  }));

  const comments: OfferComment[] = rawItems.flatMap((item) =>
    item.comments.map((c, idx) => ({
      id: c.id,
      offerId: item.id,
      authorName: c.authorName,
      text: c.text,
      createdAt: new Date(now - (item.minutesAgo - idx - 1) * 60_000).toISOString(),
    }))
  );

  return {
    stores,
    offers,
    votes: [],
    expirationReports: [],
    comments,
  };
}
