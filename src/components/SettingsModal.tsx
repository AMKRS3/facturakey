import { useState, useEffect } from "react";
import { saveTelegramSettings, ApiRequestError } from "../api";
import type { Environment } from "../types";

interface SettingsModalProps {
  isOpen: boolean;
  apiKey: string;
  cuitEmisor: string;
  environment: Environment;
  telegramBotToken: string;
  telegramChatId: string;
  onApiKeyChange: (key: string) => void;
  onCuitEmisorChange: (cuit: string) => void;
  onTelegramChange: (botToken: string, chatId: string) => void;
  onClose: () => void;
}

/** Detect environment from API key prefix. Returns 'sandbox' or 'production'. */
function detectEnvironment(apiKey: string): "sandbox" | "production" {
  if (apiKey.startsWith("sk_live_")) return "production";
  return "sandbox";
}

export default function SettingsModal({
  isOpen,
  apiKey,
  cuitEmisor,
  environment,
  telegramBotToken,
  telegramChatId,
  onApiKeyChange,
  onCuitEmisorChange,
  onTelegramChange,
  onClose,
}: SettingsModalProps) {
  const [localApiKey, setLocalApiKey] = useState(apiKey);
  const [localCuit, setLocalCuit] = useState(cuitEmisor);
  const [localBotToken, setLocalBotToken] = useState(telegramBotToken);
  const [localChatId, setLocalChatId] = useState(telegramChatId);
  const [telegramSaving, setTelegramSaving] = useState(false);
  const [telegramMsg, setTelegramMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);

  // Sync local state when modal opens with new props
  useEffect(() => {
    if (isOpen) {
      setLocalApiKey(apiKey);
      setLocalCuit(cuitEmisor);
      setLocalBotToken(telegramBotToken);
      setLocalChatId(telegramChatId);
      // Show active status if Telegram is already configured
      if (telegramBotToken && telegramChatId) {
        setTelegramMsg({ type: "ok", text: "✅ Alertas de Telegram activas. Recibirás notificaciones cada vez que se emita un comprobante." });
      } else {
        setTelegramMsg(null);
      }
    }
  }, [isOpen, apiKey, cuitEmisor, telegramBotToken, telegramChatId]);

  if (!isOpen) return null;

  const detectedEnv = detectEnvironment(localApiKey);
  const isProduction = detectedEnv === "production";

  const handleSave = () => {
    onApiKeyChange(localApiKey);
    onCuitEmisorChange(localCuit);
    onTelegramChange(localBotToken, localChatId);
    // Direct localStorage save for Telegram
    try {
      const raw = localStorage.getItem("facturakey_settings");
      const parsed: Record<string, unknown> = raw ? JSON.parse(raw) : {};
      parsed.telegramBotToken = localBotToken;
      parsed.telegramChatId = localChatId;
      localStorage.setItem("facturakey_settings", JSON.stringify(parsed));
    } catch { /* best effort */ }
    onClose();
  };

  const handleSaveTelegram = async () => {
    if (!localApiKey || !localBotToken || !localChatId) return;
    setTelegramSaving(true);
    setTelegramMsg(null);
    try {
      await saveTelegramSettings(environment, localApiKey, localBotToken, localChatId);
      // Update parent state (triggers localStorage save via useSettings)
      onTelegramChange(localBotToken, localChatId);
      // Also save directly to localStorage as a safety net
      try {
        const raw = localStorage.getItem("facturakey_settings");
        const parsed: Record<string, unknown> = raw ? JSON.parse(raw) : {};
        parsed.telegramBotToken = localBotToken;
        parsed.telegramChatId = localChatId;
        localStorage.setItem("facturakey_settings", JSON.stringify(parsed));
      } catch { /* best effort */ }
      setTelegramMsg({ type: "ok", text: "✅ Alertas de Telegram configuradas. Recibirás notificaciones cada vez que se emita un comprobante." });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setTelegramMsg({ type: "err", text: `${err.code}: ${err.message}` });
      } else {
        setTelegramMsg({ type: "err", text: err instanceof Error ? err.message : "Error al guardar Telegram" });
      }
    } finally {
      setTelegramSaving(false);
    }
  };

  const telegramReady = localBotToken.length > 5 && localChatId.length > 0;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-md border border-gray-700 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-700 sticky top-0 bg-gray-800 z-10">
          <h2 className="text-lg font-semibold text-white">⚙️ Configuración</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-xl leading-none"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-6">
          {/* ── Environment ──────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Entorno detectado
            </label>
            <div
              className={`w-full px-4 py-3 rounded-lg font-medium text-sm text-center ${
                isProduction
                  ? "bg-red-900/50 border border-red-700 text-red-300"
                  : "bg-green-900/50 border border-green-700 text-green-300"
              }`}
            >
              {isProduction
                ? "🔴 Producción — comprobantes fiscales reales ante ARCA"
                : "🟢 Sandbox — entorno de pruebas"}
            </div>
            <p className="text-xs text-gray-500 mt-1.5">
              Se detecta automáticamente según el prefijo de la API key
              (sk_test_ → Sandbox, sk_live_ → Producción)
            </p>
          </div>

          {/* ── API Key ─────────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              API Key
            </label>
            <input
              type="password"
              value={localApiKey}
              onChange={(e) => setLocalApiKey(e.target.value)}
              placeholder="sk_test_... o sk_live_..."
              className="w-full px-3 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {localApiKey && !localApiKey.startsWith("sk_test_") && !localApiKey.startsWith("sk_live_") && (
              <p className="text-xs text-yellow-400 mt-1">
                La key debería empezar con sk_test_ o sk_live_
              </p>
            )}
            <p className="text-xs text-gray-500 mt-1.5">
              ¿No tenés una? Creá tu cuenta gratis en{" "}
              <a
                href="https://keycae.ar"
                target="_blank"
                rel="noreferrer"
                className="text-blue-400 hover:underline"
              >
                keycae.ar
              </a>{" "}
              (50 facturas/mes sin costo). Tu key se guarda solo en este
              navegador (localStorage): usá keys sk_live_ únicamente en tu
              computadora personal, nunca en un sitio hosteado público.
            </p>
          </div>

          {/* ── CUIT Emisor ─────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              CUIT Emisor
            </label>
            <input
              type="text"
              value={localCuit}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "").slice(0, 11);
                setLocalCuit(val);
              }}
              placeholder="11 dígitos"
              maxLength={11}
              className="w-full px-3 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {localCuit.length > 0 && localCuit.length !== 11 && (
              <p className="text-xs text-yellow-400 mt-1">
                El CUIT debe tener exactamente 11 dígitos ({localCuit.length}/11)
              </p>
            )}
          </div>

          {/* ── Telegram ────────────────────────────────────────────── */}
          <div className="border-t border-gray-700 pt-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">📱</span>
              <h3 className="text-sm font-medium text-white">Alertas de Telegram</h3>
            </div>
            <p className="text-xs text-gray-500 mb-3">
              Recibir push en tu celular cada vez que se emita un comprobante.
            </p>

            {/* ── Tutorial colapsable ─────────────────────────────── */}
            <button
              type="button"
              onClick={() => setShowTutorial(!showTutorial)}
              className="w-full flex items-center justify-between px-3 py-2.5 bg-gray-900/60 border border-gray-600 rounded-lg text-xs text-gray-300 hover:bg-gray-900 transition-colors mb-3"
            >
              <span>📖 ¿Cómo configuro las alertas? (tutorial paso a paso)</span>
              <span className="text-gray-500">{showTutorial ? "▲" : "▼"}</span>
            </button>

            {showTutorial && (
              <div className="bg-gray-900/40 border border-gray-700 rounded-xl p-4 mb-4 space-y-4 text-xs leading-relaxed">
                {/* Paso 1 */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold shrink-0">1</span>
                    <span className="text-white font-medium">Abrí Telegram y buscá a @BotFather</span>
                  </div>
                  <p className="text-gray-400 pl-7">
                    Abrí Telegram en tu celular o computadora. En la barra de búsqueda
                    escribí <span className="text-blue-400 font-mono">@BotFather</span> y
                    selecta ese usuario (tiene un ✓ azul al lado).
                  </p>
                </div>

                {/* Paso 2 */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold shrink-0">2</span>
                    <span className="text-white font-medium">Creá tu bot</span>
                  </div>
                  <p className="text-gray-400 pl-7">
                    Mandale el comando <span className="text-green-400 font-mono">/newbot</span> a
                    @BotFather. Te va a pedir:
                  </p>
                  <ul className="text-gray-400 pl-7 space-y-0.5">
                    <li>• Un <b className="text-gray-300">nombre</b> para tu bot (ej: <span className="font-mono text-gray-300">Mis Alertas Factura</span>)</li>
                    <li>• Un <b className="text-gray-300">nombre de usuario</b> que termine en "bot" (ej: <span className="font-mono text-gray-300">MiFacturaAlertas_bot</span>)</li>
                  </ul>
                  <p className="text-gray-400 pl-7">
                    @BotFather te va a responder con un <span className="text-yellow-400 font-mono">token</span> que
                    parece esto: <span className="font-mono text-gray-300">123456789:ABCdefGHIjklMNOpqrsTUVwxyz</span>.Copialo.
                  </p>
                </div>

                {/* Paso 3 */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-600 text-white text-[100] font-bold shrink-0">3</span>
                    <span className="text-white font-medium">Hablale a tu bot</span>
                  </div>
                  <p className="text-gray-400 pl-7">
                    Buscá el nombre de usuario que le diste al bot (ej: <span className="font-mono text-gray-300">@MiFacturaAlertas_bot</span>)
                    y mandale cualquier mensaje, por ejemplo <span className="font-mono text-gray-300">/start</span>.
                    Esto es necesario para que Telegram registre tu chat con el bot.
                  </p>
                </div>

                {/* Paso 4 */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold shrink-0">4</span>
                    <span className="text-white font-medium">Obtené tu Chat ID</span>
                  </div>
                  <p className="text-gray-400 pl-7">
                    Abrí esta URL en tu navegador (reemplazá <span className="font-mono text-yellow-400">TU_TOKEN</span> con
                    el token del paso 2):
                  </p>
                  <div className="pl-7">
                    <code className="block bg-gray-800 rounded-lg px-3 py-2 text-[11px] text-green-400 font-mono break-all border border-gray-700">
                      https://api.telegram.org/bot<span className="text-yellow-400">TU_TOKEN</span>/getUpdates
                    </code>
                  </div>
                  <p className="text-gray-400 pl-7">
                    Vas a ver un JSON. Buscá <span className="font-mono text-gray-300">"chat":{'{'}"id":</span> y
                    copiá el número que aparece (ej: <span className="font-mono text-gray-300">961918505</span>).
                    Ese es tu <b className="text-gray-300">Chat ID</b>.
                  </p>
                </div>

                {/* Paso 5 */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-green-600 text-white text-[10px] font-bold shrink-0">5</span>
                    <span className="text-white font-medium">Pegalo acá abajo y listo ✅</span>
                  </div>
                  <p className="text-gray-400 pl-7">
                    Copiá el token y el Chat ID en los campos de abajo y presioná
                    "Guardar y vincular Telegram". ¡Listo! Cada vez que se emita una
                    factura vas a recibir la notificación en tu celular.
                  </p>
                </div>
              </div>
            )}

            {/* ── Campos ───────────────────────────────────────────── */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Bot Token
                </label>
                <input
                  type="password"
                  value={localBotToken}
                  onChange={(e) => setLocalBotToken(e.target.value)}
                  placeholder="123456789:ABCdefGh..."
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[10px] text-gray-600 mt-1">
                  Lo sacás de @BotFather → /newbot (ver tutorial)
                </p>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Chat ID
                </label>
                <input
                  type="text"
                  value={localChatId}
                  onChange={(e) => setLocalChatId(e.target.value)}
                  placeholder="-100987654321 o @MiCanal"
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[10px] text-gray-600 mt-1">
                  Tu número de chat o @usuario del canal (ver tutorial)
                </p>
              </div>

              <button
                onClick={handleSaveTelegram}
                disabled={!telegramReady || telegramSaving || !apiKey}
                className="w-full px-4 py-2.5 bg-teal-600 hover:bg-teal-500 disabled:bg-gray-700 disabled:text-gray-500 rounded-lg text-sm text-white font-medium transition-colors"
              >
                {telegramSaving ? "Guardando..." : "🔔 Guardar y vincular Telegram"}
              </button>

              {telegramMsg && (
                <div
                  className={`p-3 rounded-lg text-xs ${
                    telegramMsg.type === "ok"
                      ? "bg-green-900/30 border border-green-700 text-green-300"
                      : "bg-red-900/30 border border-red-700 text-red-300"
                  }`}
                >
                  {telegramMsg.text}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-5 border-t border-gray-700 sticky bottom-0 bg-gray-800">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-white font-medium transition-colors"
          >
            Cerrar
          </button>
          <button
            onClick={handleSave}
            className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm text-white font-medium transition-colors"
          >
            Guardar todo
          </button>
        </div>
      </div>
    </div>
  );
}
