export interface ProductPrice {
  priceId: string;
  productId: string;
  retailerId: string;
  retailer?: { retailerId: string; name: string };
  /** Null when the price was logged for a retailer without a specific store. */
  storeLocationId: string | null;
  price: string;
  source?: 'manual' | 'kroger';
  currencyCode: string;
  recordedAt: string;
}

export interface CreateProductPriceInput {
  productId: string;
  price: string;
  /** Required unless a store location is given. */
  retailerId?: string;
  storeLocationId?: string | null;
  currencyCode: string;
  source?: 'manual' | 'kroger';
  recordedAt?: string;
}
