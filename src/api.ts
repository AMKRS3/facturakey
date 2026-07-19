import type {
  Environment,
  InvoiceRequest,
  InvoiceResponse,
  CancelResponse,
  Taxpayer,
  PointOfSale,
  ApiError,
  TelegramSettingsResponse,
  TelegramSaveResponse,
} from "./types";

// ─── Helpers ────────────────────────────────────────────────────────────────

function getBaseUrl(_env: Environment): string {
  // Sandbox y producción comparten el mismo host: el entorno lo determina
  // el prefijo de la API key (sk_test_ → sandbox, sk_live_ → producción).
  return "https://keycae.ar";
}

/** Generate a v4 UUID. Falls back to a manual implementation if crypto.randomUUID is unavailable. */
function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback: RFC 4122 v4 UUID
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function headers(apiKey: string, idempotencyKey?: string): Record<string, string> {
  const h: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  // Always send Idempotency-Key — harmless in sandbox, mandatory in production
  h["Idempotency-Key"] = idempotencyKey ?? generateUUID();
  return h;
}

// ─── Custom error class ─────────────────────────────────────────────────────

export class ApiRequestError extends Error {
  public code: string;
  public status: number;
  public aiActionHint: string | undefined;

  constructor(status: number, body: ApiError) {
    super(body.error.message);
    this.code = body.error.code;
    this.status = status;
    this.aiActionHint = body.error.ai_action_hint;
    this.name = "ApiRequestError";
  }
}

// ─── Generic fetch wrapper ──────────────────────────────────────────────────

async function apiFetch<T>(
  env: Environment,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${getBaseUrl(env)}/v1${path}`;
  const res = await fetch(url, options);

  if (!res.ok) {
    let errorBody: ApiError;
    try {
      errorBody = (await res.json()) as ApiError;
    } catch {
      errorBody = {
        error: {
          code: `HTTP_${String(res.status)}`,
          message: res.statusText || `Error ${String(res.status)}`,
        },
      };
    }
    throw new ApiRequestError(res.status, errorBody);
  }

  return (await res.json()) as T;
}

// ─── API Functions ──────────────────────────────────────────────────────────

export async function emitInvoice(
  env: Environment,
  apiKey: string,
  request: InvoiceRequest
): Promise<InvoiceResponse> {
  return apiFetch<InvoiceResponse>(env, "/invoices", {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify(request),
  });
}

export async function listInvoices(
  env: Environment,
  apiKey: string,
  filters: { from?: string; to?: string; tipo?: string }
): Promise<InvoiceResponse[]> {
  const params = new URLSearchParams();
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.tipo) params.set("tipo", filters.tipo);
  const qs = params.toString();
  const path = `/invoices${qs ? `?${qs}` : ""}`;
  return apiFetch<InvoiceResponse[]>(env, path, {
    method: "GET",
    headers: headers(apiKey),
  });
}

export async function getInvoice(
  env: Environment,
  apiKey: string,
  id: string
): Promise<InvoiceResponse> {
  return apiFetch<InvoiceResponse>(env, `/invoices/${id}`, {
    method: "GET",
    headers: headers(apiKey),
  });
}

export async function cancelInvoice(
  env: Environment,
  apiKey: string,
  id: string
): Promise<CancelResponse> {
  return apiFetch<CancelResponse>(env, `/invoices/${id}/cancel`, {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify({}),
  });
}

export function getInvoicePdfUrl(env: Environment, id: string): string {
  return `${getBaseUrl(env)}/v1/invoices/${id}/pdf`;
}

export async function lookupTaxpayer(
  env: Environment,
  apiKey: string,
  cuit: string
): Promise<Taxpayer> {
  return apiFetch<Taxpayer>(env, `/taxpayers/${cuit}`, {
    method: "GET",
    headers: headers(apiKey),
  });
}

export async function listPointsOfSale(
  env: Environment,
  apiKey: string
): Promise<PointOfSale[]> {
  return apiFetch<PointOfSale[]>(env, "/pos", {
    method: "GET",
    headers: headers(apiKey),
  });
}

// ─── Telegram Settings ─────────────────────────────────────────────────────

export async function getTelegramSettings(
  env: Environment,
  apiKey: string
): Promise<TelegramSettingsResponse> {
  return apiFetch<TelegramSettingsResponse>(env, "/settings/telegram", {
    method: "GET",
    headers: headers(apiKey),
  });
}

export async function saveTelegramSettings(
  env: Environment,
  apiKey: string,
  botToken: string,
  chatId: string
): Promise<TelegramSaveResponse> {
  return apiFetch<TelegramSaveResponse>(env, "/settings/telegram", {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify({
      telegram_bot_token: botToken,
      telegram_chat_id: chatId,
    }),
  });
}
