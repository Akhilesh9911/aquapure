import { HttpError } from '@/lib/errors';
import { asObject, oneOf, optionalString, requiredString, type JsonObject } from '@/lib/core/json';
import type { Address, CheckoutLineInput, CheckoutRequest, PaymentMethod } from '@/lib/types';

export const MAX_CART_LINES = 50;
export const MAX_LINE_QTY = 999;

const PAYMENT_METHODS: readonly PaymentMethod[] = ['razorpay', 'cod'];

function optionalCoordinate(source: JsonObject, key: string, limit: number): number | undefined {
  const value = source[key];
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit
    ? value
    : undefined;
}

export function parseAddress(input: unknown): Address {
  const source = asObject(input, 'address');

  const pincode = requiredString(source, 'pincode', 'address.pincode');
  if (!/^\d{6}$/.test(pincode)) throw new HttpError(400, 'address.pincode must be 6 digits');

  const address: Address = {
    line1: requiredString(source, 'line1', 'address.line1'),
    city: requiredString(source, 'city', 'address.city'),
    state: requiredString(source, 'state', 'address.state'),
    pincode,
  };
  const line2 = optionalString(source, 'line2');
  const label = optionalString(source, 'label');
  const lat = optionalCoordinate(source, 'lat', 90);
  const lng = optionalCoordinate(source, 'lng', 180);
  if (line2) address.line2 = line2;
  if (label) address.label = label;
  if (lat !== undefined && lng !== undefined) {
    address.lat = lat;
    address.lng = lng;
  }
  return address;
}

function assertQty(qty: unknown): asserts qty is number {
  if (typeof qty !== 'number' || !Number.isInteger(qty) || qty < 1 || qty > MAX_LINE_QTY) {
    throw new HttpError(400, `qty must be an integer between 1 and ${MAX_LINE_QTY}`);
  }
}

/** Validates cart lines and merges duplicate products into a single line. */
export function parseItems(input: unknown): CheckoutLineInput[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new HttpError(400, 'items must be a non-empty array');
  }
  if (input.length > MAX_CART_LINES) {
    throw new HttpError(400, `A cart can have at most ${MAX_CART_LINES} lines`);
  }

  const merged = new Map<string, number>();
  for (const raw of input) {
    const line = asObject(raw, 'Each item');
    const productId = requiredString(line, 'productId', 'items[].productId');
    assertQty(line.qty);
    merged.set(productId, (merged.get(productId) ?? 0) + line.qty);
  }

  return [...merged].map(([productId, qty]) => {
    assertQty(qty);
    return { productId, qty };
  });
}

export function parseCheckoutRequest(body: unknown): CheckoutRequest {
  const source = asObject(body);
  return {
    items: parseItems(source.items),
    address: parseAddress(source.address),
    paymentMethod: oneOf(source, 'paymentMethod', PAYMENT_METHODS),
  };
}
