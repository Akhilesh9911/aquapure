import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { describe, it } from 'node:test';
import { parseCheckoutRequest, parseItems } from '@/lib/core/checkout-input';
import { generateOrderNumber } from '@/lib/core/order-number';
import { priceOrder, resolvePricingTier, type PricingLine } from '@/lib/core/pricing';
import { computePaymentSignature, isValidPaymentSignature } from '@/lib/core/razorpay-signature';
import { HttpError } from '@/lib/errors';
import type { Product, TimestampLike } from '@/lib/types';

const now: TimestampLike = { toMillis: () => 0, toDate: () => new Date(0) };

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    name: 'AquaPure RO Max',
    slug: 'aquapure-ro-max',
    category: 'purifier',
    brand: 'AquaPure',
    description: '',
    features: [],
    price: 450,
    mrp: 600,
    stock: 10,
    rating: 4.5,
    reviews: 10,
    imageUrl: 'https://example.com/p1.png',
    imagePrompt: '',
    warrantyMonths: 12,
    active: true,
    createdAt: now,
    ...overrides,
  };
}

const line = (qty: number, overrides: Partial<PricingLine> = {}): PricingLine => ({
  productId: 'p1',
  qty,
  product: product(),
  ...overrides,
});

function assertHttpError(fn: () => unknown, status: number, pattern?: RegExp) {
  assert.throws(fn, (error: unknown) => {
    assert.ok(error instanceof HttpError, 'expected HttpError');
    assert.equal(error.status, status);
    if (pattern) assert.match(error.message, pattern);
    return true;
  });
}

describe('Razorpay signature', () => {
  const secret = 'test_secret';
  const orderId = 'order_ABC123';
  const paymentId = 'pay_XYZ789';
  const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');

  it('computes HMAC_SHA256(order_id|payment_id, secret)', () => {
    assert.equal(computePaymentSignature(orderId, paymentId, secret), expected);
  });

  it('accepts the genuine signature', () => {
    assert.equal(isValidPaymentSignature({ orderId, paymentId, signature: expected, secret }), true);
  });

  it('rejects a tampered payment id, wrong secret, or malformed signature', () => {
    assert.equal(isValidPaymentSignature({ orderId, paymentId: 'pay_OTHER', signature: expected, secret }), false);
    assert.equal(isValidPaymentSignature({ orderId, paymentId, signature: expected, secret: 'nope' }), false);
    assert.equal(isValidPaymentSignature({ orderId, paymentId, signature: 'short', secret }), false);
  });
});

describe('pricing', () => {
  it('charges ₹49 shipping to customers below ₹999', () => {
    const priced = priceOrder([line(2)], 'customer');
    assert.deepEqual(
      { subtotal: priced.subtotal, shipping: priced.shipping, total: priced.total, itemCount: priced.itemCount },
      { subtotal: 900, shipping: 49, total: 949, itemCount: 2 },
    );
    assert.equal(priced.items[0].lineTotal, 900);
  });

  it('gives free shipping at exactly ₹999', () => {
    const priced = priceOrder([line(1, { product: product({ price: 999 }) })], 'customer');
    assert.equal(priced.shipping, 0);
    assert.equal(priced.total, 999);
  });

  it('uses dealer prices, free shipping, and enforces minQty', () => {
    const dealerPrice = { productId: 'p1', price: 300, minQty: 3 };
    const priced = priceOrder([line(3, { dealerPrice })], 'dealer');
    assert.equal(priced.items[0].unitPrice, 300);
    assert.equal(priced.subtotal, 900);
    assert.equal(priced.shipping, 0);
    assertHttpError(() => priceOrder([line(2, { dealerPrice })], 'dealer'), 400, /Minimum dealer quantity/);
    assertHttpError(() => priceOrder([line(3)], 'dealer'), 409, /dealer pricing/);
  });

  it('rejects missing, inactive and out-of-stock products', () => {
    assertHttpError(() => priceOrder([line(1, { product: undefined })], 'customer'), 404);
    assertHttpError(() => priceOrder([line(1, { product: product({ active: false }) })], 'customer'), 409);
    assertHttpError(() => priceOrder([line(11)], 'customer'), 409, /Only 10 left/);
  });

  it('resolves pricing tiers by role', () => {
    assert.equal(resolvePricingTier({ role: 'customer' }), 'customer');
    assert.equal(resolvePricingTier({ role: 'dealer', dealerStatus: 'approved' }), 'dealer');
    assertHttpError(() => resolvePricingTier({ role: 'dealer', dealerStatus: 'pending' }), 403);
    assertHttpError(() => resolvePricingTier({ role: 'dealer', dealerStatus: 'rejected' }), 403);
    assertHttpError(() => resolvePricingTier({ role: 'admin' }), 403);
  });
});

describe('checkout input', () => {
  const address = { line1: '12 MG Road', city: 'Pune', state: 'MH', pincode: '411001', lat: 18.5, lng: 73.8 };

  it('merges duplicate lines and validates quantities', () => {
    assert.deepEqual(parseItems([{ productId: 'a', qty: 1 }, { productId: 'a', qty: 2 }]), [{ productId: 'a', qty: 3 }]);
    assertHttpError(() => parseItems([]), 400);
    assertHttpError(() => parseItems([{ productId: 'a', qty: 0 }]), 400);
    assertHttpError(() => parseItems([{ productId: 'a', qty: 1.5 }]), 400);
    assertHttpError(() => parseItems([{ productId: 'a', qty: 1000 }]), 400);
    assertHttpError(() => parseItems(Array.from({ length: 51 }, (_, i) => ({ productId: `p${i}`, qty: 1 }))), 400);
  });

  it('parses a full request and keeps only known address fields', () => {
    const request = parseCheckoutRequest({
      items: [{ productId: 'a', qty: 1 }],
      address: { ...address, extra: 'dropped' },
      paymentMethod: 'cod',
    });
    assert.deepEqual(request.address, address);
    assertHttpError(() => parseCheckoutRequest({ items: [{ productId: 'a', qty: 1 }], address, paymentMethod: 'upi' }), 400);
    assertHttpError(() => parseCheckoutRequest({ items: [{ productId: 'a', qty: 1 }], address: { ...address, pincode: '12' }, paymentMethod: 'cod' }), 400);
  });
});

describe('order number', () => {
  it('formats AQ-YYMMDD-NNNN in IST', () => {
    // 2026-11-30 20:00 UTC is already 1 Dec in India.
    assert.equal(generateOrderNumber(new Date('2026-11-30T20:00:00Z'), () => 0.0421), 'AQ-261201-0421');
    assert.match(generateOrderNumber(), /^AQ-\d{6}-\d{4}$/);
  });
});
