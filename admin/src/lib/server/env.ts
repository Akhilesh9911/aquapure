import 'server-only';

/**
 * Server configuration, read at call time (never at module load) so the app
 * builds without secrets. Each getter returns null when its integration is not configured.
 */

function read(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function firebaseAdminEnv() {
  const projectId = read('FIREBASE_PROJECT_ID');
  const clientEmail = read('FIREBASE_CLIENT_EMAIL');
  const privateKey = read('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n');
  return projectId && clientEmail && privateKey ? { projectId, clientEmail, privateKey } : null;
}

export function razorpayEnv() {
  const keyId = read('RAZORPAY_KEY_ID');
  const keySecret = read('RAZORPAY_KEY_SECRET');
  return keyId && keySecret ? { keyId, keySecret } : null;
}

export function emailjsEnv() {
  const serviceId = read('EMAILJS_SERVICE_ID');
  const templateId = read('EMAILJS_TEMPLATE_ID');
  const publicKey = read('EMAILJS_PUBLIC_KEY');
  const privateKey = read('EMAILJS_PRIVATE_KEY');
  return serviceId && templateId && publicKey && privateKey
    ? { serviceId, templateId, publicKey, privateKey }
    : null;
}

export function textbeeEnv() {
  const apiKey = read('TEXTBEE_API_KEY');
  return apiKey ? { apiKey, deviceId: read('TEXTBEE_DEVICE_ID') } : null;
}

/** Booleans only — safe to expose from /api/health. */
export function integrationStatus() {
  return {
    firebaseAdmin: firebaseAdminEnv() !== null,
    razorpay: razorpayEnv() !== null,
    emailjs: emailjsEnv() !== null,
    textbee: textbeeEnv() !== null,
    textbeeDeviceId: Boolean(read('TEXTBEE_DEVICE_ID')),
  };
}
