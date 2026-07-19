import { useState, useCallback, useMemo } from "react";
import type { AppSettings, Environment } from "./types";

const STORAGE_KEY = "facturakey_settings";

const DEFAULT_SETTINGS: AppSettings = {
  environment: "sandbox",
  apiKey: "",
  cuitEmisor: "",
  telegramBotToken: "",
  telegramChatId: "",
};

/** Detect environment from API key prefix. sk_test_ → sandbox, sk_live_ → production. */
function detectEnvironment(apiKey: string): Environment {
  if (apiKey.startsWith("sk_live_")) return "production";
  return "sandbox";
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "environment" in parsed &&
      "apiKey" in parsed &&
      "cuitEmisor" in parsed
    ) {
      const settings = parsed as AppSettings;
      // Always derive environment from the key prefix on load
      settings.environment = detectEnvironment(settings.apiKey);
      // Ensure new fields exist (migrate old persisted data)
      settings.telegramBotToken = settings.telegramBotToken ?? "";
      settings.telegramChatId = settings.telegramChatId ?? "";
      return settings;
    }
    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function useSettings() {
  const [settings, setSettingsState] = useState<AppSettings>(loadSettings);

  const setSettings = useCallback((updater: AppSettings | ((prev: AppSettings) => AppSettings)) => {
    setSettingsState((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveSettings(next);
      return next;
    });
  }, []);

  const setApiKey = useCallback(
    (key: string) => {
      setSettings((prev) => ({
        ...prev,
        apiKey: key,
        // Auto-detect environment from the key prefix
        environment: detectEnvironment(key),
      }));
    },
    [setSettings]
  );

  const setCuitEmisor = useCallback(
    (cuit: string) => {
      setSettings((prev) => ({ ...prev, cuitEmisor: cuit }));
    },
    [setSettings]
  );

  const setTelegram = useCallback(
    (botToken: string, chatId: string) => {
      setSettings((prev) => ({
        ...prev,
        telegramBotToken: botToken,
        telegramChatId: chatId,
      }));
    },
    [setSettings]
  );

  /** Derived: is the current key a production key? */
  const isProductionKey = useMemo(
    () => settings.apiKey.startsWith("sk_live_"),
    [settings.apiKey]
  );

  return {
    settings,
    setSettings,
    setApiKey,
    setCuitEmisor,
    setTelegram,
    isProductionKey,
  };
}
