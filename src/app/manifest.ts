import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TáBarato — Ofertas de Supermercado Perto de Você",
    short_name: "TáBarato",
    description:
      "Descubra e compartilhe promoções reais de supermercados encontradas por vizinhos perto de você.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#059669",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
