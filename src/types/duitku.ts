/**
 * Type definitions for Duitku Payment Gateway API.
 * Reference: https://docs.duitku.com/
 */

export interface DuitkuCreateInvoiceRequest {
  merchantCode: string;
  paymentAmount: number;
  paymentMethod?: string; // e.g. "VC", "BC", "OV", "QR"
  merchantOrderId: string;
  productDetails: string;
  customerVaName: string;
  email: string;
  phoneNumber?: string;
  itemDetails?: Array<{
    name: string;
    price: number;
    quantity: number;
  }>;
  customerDetail?: {
    firstName: string;
    lastName?: string;
    email: string;
    phoneNumber?: string;
  };
  callbackUrl: string;
  returnUrl: string;
  signature: string;
  expiryPeriod?: number; // in minutes
}

export interface DuitkuCreateInvoiceResponse {
  merchantCode: string;
  reference: string;
  paymentUrl: string;
  vaNumber?: string;
  amount: string;
  statusCode: string;
  statusMessage: string;
}

export interface DuitkuCheckStatusRequest {
  merchantCode: string;
  merchantOrderId: string;
  signature: string;
}

export interface DuitkuCheckStatusResponse {
  merchantOrderId: string;
  reference: string;
  amount: string;
  fee?: string;
  statusCode: "00" | "01" | "02"; // 00 = success, 01 = pending, 02 = expired/failed
  statusMessage: string;
}

export interface DuitkuWebhookPayload {
  merchantCode: string;
  amount: string;
  merchantOrderId: string;
  productDetail: string;
  additionalParam?: string;
  paymentCode: string;
  resultCode: "00" | "01"; // 00 = success, 01 = failed
  merchantUserId: string;
  reference: string;
  signature: string; // MD5(merchantCode + amount + merchantOrderId + apiKey)
  publisherOrderId?: string;
  spUserHash?: string;
  settlementDate?: string;
  issuerCode?: string;
}
