import { HttpError } from '@/lib/errors';
import type { DealerPrice, OrderItem, PricingTier, Product, UserProfile } from '@/lib/types';

export const FREE_SHIPPING_THRESHOLD = 999;
export const SHIPPING_FEE = 49;

/** A requested cart line together with the catalog data loaded for it. */
export interface PricingLine {
  productId: string;
  qty: number;
  product?: Product;
  dealerPrice?: DealerPrice;
}

export interface PricedOrder {
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  shipping: number;
  total: number;
}

/** Decides which price list the caller buys from, or rejects callers who can't order. */
export function resolvePricingTier(user: Pick<UserProfile, 'role' | 'dealerStatus'>): PricingTier {
  switch (user.role) {
    case 'customer':
      return 'customer';
    case 'dealer':
      if (user.dealerStatus === 'approved') return 'dealer';
      throw new HttpError(
        403,
        user.dealerStatus === 'rejected'
          ? 'Your dealer application was rejected'
          : 'Your dealer account is pending approval',
      );
    default:
      throw new HttpError(403, 'Admin accounts cannot place orders');
  }
}

export function shippingFor(subtotal: number, tier: PricingTier): number {
  return tier === 'dealer' || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
}

function unitPriceFor(line: PricingLine, product: Product, tier: PricingTier): number {
  if (tier === 'customer') return product.price;

  const dealerPrice = line.dealerPrice;
  if (!dealerPrice) throw new HttpError(409, `${product.name} is not available at dealer pricing`);
  if (line.qty < dealerPrice.minQty) {
    throw new HttpError(400, `Minimum dealer quantity for ${product.name} is ${dealerPrice.minQty}`);
  }
  return dealerPrice.price;
}

/** Server-side pricing: validates availability and stock, then computes every money field. */
export function priceOrder(lines: PricingLine[], tier: PricingTier): PricedOrder {
  const items = lines.map((line): OrderItem => {
    const { product } = line;
    if (!product) throw new HttpError(404, `Product not found: ${line.productId}`);
    if (!product.active) throw new HttpError(409, `${product.name} is no longer available`);
    if (product.stock < line.qty) {
      throw new HttpError(
        409,
        product.stock > 0 ? `Only ${product.stock} left of ${product.name}` : `${product.name} is out of stock`,
      );
    }

    const unitPrice = unitPriceFor(line, product, tier);
    return {
      productId: line.productId,
      name: product.name,
      imageUrl: product.imageUrl,
      unitPrice,
      qty: line.qty,
      lineTotal: unitPrice * line.qty,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const shipping = shippingFor(subtotal, tier);
  return {
    items,
    itemCount: items.reduce((sum, item) => sum + item.qty, 0),
    subtotal,
    shipping,
    total: subtotal + shipping,
  };
}
