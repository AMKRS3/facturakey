import { useState } from "react";
import { lookupTaxpayer, ApiRequestError } from "../api";
import type { Environment, Taxpayer } from "../types";

interface TaxpayerLookupProps {
  environment: Environment;
  apiKey: string;
}

export default function TaxpayerLookup({
  environment,
  apiKey,
}: TaxpayerLookupProps) {
  const [cuit, setCuit] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Taxpayer | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleLookup = async () => {
    if (cuit.length !== 11) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await lookupTaxpayer(environment, apiKey, cuit);
      setResult(data);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.code === "WRONG_ENVIRONMENT") {
          setError(
            `Entorno incorrecto: La API key no coincide con el entorno seleccionado. ` +
            `Verificá si estás usando una key de Sandbox (sk_test_...) o Producción (sk_live_...).`
          );
        } else {
          setError(`Error ${err.code}: ${err.message}`);
        }
      } else {
        setError(
          err instanceof Error ? err.message : "Error al consultar contribuyente"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Input */}
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            CUIT del Contribuyente
          </label>
          <input
            type="text"
            value={cuit}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "").slice(0, 11);
              setCuit(val);
            }}
            placeholder="11 dígitos"
            maxLength={11}
            className="w-full px-3 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex items-end">
          <button
            onClick={handleLookup}
            disabled={loading || cuit.length !== 11 || !apiKey}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 rounded-lg text-sm text-white font-medium transition-colors"
          >
            {loading ? "Consultando..." : "Consultar"}
          </button>
        </div>
      </div>

      {!apiKey && (
        <p className="text-xs text-yellow-400">
          Configurá la API Key en ⚙️ Configuración para realizar consultas.
        </p>
      )}

      {/* Error */}
      {error && (
        <div className="p-3 bg-red-900/30 border border-red-700 rounded-lg text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 space-y-4">
          <h3 className="text-white font-semibold">Resultado</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoCard label="CUIT" value={result.cuit} />
            <InfoCard label="Nombre" value={result.nombre} />
            <InfoCard label="Estado" value={result.estado} />
            <InfoCard label="Tipo de Persona" value={result.tipo_persona} />
            <InfoCard
              label="Categoría Monotributo"
              value={result.categoria_monotributo || "N/A"}
            />
            <InfoCard
              label="IVA Inscripto"
              value={result.es_iva_inscripto ? "Sí" : "No"}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-900/50 rounded-lg p-3">
      <span className="text-xs text-gray-400 block mb-1">{label}</span>
      <span className="text-white text-sm font-medium">{value}</span>
    </div>
  );
}
