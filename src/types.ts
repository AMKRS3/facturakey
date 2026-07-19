// ─── Settings ───────────────────────────────────────────────────────────────
export type Environment = "sandbox" | "production";

export interface AppSettings {
  environment: Environment;
  apiKey: string;
  cuitEmisor: string;
  telegramBotToken: string;
  telegramChatId: string;
}

// ─── Receptor / Taxpayer ────────────────────────────────────────────────────
export type TipoDoc = "CUIT" | "DNI" | "CUIL" | "PASAPORTE" | "SIN_IDENTIFICAR";

export interface ReceptorData {
  tipo_doc: TipoDoc;
  nro_doc: string;
  razon_social?: string;
  condicion_iva?: string;
  direccion?: string;
}

export interface Taxpayer {
  cuit: string;
  nombre: string;
  tipo_persona: string;
  estado: string;
  categoria_monotributo: string;
  es_iva_inscripto: boolean;
}

// ─── Concepto (line item) ───────────────────────────────────────────────────
export type AlicuotaIVA = 0 | 10.5 | 21 | 27;

export interface Concepto {
  descripcion: string;
  precio: number;
  alicuota_iva: AlicuotaIVA;
}

// ─── Invoice request ────────────────────────────────────────────────────────
export type TipoComprobante = "A" | "B" | "C" | "M" | "E";

export interface InvoiceRequest {
  cuit_emisor: string;
  punto_de_venta: number;
  tipo_comprobante: TipoComprobante;
  receptor: ReceptorData;
  conceptos: Concepto[];
}

// ─── Invoice response ───────────────────────────────────────────────────────
export interface InvoiceResponse {
  id: string;
  cae: string;
  cae_vencimiento: string;
  numero_factura: number;
  punto_de_venta: number;
  cuit_emisor: string;
  tipo_comprobante: TipoComprobante;
  receptor: ReceptorData;
  conceptos: Concepto[];
  total: number;
  url_pdf: string;
  url_qr: string;
  created_at: string;
  cancelled_by: string | null;
  cancels_invoice: string | null;
  developer_hints?: string[];
  solucion_sugerida?: string;
}

// ─── Cancel response ────────────────────────────────────────────────────────
export interface CancelResponse {
  id: string;
  tipo_comprobante: string;
  cae: string;
  cancels_invoice: string;
  message: string;
}

// ─── Error response ─────────────────────────────────────────────────────────
export interface ApiError {
  error: {
    code: string;
    message: string;
    ai_action_hint?: string;
  };
}

// ─── Point of sale ──────────────────────────────────────────────────────────
export interface PointOfSale {
  id: number;
  number: number;
  name: string;
  type: string;
  status: string;
  cuit: string;
}

// ─── Telegram settings ─────────────────────────────────────────────────────
export interface TelegramSettingsResponse {
  telegram_bot_token: string;
  telegram_chat_id: string;
  has_credentials: boolean;
}

export interface TelegramSaveResponse {
  success: boolean;
  message: string;
}
