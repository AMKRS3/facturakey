import { useState } from "react";
import { emitInvoice, ApiRequestError } from "../api";
import type {
  Environment,
  InvoiceRequest,
  InvoiceResponse,
  TipoComprobante,
  TipoDoc,
  Concepto,
  AlicuotaIVA,
} from "../types";
import SuccessSummary from "./SuccessSummary";

interface InvoiceFormProps {
  environment: Environment;
  apiKey: string;
  cuitEmisor: string;
}

const TIPO_COMPROBANTE_OPTIONS = ["A", "B", "C"] as const;
const TIPO_DOC_OPTIONS: TipoDoc[] = [
  "CUIT",
  "DNI",
  "CUIL",
  "PASAPORTE",
];
const ALICUOTA_OPTIONS: AlicuotaIVA[] = [0, 10.5, 21, 27];

function newConcepto(): Concepto {
  return { descripcion: "", precio: 0, alicuota_iva: 21 };
}

export default function InvoiceForm({
  environment,
  apiKey,
  cuitEmisor,
}: InvoiceFormProps) {
  const [tipoComprobante, setTipoComprobante] = useState<TipoComprobante>("C");
  const [puntoDeVenta, setPuntoDeVenta] = useState<number>(1);
  const [consumidorFinal, setConsumidorFinal] = useState(false);
  const [tipoDoc, setTipoDoc] = useState<TipoDoc>("CUIT");
  const [nroDoc, setNroDoc] = useState("");
  const [razonSocial, setRazonSocial] = useState("");
  const [condicionIva, setCondicionIva] = useState("");
  const [direccion, setDireccion] = useState("");
  const [conceptos, setConceptos] = useState<Concepto[]>([newConcepto()]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<InvoiceResponse | null>(null);

  const addConcepto = () => {
    setConceptos([...conceptos, newConcepto()]);
  };

  const removeConcepto = (idx: number) => {
    if (conceptos.length <= 1) return;
    setConceptos(conceptos.filter((_, i) => i !== idx));
  };

  const updateConcepto = (
    idx: number,
    field: keyof Concepto,
    value: string | number
  ) => {
    setConceptos((prev) =>
      prev.map((c, i) =>
        i === idx ? { ...c, [field]: value } : c
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const receptor = consumidorFinal
        ? { tipo_doc: "SIN_IDENTIFICAR" as TipoDoc, nro_doc: "0" }
        : {
            tipo_doc: tipoDoc,
            nro_doc: nroDoc,
            ...(razonSocial ? { razon_social: razonSocial } : {}),
            ...(condicionIva ? { condicion_iva: condicionIva } : {}),
            ...(direccion ? { direccion } : {}),
          };

      const request: InvoiceRequest = {
        cuit_emisor: cuitEmisor,
        punto_de_venta: puntoDeVenta,
        tipo_comprobante: tipoComprobante,
        receptor,
        conceptos,
      };

      const result = await emitInvoice(
        environment,
        apiKey,
        request
      );
      setSuccess(result);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.code === "WRONG_ENVIRONMENT") {
          setError(
            `Entorno incorrecto: La API key no coincide con el entorno seleccionado. ` +
            `Verificá si estás usando una key de Sandbox (sk_test_...) o Producción (sk_live_...) ` +
            `y ajustá la configuración. ${err.aiActionHint ? `Pista: ${err.aiActionHint}` : ""}`
          );
        } else if (err.code === "PLAN_LIMIT_REACHED") {
          setError("Se alcanzó el límite del plan actual. Contactá al soporte.");
        } else if (err.code === "DELEGATION_REQUIRED") {
          setError("Se requiere delegación de credenciales. Configurá el permiso en tu cuenta KeyCAE.");
        } else if (err.code === "CREDENTIAL_INACTIVE") {
          setError("Las credenciales están inactivas. Verificá tu API key.");
        } else {
          setError(`Error ${err.code}: ${err.message}`);
        }
      } else {
        setError(
          err instanceof Error ? err.message : "Error desconocido al emitir factura"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSuccess(null);
    setError(null);
    setConceptos([newConcepto()]);
    setConsumidorFinal(false);
    setNroDoc("");
    setRazonSocial("");
    setCondicionIva("");
    setDireccion("");
  };

  if (success) {
    return <SuccessSummary invoice={success} onReset={handleReset} />;
  }

  const isProduction = environment === "production";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Production warning */}
      {isProduction && (
        <div className="p-3 bg-red-900/30 border border-red-700 rounded-lg text-sm text-red-300">
          ⚠️ <strong>MODO PRODUCCIÓN</strong> — Se emitirá un comprobante fiscal
          real ante ARCA
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="p-3 bg-red-900/30 border border-red-700 rounded-lg text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Basic fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            Tipo de Comprobante
          </label>
          <select
            value={tipoComprobante}
            onChange={(e) =>
              setTipoComprobante(e.target.value as TipoComprobante)
            }
            className="w-full px-3 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {TIPO_COMPROBANTE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                Factura {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            Punto de Venta
          </label>
          <input
            type="number"
            value={puntoDeVenta}
            onChange={(e) => setPuntoDeVenta(Number(e.target.value))}
            min={1}
            className="w-full px-3 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* CUIT Emisor display */}
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-1.5">
          CUIT Emisor
        </label>
        <div className="px-3 py-2.5 bg-gray-900/50 border border-gray-700 rounded-lg text-gray-400 text-sm">
          {cuitEmisor || "No configurado — Abrí ⚙️ Configuración"}
        </div>
      </div>

      {/* Consumidor Final checkbox */}
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="consumidorFinal"
          checked={consumidorFinal}
          onChange={(e) => setConsumidorFinal(e.target.checked)}
          className="w-4 h-4 rounded bg-gray-900 border-gray-600 text-blue-600 focus:ring-blue-500"
        />
        <label
          htmlFor="consumidorFinal"
          className="text-sm text-gray-300 cursor-pointer select-none"
        >
          Consumidor Final (sin identificación)
        </label>
      </div>

      {/* Receptor fields */}
      {!consumidorFinal && (
        <div className="space-y-4 p-4 bg-gray-900/30 border border-gray-700 rounded-xl">
          <h4 className="text-sm font-medium text-gray-300">Receptor</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Tipo de Documento
              </label>
              <select
                value={tipoDoc}
                onChange={(e) => setTipoDoc(e.target.value as TipoDoc)}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {TIPO_DOC_OPTIONS.map((td) => (
                  <option key={td} value={td}>
                    {td}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Número de Documento
              </label>
              <input
                type="text"
                value={nroDoc}
                onChange={(e) => setNroDoc(e.target.value)}
                placeholder="Ej: 30999888776"
                className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Razón Social (opcional)
              </label>
              <input
                type="text"
                value={razonSocial}
                onChange={(e) => setRazonSocial(e.target.value)}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Condición IVA (opcional)
              </label>
              <input
                type="text"
                value={condicionIva}
                onChange={(e) => setCondicionIva(e.target.value)}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-gray-400 mb-1">
                Dirección (opcional)
              </label>
              <input
                type="text"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Conceptos */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-gray-300">Conceptos</h4>
          <button
            type="button"
            onClick={addConcepto}
            className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
          >
            + Agregar
          </button>
        </div>
        {conceptos.map((concepto, idx) => (
          <div
            key={idx}
            className="p-3 bg-gray-900/30 border border-gray-700 rounded-lg space-y-2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-400 mb-1">
                  Descripción
                </label>
                <input
                  type="text"
                  value={concepto.descripcion}
                  onChange={(e) =>
                    updateConcepto(idx, "descripcion", e.target.value)
                  }
                  placeholder="Descripción del servicio/producto"
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Precio
                </label>
                <input
                  type="number"
                  value={concepto.precio || ""}
                  onChange={(e) =>
                    updateConcepto(idx, "precio", Number(e.target.value))
                  }
                  min={0}
                  step={0.01}
                  placeholder="0.00"
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-400">IVA:</label>
              <select
                value={String(concepto.alicuota_iva)}
                onChange={(e) =>
                  updateConcepto(
                    idx,
                    "alicuota_iva",
                    Number(e.target.value) as AlicuotaIVA
                  )
                }
                className="px-2 py-1.5 bg-gray-900 border border-gray-600 rounded text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {ALICUOTA_OPTIONS.map((a) => (
                  <option key={String(a)} value={String(a)}>
                    {a}%
                  </option>
                ))}
              </select>
              {conceptos.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeConcepto(idx)}
                  className="ml-auto text-xs text-red-400 hover:text-red-300 transition-colors"
                >
                  ✕ Quitar
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={loading || !cuitEmisor || !apiKey}
        className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 rounded-lg text-sm text-white font-medium transition-colors"
      >
        {loading ? "Emitiendo..." : "Emitir Factura"}
      </button>

      {!cuitEmisor && (
        <p className="text-xs text-yellow-400 text-center">
          Configurá el CUIT Emisor en ⚙️ Configuración antes de emitir
        </p>
      )}
    </form>
  );
}
