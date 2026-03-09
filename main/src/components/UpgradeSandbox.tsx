import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Code2, Play, Check, X, Loader2, Upload, FlaskConical } from "lucide-react";

interface UpgradeModule {
  id: string;
  name: string;
  code: string;
  status: "draft" | "testing" | "passed" | "failed" | "applied";
  error?: string;
  timestamp: Date;
}

const UPGRADES_KEY = "nyx-upgrades";

function loadUpgrades(): UpgradeModule[] {
  try {
    const stored = localStorage.getItem(UPGRADES_KEY);
    if (stored) return JSON.parse(stored).map((u: any) => ({ ...u, timestamp: new Date(u.timestamp) }));
  } catch {}
  return [];
}

function saveUpgrades(upgrades: UpgradeModule[]) {
  localStorage.setItem(UPGRADES_KEY, JSON.stringify(upgrades));
}

export function UpgradeSandbox() {
  const [upgrades, setUpgrades] = useState<UpgradeModule[]>(loadUpgrades);
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [testOutput, setTestOutput] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  const addUpgrade = useCallback(() => {
    if (!newCode.trim() || !newName.trim()) return;
    const upgrade: UpgradeModule = {
      id: crypto.randomUUID(),
      name: newName,
      code: newCode,
      status: "draft",
      timestamp: new Date(),
    };
    const next = [upgrade, ...upgrades];
    setUpgrades(next);
    saveUpgrades(next);
    setNewCode("");
    setNewName("");
  }, [newCode, newName, upgrades]);

  const testUpgrade = useCallback(async (id: string) => {
    setIsTesting(true);
    setTestOutput(null);

    const upgrade = upgrades.find(u => u.id === id);
    if (!upgrade) return;

    // Update status to testing
    const updated = upgrades.map(u => u.id === id ? { ...u, status: "testing" as const } : u);
    setUpgrades(updated);

    try {
      // Sandboxed execution using Function constructor
      const sandbox = new Function(
        "console",
        "document",
        "window",
        "fetch",
        `
        "use strict";
        const logs = [];
        const mockConsole = {
          log: (...args) => logs.push("LOG: " + args.join(" ")),
          error: (...args) => logs.push("ERROR: " + args.join(" ")),
          warn: (...args) => logs.push("WARN: " + args.join(" ")),
        };
        try {
          ${upgrade.code}
          return { success: true, logs };
        } catch (e) {
          return { success: false, error: e.message, logs };
        }
        `
      );

      // Run in isolation — no access to real console/document/window/fetch
      const result = sandbox(null, null, null, null);

      const logOutput = result.logs?.join("\n") || "";
      
      if (result.success) {
        setTestOutput(`✅ PASSED\n${logOutput}`);
        const passed = upgrades.map(u => u.id === id ? { ...u, status: "passed" as const } : u);
        setUpgrades(passed);
        saveUpgrades(passed);
      } else {
        setTestOutput(`❌ FAILED: ${result.error}\n${logOutput}`);
        const failed = upgrades.map(u => u.id === id ? { ...u, status: "failed" as const, error: result.error } : u);
        setUpgrades(failed);
        saveUpgrades(failed);
      }
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : "Unknown error";
      setTestOutput(`❌ SANDBOX ERROR: ${errorMsg}`);
      const failed = upgrades.map(u => u.id === id ? { ...u, status: "failed" as const, error: errorMsg } : u);
      setUpgrades(failed);
      saveUpgrades(failed);
    } finally {
      setIsTesting(false);
    }
  }, [upgrades]);

  const applyUpgrade = useCallback((id: string) => {
    const upgrade = upgrades.find(u => u.id === id);
    if (!upgrade || upgrade.status !== "passed") return;

    try {
      // Apply the upgrade live — this executes in the real context
      const fn = new Function(upgrade.code);
      fn();
      
      const applied = upgrades.map(u => u.id === id ? { ...u, status: "applied" as const } : u);
      setUpgrades(applied);
      saveUpgrades(applied);
      setTestOutput(`🚀 APPLIED: "${upgrade.name}" is now live!`);
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : "Unknown error";
      setTestOutput(`❌ APPLY FAILED: ${errorMsg}`);
    }
  }, [upgrades]);

  const deleteUpgrade = useCallback((id: string) => {
    const next = upgrades.filter(u => u.id !== id);
    setUpgrades(next);
    saveUpgrades(next);
  }, [upgrades]);

  const statusIcon = (status: UpgradeModule["status"]) => {
    switch (status) {
      case "draft": return <Code2 className="w-3 h-3 text-muted-foreground" />;
      case "testing": return <Loader2 className="w-3 h-3 text-accent animate-spin" />;
      case "passed": return <Check className="w-3 h-3 text-primary" />;
      case "failed": return <X className="w-3 h-3 text-destructive" />;
      case "applied": return <Upload className="w-3 h-3 text-primary" />;
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <FlaskConical className="w-5 h-5 text-accent" />
        <h2 className="font-display text-sm font-semibold tracking-wider text-foreground">
          UPGRADE SANDBOX
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* New upgrade form */}
        <div className="bg-card rounded-2xl p-4 border border-border space-y-3">
          <h3 className="font-display text-xs tracking-wider text-primary uppercase">New Module</h3>
          <input
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder="Module name..."
            className="w-full bg-muted text-foreground text-xs px-3 py-2 rounded-lg border border-border font-mono focus:border-primary outline-none"
          />
          <textarea
            value={newCode}
            onChange={e => setNewCode(e.target.value)}
            placeholder={`// Write your upgrade code here\n// It runs in a sandbox first\n// Example:\nconst result = 2 + 2;\nmockConsole.log("Result:", result);`}
            rows={6}
            className="w-full bg-muted text-foreground text-xs px-3 py-2 rounded-lg border border-border font-mono focus:border-primary outline-none resize-none"
          />
          <button
            onClick={addUpgrade}
            disabled={!newCode.trim() || !newName.trim()}
            className="w-full bg-accent text-accent-foreground rounded-xl py-2 text-xs font-display tracking-wider uppercase disabled:opacity-30 hover:opacity-90 transition-opacity"
          >
            Add to Sandbox
          </button>
        </div>

        {/* Test output */}
        <AnimatePresence>
          {testOutput && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-muted rounded-2xl p-4 border border-border"
            >
              <h3 className="font-display text-xs tracking-wider text-accent uppercase mb-2">Output</h3>
              <pre className="text-xs font-mono text-foreground whitespace-pre-wrap">{testOutput}</pre>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Upgrade list */}
        {upgrades.map(upgrade => (
          <motion.div
            key={upgrade.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-2xl p-4 border border-border space-y-2"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {statusIcon(upgrade.status)}
                <span className="text-xs font-display tracking-wider text-foreground uppercase">{upgrade.name}</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">
                {upgrade.status.toUpperCase()}
              </span>
            </div>

            <pre className="text-[10px] font-mono text-muted-foreground bg-muted rounded-lg p-2 max-h-20 overflow-y-auto">
              {upgrade.code.slice(0, 200)}{upgrade.code.length > 200 ? "..." : ""}
            </pre>

            {upgrade.error && (
              <p className="text-[10px] text-destructive font-mono">{upgrade.error}</p>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => testUpgrade(upgrade.id)}
                disabled={isTesting}
                className="flex-1 flex items-center justify-center gap-1 bg-muted text-foreground rounded-lg py-1.5 text-[10px] font-mono hover:bg-accent/20 transition-colors disabled:opacity-30"
              >
                <Play className="w-3 h-3" /> Test
              </button>
              {upgrade.status === "passed" && (
                <button
                  onClick={() => applyUpgrade(upgrade.id)}
                  className="flex-1 flex items-center justify-center gap-1 bg-primary/20 text-primary rounded-lg py-1.5 text-[10px] font-mono hover:bg-primary/30 transition-colors"
                >
                  <Upload className="w-3 h-3" /> Apply Live
                </button>
              )}
              <button
                onClick={() => deleteUpgrade(upgrade.id)}
                className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </motion.div>
        ))}

        {upgrades.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <FlaskConical className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-xs font-mono">No upgrades yet. Write code above to start.</p>
            <p className="text-[10px] mt-1">Test in sandbox → Apply live when passed</p>
          </div>
        )}
      </div>
    </div>
  );
}
