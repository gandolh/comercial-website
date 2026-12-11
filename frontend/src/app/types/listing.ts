export interface ListingCard {
  id: string;
  title: string;
  priceRon: number | null;
  category: string;
  coverUrl: string | null;
  sellerVerified: boolean;
  postedAt: string;
  active: boolean;
  expiresAt: string;
}

export interface ListingsPage {
  listings: ListingCard[];
  totalCount: number;
  totalPages: number;
  page: number;
}

export interface ListingImage {
  id: string;
  url: string;
  position: number;
}

export interface ListingAsset {
  id: string;
  originalFilename: string;
  fileSizeBytes: number;
  contentType: string;
  position: number;
  publicUrl?: string;
}

export interface ListingSeller {
  id: string;
  displayName: string | null;
  avatarUrl: string | null;
  phoneVerified: boolean;
  memberSince: string;
  activeListingsCount: number;
}

export interface ListingDetail {
  id: string;
  title: string;
  description: string;
  priceRon: number | null;
  category: string;
  categoryLabel: string;
  images: ListingImage[];
  assets: ListingAsset[];
  viewCount: number;
  postedAt: string;
  expiresAt: string;
  active: boolean;
  seller: ListingSeller;
  licenseType?: "personal" | "commercial" | "extended";
  fileFormat?: string;
  fileSizeBytes?: number;
  downloadCount?: number;
  ratingAvg?: number | null;
  ratingCount?: number;
  isBundle?: boolean;
  canDownload?: boolean;
}
