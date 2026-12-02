import { HttpError } from '@/lib/errors';

/** Small helpers for validating untrusted JSON request bodies. */

export type JsonObject = Record<string, unknown>;

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function asObject(value: unknown, label = 'Request body'): JsonObject {
  if (!isObject(value)) throw new HttpError(400, `${label} must be a JSON object`);
  return value;
}

export function requiredString(source: JsonObject, key: string, label = key): string {
  const value = source[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${label} is required`);
  }
  return value.trim();
}

export function optionalString(source: JsonObject, key: string, maxLength = 500): string | undefined {
  const value = source[key];
  return typeof value === 'string' && value.trim() !== ''
    ? value.trim().slice(0, maxLength)
    : undefined;
}

export function oneOf<T extends string>(
  source: JsonObject,
  key: string,
  allowed: readonly T[],
): T {
  const value = source[key];
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new HttpError(400, `${key} must be one of: ${allowed.join(', ')}`);
  }
  return value as T;
}
