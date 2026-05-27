import crypto from "crypto";
import axios, { AxiosError, type AxiosInstance } from "axios";
import { DIGIFLAZZ_CONFIG } from "@/constants";
import { prisma } from "@/lib/prisma";
import type {
  DigiflazzCheckBalanceResponse,
  DigiflazzOrderRequest,
  DigiflazzOrderResponse,
  DigiflazzPriceListItem,
  DigiflazzPriceListResponse,
} from "@/types/digiflazz";

/**
 * Digiflazz Service
 * --------------------------------------------------
 * Handles all H2H interactions with Digiflazz:
 *  - Cek Saldo (deposit)
 *  - Cek Price List (master produk)
 *  - Order (top-up)
 *
 * All hits are logged to PaymentGatewayLog for audit.
 * Signatures use MD5(username + apiKey + suffix) per Digiflazz docs.
 */

class DigiflazzServiceImpl {
  private readonly client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: DIGIFLAZZ_CONFIG.baseUrl,
      timeout: 30_000,
      headers: { "Content-Type": "application/json" },
    });
  }

  /**
   * Build MD5 signature: md5(username + apiKey + suffix)
   * suffix = "depo" for deposit, "pricelist" for price list, ref_id for order
   */
  private buildSignature(suffix: string): string {
    const raw = `${DIGIFLAZZ_CONFIG.username}${DIGIFLAZZ_CONFIG.apiKey}${suffix}`;
    return crypto.createHash("md5").update(raw).digest("hex");
  }

  private async logHit(params: {
    transactionId?: string;
    endpoint: string;
    direction: "REQUEST" | "RESPONSE";
    requestBody?: unknown;
    responseBody?: unknown;
    statusCode?: number;
    errorMessage?: string;
    durationMs?: number;
  }): Promise<void> {
    try {
      await prisma.paymentGatewayLog.create({
        data: {
          transactionId: params.transactionId,
          provider: "DIGIFLAZZ",
          direction: params.direction,
          endpoint: params.endpoint,
          requestBody: params.requestBody
            ? JSON.stringify(params.requestBody)
            : null,
          responseBody: params.responseBody
            ? JSON.stringify(params.responseBody)
            : null,
          statusCode: params.statusCode,
          errorMessage: params.errorMessage,
          durationMs: params.durationMs,
        },
      });
    } catch {
      // Logging must never break business flow.
    }
  }

  /**
   * Get current Digiflazz deposit balance.
   */
  async checkBalance(): Promise<number> {
    const sign = this.buildSignature("depo");
    const body = {
      cmd: "deposit",
      username: DIGIFLAZZ_CONFIG.username,
      sign,
    };

    const start = Date.now();
    try {
      const { data, status } = await this.client.post<DigiflazzCheckBalanceResponse>(
        "/cek-saldo",
        body,
      );
      await this.logHit({
        endpoint: "/cek-saldo",
        direction: "RESPONSE",
        requestBody: body,
        responseBody: data,
        statusCode: status,
        durationMs: Date.now() - start,
      });
      return data.data.deposit;
    } catch (err) {
      const ax = err as AxiosError;
      await this.logHit({
        endpoint: "/cek-saldo",
        direction: "RESPONSE",
        requestBody: body,
        responseBody: ax.response?.data,
        statusCode: ax.response?.status,
        errorMessage: ax.message,
        durationMs: Date.now() - start,
      });
      throw new Error(`Digiflazz checkBalance failed: ${ax.message}`);
    }
  }

  /**
   * Fetch the master price list / product catalog.
   */
  async getPriceList(): Promise<DigiflazzPriceListItem[]> {
    const sign = this.buildSignature("pricelist");
    const body = {
      cmd: "prepaid",
      username: DIGIFLAZZ_CONFIG.username,
      sign,
    };

    const start = Date.now();
    try {
      const { data, status } = await this.client.post<DigiflazzPriceListResponse>(
        "/price-list",
        body,
      );
      await this.logHit({
        endpoint: "/price-list",
        direction: "RESPONSE",
        requestBody: body,
        responseBody: { count: data.data.length },
        statusCode: status,
        durationMs: Date.now() - start,
      });
      return data.data;
    } catch (err) {
      const ax = err as AxiosError;
      await this.logHit({
        endpoint: "/price-list",
        direction: "RESPONSE",
        requestBody: body,
        responseBody: ax.response?.data,
        statusCode: ax.response?.status,
        errorMessage: ax.message,
        durationMs: Date.now() - start,
      });
      throw new Error(`Digiflazz getPriceList failed: ${ax.message}`);
    }
  }

  /**
   * Place a top-up order to Digiflazz.
   * `refId` MUST be unique per transaction (we use Transaction.id or invoiceNumber).
   */
  async createOrder(params: {
    buyerSkuCode: string;
    customerNo: string;
    refId: string;
    transactionId?: string;
    testing?: boolean;
  }): Promise<DigiflazzOrderResponse["data"]> {
    const sign = this.buildSignature(params.refId);
    const body: DigiflazzOrderRequest = {
      username: DIGIFLAZZ_CONFIG.username,
      buyer_sku_code: params.buyerSkuCode,
      customer_no: params.customerNo,
      ref_id: params.refId,
      sign,
      testing: params.testing ?? DIGIFLAZZ_CONFIG.mode !== "production",
    };

    const start = Date.now();
    try {
      const { data, status } = await this.client.post<DigiflazzOrderResponse>(
        "/transaction",
        body,
      );
      await this.logHit({
        transactionId: params.transactionId,
        endpoint: "/transaction",
        direction: "RESPONSE",
        requestBody: body,
        responseBody: data,
        statusCode: status,
        durationMs: Date.now() - start,
      });
      return data.data;
    } catch (err) {
      const ax = err as AxiosError;
      await this.logHit({
        transactionId: params.transactionId,
        endpoint: "/transaction",
        direction: "RESPONSE",
        requestBody: body,
        responseBody: ax.response?.data,
        statusCode: ax.response?.status,
        errorMessage: ax.message,
        durationMs: Date.now() - start,
      });
      throw new Error(`Digiflazz createOrder failed: ${ax.message}`);
    }
  }

  /**
   * Verify webhook signature from Digiflazz.
   * Digiflazz sends `x-hub-signature: sha1=...` computed over the raw payload
   * using the configured webhook secret.
   */
  verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
    if (!signatureHeader || !DIGIFLAZZ_CONFIG.webhookSecret) return false;
    const expected =
      "sha1=" +
      crypto
        .createHmac("sha1", DIGIFLAZZ_CONFIG.webhookSecret)
        .update(rawBody)
        .digest("hex");
    try {
      return crypto.timingSafeEqual(
        Buffer.from(expected),
        Buffer.from(signatureHeader),
      );
    } catch {
      return false;
    }
  }
}

export const digiflazzService = new DigiflazzServiceImpl();
