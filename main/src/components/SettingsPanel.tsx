import { useState } from "react";
import { motion } from "framer-motion";
import { Wifi, WifiOff, Server, Download, RefreshCw, Save, ExternalLink, Key, Check, Zap } from "lucide-react";
import { AvatarOverlay } from "./AvatarOverlay";
import { useServiceConfig, type AIProvider, type ProviderConfig } from "@/hooks/useServiceConfig";

export function SettingsPanel() {
  const { config, setConfig, updateProvider, setActiveProvider, status, ollamaModels, checkAllServices } = useServiceConfig();
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [localConfig, setLocalConfig] = useState(config);
  const [checking, setChecking] = useState(false);
  const [expandedProvider, setExpandedProvider] = useState<AIProvider | null>(null);

  // PWA install
  useState(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  });

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === "accepted") setInstallPrompt(null);
  };

  const handleSave = () => {
    setConfig(localConfig);
  };

  const handleRefresh = async () => {
    setChecking(true);
    setConfig(localConfig);
    await checkAllServices();
    setChecking(false);
  };

  const mediaServices = [
    { key: "comfyui" as const, name: "ComfyUI (Image Gen)", urlKey: "comfyuiUrl" as const, port: "8188" },
    { key: "riffusion" as const, name: "Riffusion (Music Gen)", urlKey: "riffusionUrl" as const, port: "3000" },
    { key: "videoGen" as const, name: "Video Gen (A1111/SVD)", urlKey: "videoGenUrl" as const, port: "7860" },
  ];

  const providerOrder: AIProvider[] = ["ollama", "puter", "gemini", "grok", "openai", "qwen"];

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <AvatarOverlay size="sm" />
        <h2 className="font-display text-sm font-semibold tracking-wider text-foreground">
          SETTINGS
        </h2>
      </div>

      <div className="p-4 space-y-6">
        {/* Install */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl p-4 border border-border"
        >
          <h3 className="font-display text-xs tracking-wider text-primary mb-3 uppercase">Install App</h3>
          {installPrompt ? (
            <button
              onClick={handleInstall}
              className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-xl py-3 text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Download className="w-4 h-4" />
              Install to Home Screen
            </button>
          ) : (
            <p className="text-sm text-muted-foreground">
              Open in Chrome on Android → menu → "Add to Home Screen" to install as a full app.
            </p>
          )}
        </motion.section>

        {/* AI Providers */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card rounded-2xl p-4 border border-border"
        >
          <h3 className="font-display text-xs tracking-wider text-primary mb-3 uppercase flex items-center gap-2">
            <Zap className="w-3.5 h-3.5" />
            AI Providers
          </h3>
          <p className="text-[10px] text-muted-foreground mb-3">Select your active AI provider. Configure API keys where needed.</p>

          <div className="space-y-2">
            {providerOrder.map((id) => {
              const provider = config.providers[id];
              const isActive = config.activeProvider === id;
              const isExpanded = expandedProvider === id;

              return (
                <div key={id} className={`rounded-xl border transition-colors ${isActive ? "border-primary bg-primary/5" : "border-border"}`}>
                  {/* Provider Header */}
                  <button
                    onClick={() => setExpandedProvider(isExpanded ? null : id)}
                    className="w-full flex items-center justify-between p-3"
                  >
                    <div className="flex items-center gap-2">
                      {isActive && <Check className="w-3 h-3 text-primary" />}
                      <span className="text-xs font-medium text-foreground">{provider.name}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">{isActive ? "ACTIVE" : ""}</span>
                  </button>

                  {/* Expanded Config */}
                  {isExpanded && (
                    <div className="px-3 pb-3 space-y-2 border-t border-border pt-2">
                      <p className="text-[10px] text-muted-foreground">{provider.description}</p>
                      
                      {/* Setup Instructions */}
                      <pre className="text-[9px] text-muted-foreground bg-muted rounded-lg p-2 whitespace-pre-wrap font-mono">
                        {provider.setupInstructions}
                      </pre>

                      {/* API Key (if needed) */}
                      {id !== "ollama" && id !== "qwen" && id !== "puter" && (
                        <div>
                          <label className="text-[10px] text-muted-foreground flex items-center gap-1 mb-1">
                            <Key className="w-3 h-3" /> API Key
                          </label>
                          <input
                            type="password"
                            value={provider.apiKey}
                            onChange={(e) => updateProvider(id, { apiKey: e.target.value })}
                            placeholder="Paste API key..."
                            className="w-full bg-muted text-foreground text-xs px-3 py-2 rounded-lg border border-border font-mono focus:border-primary outline-none"
                          />
                        </div>
                      )}

                      {/* Model */}
                      {id === "ollama" && ollamaModels.length > 0 ? (
                        <div>
                          <label className="text-[10px] text-muted-foreground mb-1 block">Model</label>
                          <select
                            value={provider.model}
                            onChange={(e) => updateProvider(id, { model: e.target.value })}
                            className="w-full bg-muted text-foreground text-xs px-3 py-2 rounded-lg border border-border font-mono"
                          >
                            {ollamaModels.map((m) => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div>
                          <label className="text-[10px] text-muted-foreground mb-1 block">Model</label>
                          <input
                            value={provider.model}
                            onChange={(e) => updateProvider(id, { model: e.target.value })}
                            className="w-full bg-muted text-foreground text-xs px-3 py-2 rounded-lg border border-border font-mono focus:border-primary outline-none"
                          />
                        </div>
                      )}

                      {/* Base URL (for local providers) */}
                      {(id === "ollama" || id === "qwen") && (
                        <div>
                          <label className="text-[10px] text-muted-foreground mb-1 block">Server URL</label>
                          <input
                            value={provider.baseUrl}
                            onChange={(e) => updateProvider(id, { baseUrl: e.target.value })}
                            className="w-full bg-muted text-foreground text-xs px-3 py-2 rounded-lg border border-border font-mono focus:border-primary outline-none"
                          />
                        </div>
                      )}

                      <div className="flex gap-2">
                        <button
                          onClick={() => setActiveProvider(id)}
                          disabled={isActive}
                          className={`flex-1 py-2 rounded-lg text-[10px] font-display tracking-wider uppercase transition-colors ${
                            isActive
                              ? "bg-primary/20 text-primary"
                              : "bg-muted text-foreground hover:bg-primary/10"
                          }`}
                        >
                          {isActive ? "✓ Active" : "Set Active"}
                        </button>
                        <a
                          href={provider.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 px-3 py-2 bg-muted rounded-lg text-[10px] text-muted-foreground hover:text-primary transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" /> Get
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Media Service Endpoints */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-2xl p-4 border border-border"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-xs tracking-wider text-primary uppercase">
              Media Services
            </h3>
            <div className="flex gap-2">
              <button
                onClick={handleRefresh}
                disabled={checking}
                className="p-1.5 bg-muted rounded-lg border border-border hover:border-primary transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-foreground ${checking ? "animate-spin" : ""}`} />
              </button>
              <button
                onClick={handleSave}
                className="p-1.5 bg-primary/20 rounded-lg border border-primary/30 hover:bg-primary/30 transition-colors"
              >
                <Save className="w-3.5 h-3.5 text-primary" />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {mediaServices.map((svc) => (
              <div key={svc.key} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Server className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-foreground font-medium">{svc.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-muted-foreground font-mono">:{svc.port}</span>
                    <div className={`w-2 h-2 rounded-full ${status[svc.key] ? "bg-primary" : "bg-muted-foreground/30"}`} />
                  </div>
                </div>
                <input
                  value={localConfig[svc.urlKey]}
                  onChange={(e) => setLocalConfig((prev) => ({ ...prev, [svc.urlKey]: e.target.value }))}
                  className="w-full bg-muted text-foreground text-xs px-3 py-2 rounded-lg border border-border font-mono focus:border-primary outline-none transition-colors"
                  placeholder={`http://localhost:${svc.port}`}
                />
              </div>
            ))}
          </div>
        </motion.section>

        {/* Connection Status */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-card rounded-2xl p-4 border border-border"
        >
          <h3 className="font-display text-xs tracking-wider text-primary mb-3 uppercase">
            Status
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between py-2 px-3 bg-muted rounded-lg">
              <span className="text-foreground text-xs">Ollama (Chat)</span>
              <span className={`text-xs font-mono ${status.ollama ? "text-primary" : "text-destructive"}`}>
                {status.ollama ? "● ONLINE" : "○ OFFLINE"}
              </span>
            </div>
            {mediaServices.map((svc) => (
              <div key={svc.key} className="flex items-center justify-between py-2 px-3 bg-muted rounded-lg">
                <span className="text-foreground text-xs">{svc.name}</span>
                <span className={`text-xs font-mono ${status[svc.key] ? "text-primary" : "text-destructive"}`}>
                  {status[svc.key] ? "● ONLINE" : "○ OFFLINE"}
                </span>
              </div>
            ))}
          </div>
        </motion.section>

        {/* About */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-card rounded-2xl p-4 border border-border text-center"
        >
          <AvatarOverlay size="lg" />
          <h3 className="font-display text-sm tracking-wider text-foreground mt-3">NYX — GOTHIC AI</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Multi-AI • Offline capable • Fully upgradeable 🖤
          </p>
          <p className="text-[10px] text-muted-foreground/50 mt-2 font-mono">
            Ollama • Grok • Gemini • Qwen • OpenAI • Puter.js
          </p>
        </motion.section>
      </div>
    </div>
  );
}
