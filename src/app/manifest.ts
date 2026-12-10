import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TáBarato: Ofertas de Supermercado Perto de Você",
    short_name: "TáBarato",
    description:
      "Descubra e compartilhe promoções reais de supermercados encontradas por vizinhos perto de você.",
    start_url: `${basePath}/`,
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#059669",
    icons: [
      {
        src: `${basePath}/icon.svg`,
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
