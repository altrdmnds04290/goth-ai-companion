import { useState, useCallback, useEffect } from "react";

export type AIProvider = "ollama" | "grok" | "gemini" | "qwen" | "openai" | "puter";

export interface ProviderConfig {
  id: AIProvider;
  name: string;
  description: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  downloadUrl: string;
  setupInstructions: string;
  enabled: boolean;
}

export interface ServiceConfig {
  ollamaUrl: string;
  comfyuiUrl: string;
  riffusionUrl: string;
  videoGenUrl: string;
  ollamaModel: string;
  imageModel: string;
  videoModel: string;
  activeProvider: AIProvider;
  providers: Record<AIProvider, ProviderConfig>;
}

export interface ServiceStatus {
  ollama: boolean;
  comfyui: boolean;
  riffusion: boolean;
  videoGen: boolean;
}

const DEFAULT_PROVIDERS: Record<AIProvider, ProviderConfig> = {
  ollama: {
    id: "ollama",
    name: "Ollama (Local)",
    description: "Run AI completely offline on your device. No API key needed.",
    baseUrl: "http://localhost:11434",
    apiKey: "",
    model: "llama3.2",
    downloadUrl: "https://ollama.com/download",
    setupInstructions: "1. Download Ollama from ollama.com\n2. Run: ollama serve\n3. Pull a model: ollama pull llama3.2\n4. Connect!",
    enabled: true,
  },
  grok: {
    id: "grok",
    name: "Grok (xAI)",
    description: "Elon's uncensored AI. Requires API key from x.ai",
    baseUrl: "https://api.x.ai/v1",
    apiKey: "",
    model: "grok-2",
    downloadUrl: "https://console.x.ai/",
    setupInstructions: "1. Go to console.x.ai\n2. Create an API key\n3. Paste it here\n4. Uses OpenAI-compatible API",
    enabled: false,
  },
  gemini: {
    id: "gemini",
    name: "Gemini (Google)",
    description: "Google's multimodal AI. Free tier available.",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    apiKey: "",
    model: "gemini-2.0-flash",
    downloadUrl: "https://aistudio.google.com/apikey",
    setupInstructions: "1. Go to aistudio.google.com\n2. Get a free API key\n3. Paste it here\n4. Free tier: 60 requests/min",
    enabled: false,
  },
  qwen: {
    id: "qwen",
    name: "Qwen (Alibaba)",
    description: "Alibaba's powerful open model. Run via Ollama or API.",
    baseUrl: "http://localhost:11434",
    apiKey: "",
    model: "qwen2.5:7b",
    downloadUrl: "https://ollama.com/library/qwen2.5",
    setupInstructions: "1. Install Ollama\n2. Run: ollama pull qwen2.5:7b\n3. It runs through Ollama locally\n4. Or use Dashscope API",
    enabled: false,
  },
  openai: {
    id: "openai",
    name: "OpenAI (GPT)",
    description: "ChatGPT models. Requires API key.",
    baseUrl: "https://api.openai.com/v1",
    apiKey: "",
    model: "gpt-4o-mini",
    downloadUrl: "https://platform.openai.com/api-keys",
    setupInstructions: "1. Go to platform.openai.com\n2. Create an API key\n3. Paste it here\n4. Pay-as-you-go pricing",
    enabled: false,
  },
  puter: {
    id: "puter",
    name: "Puter.js (Free)",
    description: "Free AI via puter.js - no API key needed! Runs in browser.",
    baseUrl: "https://api.puter.com",
    apiKey: "",
    model: "gpt-4o-mini",
    downloadUrl: "https://docs.puter.com/",
    setupInstructions: "1. No setup needed!\n2. puter.js runs free in browser\n3. Just enable and chat\n4. Free forever, community powered",
    enabled: false,
  },
};

const DEFAULT_CONFIG: ServiceConfig = {
  ollamaUrl: "http://localhost:11434",
  comfyuiUrl: "http://localhost:8188",
  riffusionUrl: "http://localhost:3000",
  videoGenUrl: "http://localhost:7860",
  ollamaModel: "llama3.2",
  imageModel: "sdxl",
  videoModel: "svd",
  activeProvider: "ollama",
  providers: DEFAULT_PROVIDERS,
};

const STORAGE_KEY = "gothic-ai-service-config";

function loadConfig(): ServiceConfig {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Merge with defaults to pick up new providers
      return {
        ...DEFAULT_CONFIG,
        ...parsed,
        providers: {
          ...DEFAULT_PROVIDERS,
          ...(parsed.providers || {}),
        },
      };
    }
  } catch {}
  return DEFAULT_CONFIG;
}

function saveConfig(config: ServiceConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function useServiceConfig() {
  const [config, setConfigState] = useState<ServiceConfig>(loadConfig);
  const [status, setStatus] = useState<ServiceStatus>({
    ollama: false,
    comfyui: false,
    riffusion: false,
    videoGen: false,
  });
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);

  const setConfig = useCallback((updates: Partial<ServiceConfig> | ServiceConfig) => {
    setConfigState((prev) => {
      const next = { ...prev, ...updates };
      saveConfig(next);
      return next;
    });
  }, []);

  const updateProvider = useCallback((id: AIProvider, updates: Partial<ProviderConfig>) => {
    setConfigState((prev) => {
      const next = {
        ...prev,
        providers: {
          ...prev.providers,
          [id]: { ...prev.providers[id], ...updates },
        },
      };
      saveConfig(next);
      return next;
    });
  }, []);

  const setActiveProvider = useCallback((id: AIProvider) => {
    setConfigState((prev) => {
      const next = { ...prev, activeProvider: id };
      saveConfig(next);
      return next;
    });
  }, []);

  const checkService = useCallback(async (url: string, path: string = ""): Promise<boolean> => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(`${url}${path}`, { signal: controller.signal });
      clearTimeout(timeout);
      return res.ok;
    } catch {
      return false;
    }
  }, []);

  const checkAllServices = useCallback(async () => {
    const [ollama, comfyui, riffusion, videoGen] = await Promise.all([
      checkService(config.ollamaUrl, "/api/tags").then(async (ok) => {
        if (ok) {
          try {
            const res = await fetch(`${config.ollamaUrl}/api/tags`);
            const data = await res.json();
            setOllamaModels((data.models || []).map((m: any) => m.name));
          } catch {}
        }
        return ok;
      }),
      checkService(config.comfyuiUrl, "/system_stats"),
      checkService(config.riffusionUrl),
      checkService(config.videoGenUrl, "/sdapi/v1/sd-models"),
    ]);
    setStatus({ ollama, comfyui, riffusion, videoGen });
    return { ollama, comfyui, riffusion, videoGen };
  }, [config, checkService]);

  useEffect(() => {
    checkAllServices();
    const interval = setInterval(checkAllServices, 15000);
    return () => clearInterval(interval);
  }, [checkAllServices]);

  return {
    config,
    setConfig,
    updateProvider,
    setActiveProvider,
    status,
    ollamaModels,
    checkAllServices,
  };
}
