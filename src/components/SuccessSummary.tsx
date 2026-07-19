import type { InvoiceResponse } from "../types";

interface SuccessSummaryProps {
  invoice: InvoiceResponse;
  onReset: () => void;
}

export default function SuccessSummary({ invoice, onReset }: SuccessSummaryProps) {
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
      {/* Success banner */}
      <div className="p-4 bg-green-900/30 border border-green-700 rounded-xl">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-green-400 text-xl">✅</span>
          <h3 className="text-green-300 font-semibold text-lg">
            Comprobante emitido correctamente
          </h3>
        </div>
        <p className="text-green-400/70 text-sm">
          El comprobante fue registrado ante ARCA exitosamente.
        </p>
      </div>

      {/* Invoice details */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 space-y-4">
        {/* Key info grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-900/50 rounded-lg p-3">
            <span className="text-xs text-gray-400 block mb-1">CAE</span>
            <span className="text-white font-mono text-sm font-semibold">
              {invoice.cae}
            </span>
          </div>
          <div className="bg-gray-900/50 rounded-lg p-3">
            <span className="text-xs text-gray-400 block mb-1">
              Vencimiento CAE
            </span>
            <span className="text-white font-mono text-sm">
              {formatDate(invoice.cae_vencimiento)}
            </span>
          </div>
          <div className="bg-gray-900/50 rounded-lg p-3">
            <span className="text-xs text-gray-400 block mb-1">
              Tipo / Nº
            </span>
            <span className="text-white text-sm font-semibold">
              {invoice.tipo_comprobante} Nº {invoice.numero_factura}
            </span>
          </div>
          <div className="bg-gray-900/50 rounded-lg p-3">
            <span className="text-xs text-gray-400 block mb-1">
              Punto de Venta
            </span>
            <span className="text-white text-sm font-semibold">
              {String(invoice.punto_de_venta)}
            </span>
          </div>
        </div>

        {/* Receptor */}
        <div className="bg-gray-900/50 rounded-lg p-3">
          <span className="text-xs text-gray-400 block mb-1">Receptor</span>
          <span className="text-white text-sm">
            {invoice.receptor.tipo_doc}: {invoice.receptor.nro_doc}
          </span>
          {invoice.receptor.razon_social && (
            <span className="text-gray-300 text-sm block">
              {invoice.receptor.razon_social}
            </span>
          )}
        </div>

        {/* Conceptos */}
        <div>
          <span className="text-xs text-gray-400 block mb-2">Conceptos</span>
          <div className="space-y-2">
            {invoice.conceptos.map((c, i) => (
              <div
                key={i}
                className="flex justify-between items-center bg-gray-900/50 rounded-lg p-3"
              >
                <div>
                  <span className="text-white text-sm">{c.descripcion}</span>
                  <span className="text-gray-400 text-xs ml-2">
                    (IVA {String(c.alicuota_iva)}%)
                  </span>
                </div>
                <span className="text-white font-mono text-sm">
                  ${c.precio.toLocaleString("es-AR", { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Total */}
        <div className="flex justify-between items-center bg-blue-900/30 border border-blue-700 rounded-lg p-4">
          <span className="text-blue-300 font-semibold">Total</span>
          <span className="text-white font-bold text-xl">
            ${invoice.total.toLocaleString("es-AR", { minimumFractionDigits: 2 })}
          </span>
        </div>

        {/* Links */}
        <div className="flex gap-3">
          <a
            href={invoice.url_pdf}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center px-4 py-2.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-white font-medium transition-colors no-underline"
          >
            📄 Descargar PDF
          </a>
          {invoice.url_qr && (
            <a
              href={invoice.url_qr}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center px-4 py-2.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-white font-medium transition-colors no-underline"
            >
              📱 Ver QR
            </a>
          )}
        </div>
      </div>

      {/* Back button */}
      <button
        onClick={onReset}
        className="w-full px-4 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-white font-medium transition-colors"
      >
        ← Emitir otra factura
      </button>
    </div>
  );
}
