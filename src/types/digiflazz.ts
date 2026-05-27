/**
 * Type definitions for Digiflazz API.
 * Reference: https://developer.digiflazz.com/api/
 */

export interface DigiflazzPriceListItem {
  product_name: string;
  category: string;
  brand: string;
  type: string;
  seller_name: string;
  price: number;
  buyer_sku_code: string;
  buyer_product_status: boolean;
  seller_product_status: boolean;
  unlimited_stock: boolean;
  stock: number;
  multi: boolean;
  start_cut_off: string;
  end_cut_off: string;
  desc: string;
}

export interface DigiflazzPriceListResponse {
  data: DigiflazzPriceListItem[];
}

export interface DigiflazzCheckBalanceResponse {
  data: {
    deposit: number;
  };
}

export interface DigiflazzOrderRequest {
  username: string;
  buyer_sku_code: string;
  customer_no: string;
  ref_id: string;
  sign: string;
  testing?: boolean;
  msg?: string;
}

export interface DigiflazzOrderResponse {
  data: {
    ref_id: string;
    customer_no: string;
    buyer_sku_code: string;
    message: string;
    status: "Pending" | "Sukses" | "Gagal";
    rc: string; // response code
    sn?: string;
    buyer_last_saldo?: number;
    price?: number;
    tele?: string;
    wa?: string;
    trx_id?: string;
  };
}

export interface DigiflazzWebhookPayload {
  data: {
    ref_id: string;
    customer_no: string;
    buyer_sku_code: string;
    message: string;
    status: "Sukses" | "Gagal" | "Pending";
    rc: string;
    sn?: string;
    price?: number;
    trx_id?: string;
  };
}
