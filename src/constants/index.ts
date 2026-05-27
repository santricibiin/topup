/**
 * Application-wide constants.
 */

export const APP_CONFIG = {
  name: process.env.APP_NAME ?? "BTopup",
  url: process.env.APP_URL ?? "http://localhost:3000",
  description: "Topup PPOB & Game cepat, aman, dan terpercaya.",
} as const;

export const DIGIFLAZZ_CONFIG = {
  baseUrl: process.env.DIGIFLAZZ_BASE_URL ?? "https://api.digiflazz.com/v1",
  username: process.env.DIGIFLAZZ_USERNAME ?? "",
  apiKey:
    process.env.DIGIFLAZZ_MODE === "production"
      ? process.env.DIGIFLAZZ_PROD_API_KEY ?? ""
      : process.env.DIGIFLAZZ_API_KEY ?? "",
  mode: process.env.DIGIFLAZZ_MODE ?? "development",
  webhookSecret: process.env.DIGIFLAZZ_WEBHOOK_SECRET ?? "",
} as const;

export const DUITKU_CONFIG = {
  merchantCode: process.env.DUITKU_MERCHANT_CODE ?? "",
  apiKey: process.env.DUITKU_API_KEY ?? "",
  mode: process.env.DUITKU_MODE ?? "sandbox",
  baseUrl:
    process.env.DUITKU_MODE === "production"
      ? process.env.DUITKU_BASE_URL_PROD ?? "https://passport.duitku.com/webapi/api"
      : process.env.DUITKU_BASE_URL_SANDBOX ?? "https://sandbox.duitku.com/webapi/api",
  callbackUrl: process.env.DUITKU_CALLBACK_URL ?? "",
  returnUrl: process.env.DUITKU_RETURN_URL ?? "",
} as const;

/**
 * Default expiry for unpaid invoices, in minutes.
 */
export const PAYMENT_EXPIRY_MINUTES = 60;

/**
 * Polling configuration for Digiflazz status check (fallback when webhook delays).
 */
export const POLLING_CONFIG = {
  intervalMs: 5000,
  maxAttempts: 60, // ~5 minutes
} as const;
