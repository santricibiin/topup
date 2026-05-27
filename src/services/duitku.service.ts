import crypto from "crypto";
import axios, { AxiosError, type AxiosInstance } from "axios";
import { DUITKU_CONFIG } from "@/constants";
import { prisma } from "@/lib/prisma";
import type {
  DuitkuCheckStatusRequest,
  DuitkuCheckStatusResponse,
  DuitkuCreateInvoiceRequest,
  DuitkuCreateInvoiceResponse,
  DuitkuWebhookPayload,
} from "@/types/duitku";

/**
 * Duitku Payment Gateway Service
 * --------------------------------------------------
 * Responsibilities:
 *  - Create invoice (createInvoice)
 *  - Check transaction status (checkStatus)
 *  - Verify webhook signature (verifyCallbackSignature)
 *
 * Signature reference (Duitku v2):
 *  - createInvoice:  MD5(merchantCode + merchantOrderId + paymentAmount + apiKey)
 *  - checkStatus:    MD5(merchantCode + merchantOrderId + apiKey)
 *  - webhook:        MD5(merchantCode + amount + merchantOrderId + apiKey)
 */

class DuitkuServiceImpl {
  private readonly client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: DUITKU_CONFIG.baseUrl,
      timeout: 30_000,
      headers: { "Content-Type": "application/json" },
    });
  }

  private md5(input: string): string {
    return crypto.createHash("md5").update(input).digest("hex");
  }

  private async logHit(params: {
    transactionId?: string;
    endpoint: string;
    direction: "REQUEST" | "RESPONSE" | "WEBHOOK";
    requestBody?: unknown;
    responseBody?: unknown;
    statusCode?: number;
    signatureValid?: boolean;
    remoteIp?: string;
    errorMessage?: string;
    durationMs?: number;
  }): Promise<void> {
    try {
      await prisma.paymentGatewayLog.create({
        data: {
          transactionId: params.transactionId,
          provider: "DUITKU",
          direction: params.direction,
          endpoint: params.endpoint,
          requestBody: params.requestBody
            ? JSON.stringify(params.requestBody)
            : null,
          responseBody: params.responseBody
            ? JSON.stringify(params.responseBody)
            : null,
          statusCode: params.statusCode,
          signatureValid: params.signatureValid,
          remoteIp: params.remoteIp,
          errorMessage: params.errorMessage,
          durationMs: params.durationMs,
        },
      });
    } catch {
      // never throw from logging
    }
  }

  /**
   * Create a new invoice/payment in Duitku.
   */
  async createInvoice(params: {
    transactionId?: string;
    merchantOrderId: string;
    amount: number;
    productDetails: string;
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    paymentMethod?: string;
    expiryMinutes?: number;
  }): Promise<DuitkuCreateInvoiceResponse> {
    const signature = this.md5(
      DUITKU_CONFIG.merchantCode +
        params.merchantOrderId +
        params.amount +
        DUITKU_CONFIG.apiKey,
    );

    const body: DuitkuCreateInvoiceRequest = {
      merchantCode: DUITKU_CONFIG.merchantCode,
      paymentAmount: params.amount,
      paymentMethod: params.paymentMethod,
      merchantOrderId: params.merchantOrderId,
      productDetails: params.productDetails,
      customerVaName: params.customerName,
      email: params.customerEmail,
      phoneNumber: params.customerPhone,
      callbackUrl: DUITKU_CONFIG.callbackUrl,
      returnUrl: DUITKU_CONFIG.returnUrl,
      signature,
      expiryPeriod: params.expiryMinutes ?? 60,
      customerDetail: {
        firstName: params.customerName,
        email: params.customerEmail,
        phoneNumber: params.customerPhone,
      },
    };

    const start = Date.now();
    try {
      const { data, status } = await this.client.post<DuitkuCreateInvoiceResponse>(
        "/merchant/v2/inquiry",
        body,
      );
      await this.logHit({
        transactionId: params.transactionId,
        endpoint: "/merchant/v2/inquiry",
        direction: "RESPONSE",
        requestBody: { ...body, signature: "***" },
        responseBody: data,
        statusCode: status,
        durationMs: Date.now() - start,
      });
      return data;
    } catch (err) {
      const ax = err as AxiosError;
      await this.logHit({
        transactionId: params.transactionId,
        endpoint: "/merchant/v2/inquiry",
        direction: "RESPONSE",
        requestBody: { ...body, signature: "***" },
        responseBody: ax.response?.data,
        statusCode: ax.response?.status,
        errorMessage: ax.message,
        durationMs: Date.now() - start,
      });
      throw new Error(`Duitku createInvoice failed: ${ax.message}`);
    }
  }

  /**
   * Check status of an invoice in Duitku.
   */
  async checkStatus(params: {
    merchantOrderId: string;
    transactionId?: string;
  }): Promise<DuitkuCheckStatusResponse> {
    const signature = this.md5(
      DUITKU_CONFIG.merchantCode + params.merchantOrderId + DUITKU_CONFIG.apiKey,
    );

    const body: DuitkuCheckStatusRequest = {
      merchantCode: DUITKU_CONFIG.merchantCode,
      merchantOrderId: params.merchantOrderId,
      signature,
    };

    const start = Date.now();
    try {
      const { data, status } = await this.client.post<DuitkuCheckStatusResponse>(
        "/merchant/transactionStatus",
        body,
      );
      await this.logHit({
        transactionId: params.transactionId,
        endpoint: "/merchant/transactionStatus",
        direction: "RESPONSE",
        requestBody: { ...body, signature: "***" },
        responseBody: data,
        statusCode: status,
        durationMs: Date.now() - start,
      });
      return data;
    } catch (err) {
      const ax = err as AxiosError;
      await this.logHit({
        transactionId: params.transactionId,
        endpoint: "/merchant/transactionStatus",
        direction: "RESPONSE",
        requestBody: { ...body, signature: "***" },
        responseBody: ax.response?.data,
        statusCode: ax.response?.status,
        errorMessage: ax.message,
        durationMs: Date.now() - start,
      });
      throw new Error(`Duitku checkStatus failed: ${ax.message}`);
    }
  }

  /**
   * Verify the MD5 signature of an incoming Duitku webhook (callback).
   * MUST be called BEFORE trusting any payload data.
   *
   * Formula:
   *   expected = MD5(merchantCode + amount + merchantOrderId + apiKey)
   */
  verifyCallbackSignature(payload: DuitkuWebhookPayload): boolean {
    if (!payload.signature) return false;
    if (payload.merchantCode !== DUITKU_CONFIG.merchantCode) return false;

    const expected = this.md5(
      payload.merchantCode +
        payload.amount +
        payload.merchantOrderId +
        DUITKU_CONFIG.apiKey,
    );

    try {
      return crypto.timingSafeEqual(
        Buffer.from(expected),
        Buffer.from(payload.signature),
      );
    } catch {
      return false;
    }
  }
}

export const duitkuService = new DuitkuServiceImpl();
