import { useState, useEffect, useCallback } from "react";
import { listInvoices, cancelInvoice, getInvoicePdfUrl, ApiRequestError } from "../api";
import type { Environment, InvoiceResponse } from "../types";

interface InvoiceHistoryProps {
  environment: Environment;
  apiKey: string;
}

const TIPO_OPTIONS = ["", "A", "B", "C", "NCA", "NCC", "M", "E"] as const;

export default function InvoiceHistory({
  environment,
  apiKey,
}: InvoiceHistoryProps) {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tipoFilter, setTipoFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<InvoiceResponse | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const fetchInvoices = useCallback(async () => {
    if (!apiKey) {
      setError("Configurá la API Key en ⚙️ Configuración para ver el historial.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await listInvoices(environment, apiKey, {
        from: fromDate || undefined,
        to: toDate || undefined,
        tipo: tipoFilter || undefined,
      });
      setInvoices(data);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.code === "WRONG_ENVIRONMENT") {
          setError(
            `Entorno incorrecto: La API key no coincide con el entorno seleccionado. ` +
            `Verificá tu configuración.`
          );
        } else {
          setError(`Error ${err.code}: ${err.message}`);
        }
      } else {
        setError(
          err instanceof Error ? err.message : "Error al cargar historial"
        );
      }
    } finally {
      setLoading(false);
    }
  }, [environment, apiKey, fromDate, toDate, tipoFilter]);

  useEffect(() => {
    void fetchInvoices();
  }, [fetchInvoices]);

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    setCancelError(null);
    try {
      await cancelInvoice(environment, apiKey, id);
      await fetchInvoices();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setCancelError(`Error al anular: ${err.message}`);
      } else {
        setCancelError(
          err instanceof Error ? err.message : "Error al anular factura"
        );
      }
    } finally {
      setCancellingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Tipo</label>
          <select
            value={tipoFilter}
            onChange={(e) => setTipoFilter(e.target.value)}
            className="px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todos</option>
            {TIPO_OPTIONS.filter((t) => t !== "").map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Desde</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Hasta</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          onClick={fetchInvoices}
          disabled={loading}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-white font-medium transition-colors"
        >
          🔄 Refrescar
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 bg-red-900/30 border border-red-700 rounded-lg text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Cancel error */}
      {cancelError && (
        <div className="p-3 bg-red-900/30 border border-red-700 rounded-lg text-sm text-red-300 flex items-start justify-between gap-3">
          <span>{cancelError}</span>
          <button
            onClick={() => setCancelError(null)}
            className="text-red-400 hover:text-red-200 text-lg leading-none shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-8 text-gray-400 text-sm">
          Cargando comprobantes...
        </div>
      )}

      {/* Empty state */}
      {!loading && invoices.length === 0 && !error && (
        <div className="text-center py-8 text-gray-500 text-sm">
          No se encontraron comprobantes con los filtros seleccionados.
        </div>
      )}

      {/* Table (desktop) / Cards (mobile) */}
      {!loading && invoices.length > 0 && (
        <>
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-gray-700">
                  <th className="pb-2 pr-2">#</th>
                  <th className="pb-2 pr-2">Tipo</th>
                  <th className="pb-2 pr-2">PV</th>
                  <th className="pb-2 pr-2">Receptor</th>
                  <th className="pb-2 pr-2">Total</th>
                  <th className="pb-2 pr-2">Fecha</th>
                  <th className="pb-2 pr-2">CAE</th>
                  <th className="pb-2 pr-2">Estado</th>
                  <th className="pb-2">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className="border-b border-gray-800 hover:bg-gray-800/50"
                  >
                    <td className="py-2.5 pr-2 text-gray-300">
                      {inv.numero_factura}
                    </td>
                    <td className="py-2.5 pr-2">
                      <span className="px-1.5 py-0.5 bg-gray-700 rounded text-xs text-gray-300">
                        {inv.tipo_comprobante}
                      </span>
                    </td>
                    <td className="py-2.5 pr-2 text-gray-300">
                      {String(inv.punto_de_venta)}
                    </td>
                    <td className="py-2.5 pr-2 text-gray-300">
                      {inv.receptor.nro_doc}
                    </td>
                    <td className="py-2.5 pr-2 text-white font-mono">
                      ${inv.total.toLocaleString("es-AR", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 pr-2 text-gray-400">
                      {formatDate(inv.created_at)}
                    </td>
                    <td className="py-2.5 pr-2 font-mono text-xs text-gray-400">
                      {inv.cae}
                    </td>
                    <td className="py-2.5 pr-2">
                      {inv.cancelled_by ? (
                        <span className="text-red-400 text-xs">Anulada</span>
                      ) : (
                        <span className="text-green-400 text-xs">Activa</span>
                      )}
                    </td>
                    <td className="py-2.5">
                      <div className="flex gap-2">
                        {!inv.cancelled_by && (
                          <button
                            onClick={() => {
                              setCancelError(null);
                              setConfirmTarget(inv);
                            }}
                            disabled={cancellingId === inv.id}
                            className="px-2 py-1 bg-red-900/40 hover:bg-red-800/60 disabled:bg-gray-800 disabled:text-gray-600 rounded text-xs text-red-300 transition-colors"
                          >
                            {cancellingId === inv.id ? "..." : "Anular"}
                          </button>
                        )}
                        <a
                          href={getInvoicePdfUrl(environment, inv.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded text-xs text-gray-300 transition-colors no-underline"
                        >
                          PDF
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="bg-gray-800 border border-gray-700 rounded-lg p-3 space-y-2"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="bg-gray-700 px-1.5 py-0.5 rounded text-xs text-gray-300">
                      {inv.tipo_comprobante}
                    </span>
                    <span className="text-white text-sm ml-2">
                      Nº {String(inv.numero_factura)}
                    </span>
                  </div>
                  {inv.cancelled_by ? (
                    <span className="text-red-400 text-xs">Anulada</span>
                  ) : (
                    <span className="text-green-400 text-xs">Activa</span>
                  )}
                </div>
                <div className="text-gray-300 text-xs">
                  Receptor: {inv.receptor.nro_doc}
                </div>
                <div className="text-gray-400 text-xs">
                  {formatDate(inv.created_at)}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white font-mono text-sm">
                    ${inv.total.toLocaleString("es-AR", { minimumFractionDigits: 2 })}
                  </span>
                  <div className="flex gap-2">
                    {!inv.cancelled_by && (
                      <button
                        onClick={() => {
                          setCancelError(null);
                          setConfirmTarget(inv);
                        }}
                        disabled={cancellingId === inv.id}
                        className="px-2 py-1 bg-red-900/40 hover:bg-red-800/60 disabled:bg-gray-800 disabled:text-gray-600 rounded text-xs text-red-300"
                      >
                        {cancellingId === inv.id ? "..." : "Anular"}
                      </button>
                    )}
                    <a
                      href={getInvoicePdfUrl(environment, inv.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded text-xs text-gray-300 no-underline"
                    >
                      PDF
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── Custom confirmation modal ─────────────────────────────────── */}
      {confirmTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-sm border border-gray-700">
            <div className="p-5 space-y-4">
              <h3 className="text-white font-semibold text-lg">
                ⚠️ Anular comprobante
              </h3>
              <p className="text-gray-300 text-sm">
                ¿Seguro que querés anular esta factura?
              </p>
              <div className="bg-gray-900/50 rounded-lg p-3 text-sm space-y-1">
                <div className="text-gray-400">
                  Tipo: <span className="text-white">{confirmTarget.tipo_comprobante} Nº {String(confirmTarget.numero_factura)}</span>
                </div>
                <div className="text-gray-400">
                  Receptor: <span className="text-white">{confirmTarget.receptor.nro_doc}</span>
                </div>
                <div className="text-gray-400">
                  Total: <span className="text-white font-mono">
                    ${confirmTarget.total.toLocaleString("es-AR", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
              <p className="text-yellow-400/80 text-xs">
                Se emitirá automáticamente una Nota de Crédito impositiva
                vinculada a este comprobante.
              </p>
            </div>
            <div className="flex gap-3 p-5 border-t border-gray-700">
              <button
                onClick={() => setConfirmTarget(null)}
                disabled={cancellingId === confirmTarget.id}
                className="flex-1 px-4 py-2.5 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600 rounded-lg text-sm text-white font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  const id = confirmTarget.id;
                  setConfirmTarget(null);
                  void handleCancel(id);
                }}
                disabled={cancellingId === confirmTarget.id}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-500 disabled:bg-gray-800 disabled:text-gray-600 rounded-lg text-sm text-white font-medium transition-colors"
              >
                {cancellingId === confirmTarget.id ? "Anulando..." : "Sí, anular"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
