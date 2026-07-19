import { useState } from "react";
import { useSettings } from "./useSettings";
import SettingsModal from "./components/SettingsModal";
import InvoiceForm from "./components/InvoiceForm";
import TaxpayerLookup from "./components/TaxpayerLookup";
import InvoiceHistory from "./components/InvoiceHistory";

type Tab = "emision" | "consulta" | "historial";

const TABS: { id: Tab; label: string }[] = [
  { id: "emision", label: "📝 Emisión" },
  { id: "consulta", label: "🔍 Consulta" },
  { id: "historial", label: "📋 Historial" },
];

export default function App() {
  const {
    settings,
    setApiKey,
    setCuitEmisor,
    setTelegram,
  } = useSettings();
  const [activeTab, setActiveTab] = useState<Tab>("emision");
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-white">FacturaKey</h1>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                settings.environment === "production"
                  ? "bg-red-900/50 text-red-300 border border-red-700"
                  : "bg-green-900/50 text-green-300 border border-green-700"
              }`}
            >
              {settings.environment === "production"
                ? "🔴 Producción"
                : "🟢 Sandbox"}
            </span>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            className="text-gray-400 hover:text-white text-xl transition-colors p-1"
            title="Configuración"
          >
            ⚙️
          </button>
        </div>

        {/* Tabs */}
        <div className="max-w-5xl mx-auto px-4 flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === tab.id
                  ? "bg-gray-800 text-white border-b-2 border-blue-500"
                  : "text-gray-400 hover:text-gray-200 hover:bg-gray-800/50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-5xl mx-auto px-4 py-6">
        {activeTab === "emision" && (
          <InvoiceForm
            environment={settings.environment}
            apiKey={settings.apiKey}
            cuitEmisor={settings.cuitEmisor}
          />
        )}
        {activeTab === "consulta" && (
          <TaxpayerLookup
            environment={settings.environment}
            apiKey={settings.apiKey}
          />
        )}
        {activeTab === "historial" && (
          <InvoiceHistory
            environment={settings.environment}
            apiKey={settings.apiKey}
          />
        )}
      </main>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        apiKey={settings.apiKey}
        cuitEmisor={settings.cuitEmisor}
        environment={settings.environment}
        telegramBotToken={settings.telegramBotToken}
        telegramChatId={settings.telegramChatId}
        onApiKeyChange={setApiKey}
        onCuitEmisorChange={setCuitEmisor}
        onTelegramChange={setTelegram}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
