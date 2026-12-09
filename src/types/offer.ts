export interface OfferComment {
  id: string;
  offerId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface OfferItem {
  id: string;
  productName: string;
  price: number;
  storeName: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  upvotes: number;
  downvotes: number;
  expiredReports: number;
  status: "ACTIVE" | "EXPIRED";
  createdAt: string;
  commentsCount?: number;
  thermometerScore: number;
  userVote: "UP" | "DOWN" | null;
  userReportedExpired: boolean;
  distanceKm?: number;
  formattedDistance?: string;
}

export interface OfferDetail extends OfferItem {
  comments: OfferComment[];
}

export interface UserLocation {
  latitude: number;
  longitude: number;
  label: string;
  mode: "gps" | "simulated";
}
