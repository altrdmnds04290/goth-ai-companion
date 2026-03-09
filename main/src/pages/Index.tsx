import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { MessageCircle, Image, Music, Video, Settings, FlaskConical } from "lucide-react";
import { ChatInterface } from "@/components/ChatInterface";
import { GenerationPanel } from "@/components/GenerationPanel";
import { SettingsPanel } from "@/components/SettingsPanel";
import { UpgradeSandbox } from "@/components/UpgradeSandbox";
import { NyxOverlay } from "@/components/NyxOverlay";
import { useNyxBehavior } from "@/hooks/useNyxBehavior";

type Tab = "chat" | "image" | "music" | "video" | "sandbox" | "settings";

const tabs: { id: Tab; icon: React.ComponentType<{ className?: string }>; label: string }[] = [
  { id: "chat", icon: MessageCircle, label: "Chat" },
  { id: "image", icon: Image, label: "Image" },
  { id: "music", icon: Music, label: "Music" },
  { id: "video", icon: Video, label: "Video" },
  { id: "sandbox", icon: FlaskConical, label: "Sandbox" },
  { id: "settings", icon: Settings, label: "Settings" },
];

const Index = () => {
  const [activeTab, setActiveTab] = useState<Tab>("chat");
  const nyx = useNyxBehavior();

  const handleNyxDragEnd = useCallback((x: number, y: number) => {
    nyx.setNyxPosition({ x, y });
  }, [nyx]);

  const handleNyxClick = useCallback(() => {
    if (nyx.state === "idle") {
      nyx.triggerVibe();
    }
  }, [nyx]);

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      {/* Nyx Persistent Overlay */}
      <NyxOverlay
        state={nyx.state}
        position={nyx.position}
        direction={nyx.direction}
        statusText={nyx.statusText}
        onDragEnd={handleNyxDragEnd}
        onClick={handleNyxClick}
      />

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === "chat" && (
          <ChatInterface
            onUserTyping={nyx.onUserTyping}
            onUserStopTyping={nyx.onUserStopTyping}
            onThinking={nyx.onThinking}
            onSpeaking={nyx.onSpeaking}
          />
        )}
        {activeTab === "image" && <GenerationPanel type="image" />}
        {activeTab === "music" && <GenerationPanel type="music" />}
        {activeTab === "video" && <GenerationPanel type="video" />}
        {activeTab === "sandbox" && <UpgradeSandbox />}
        {activeTab === "settings" && <SettingsPanel />}
      </div>

      {/* Bottom Nav */}
      <nav className="flex items-center justify-around border-t border-border bg-card px-1 py-2 safe-area-pb">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="relative flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl transition-colors"
            >
              {isActive && (
                <motion.div
                  layoutId="tab-bg"
                  className="absolute inset-0 bg-muted rounded-xl"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
                />
              )}
              <tab.icon
                className={`relative z-10 w-5 h-5 transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              />
              <span
                className={`relative z-10 text-[9px] font-medium tracking-wider uppercase font-display transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default Index;
