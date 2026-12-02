import { useSyncExternalStore } from "react";
import { IConfig } from "./useConfig.types";

const subscribe = (notify: () => void) => {
  window.addEventListener("storage", notify);
  window.addEventListener("config-change", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("config-change", notify);
  };
};

const normalizeApiURL = (value: string): string => {
  const url = new URL(value);
  const normalized = url.toString().replace(/\/$/, "");
  const localHttp = url.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    value.length > 2048 || normalized.length > 2048 || (url.protocol !== "https:" && !localHttp) ||
    url.username || url.password || normalized.includes("?") || normalized.includes("#")
  ) {
    throw new Error("Invalid API URL");
  }
  return normalized;
};

const useConfig = (): {
  config: IConfig | null;
  setConfig: (config?: IConfig) => void;
} => {
  const storage = useSyncExternalStore(subscribe, () => localStorage.getItem("config"));
  let config: IConfig | null = null;
  if (storage) {
    try {
      const saved = JSON.parse(storage) as IConfig;
      config = {
        appName: saved.appName,
        clientId: saved.clientId,
        apiURL: normalizeApiURL(saved.apiURL),
      };
    } catch {
      config = null;
    }
  }

  const setConfig = (config?: IConfig) => {
    if (config) {
      localStorage.setItem("config", JSON.stringify({
        appName: config.appName,
        clientId: config.clientId,
        apiURL: normalizeApiURL(config.apiURL),
      }));
    } else {
      localStorage.removeItem("config");
    }
    window.dispatchEvent(new Event("config-change"));
  };

  return { config, setConfig };
};

export default useConfig;
