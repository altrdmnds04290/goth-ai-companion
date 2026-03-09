import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Loader2, Wifi, WifiOff, ChevronDown } from "lucide-react";
import { AvatarOverlay } from "./AvatarOverlay";
import { useMultiChat, type Message } from "@/hooks/useMultiChat";
import { useServiceConfig, type AIProvider } from "@/hooks/useServiceConfig";

interface ChatInterfaceProps {
  onUserTyping?: () => void;
  onUserStopTyping?: () => void;
  onThinking?: () => void;
  onSpeaking?: () => void;
}

const providerEmojis: Record<AIProvider, string> = {
  ollama: "🦙",
  grok: "🤖",
  gemini: "💎",
  qwen: "🐉",
  openai: "🧠",
  puter: "🌐",
};

export function ChatInterface({ onUserTyping, onUserStopTyping, onThinking, onSpeaking }: ChatInterfaceProps = {}) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hey there 🖤 I'm Nyx, your gothic AI assistant. Pick your AI provider in Settings and let's get dark. What can I help you with?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const { config, status } = useServiceConfig();
  const { isLoading, streamChat, activeProvider } = useMultiChat(config);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      timestamp: new Date(),
      provider: activeProvider,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    onUserStopTyping?.();

    let assistantContent = "";
    const assistantId = crypto.randomUUID();

    onThinking?.();
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", timestamp: new Date(), provider: activeProvider },
    ]);

    await streamChat(
      [...messages, userMsg],
      (delta) => {
        onSpeaking?.();
        assistantContent += delta;
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: assistantContent } : m))
        );
      },
      () => {}
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const provider = config.providers[activeProvider];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <AvatarOverlay size="sm" isThinking={isLoading} isSpeaking={isLoading} />
        <div className="flex-1">
          <h2 className="font-display text-sm font-semibold tracking-wider text-foreground">
            NYX
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">
              {providerEmojis[activeProvider]} {provider.name}
            </span>
            {activeProvider === "ollama" && (
              status.ollama ? (
                <span className="flex items-center gap-1 text-primary">
                  <Wifi className="w-3 h-3" /> connected
                </span>
              ) : (
                <span className="flex items-center gap-1 text-muted-foreground">
                  <WifiOff className="w-3 h-3" /> offline
                </span>
              )
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
            >
              {msg.role === "assistant" && (
                <div className="flex-shrink-0 mt-1">
                  <AvatarOverlay size="sm" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-md"
                    : "bg-muted text-foreground rounded-bl-md"
                }`}
              >
                {msg.content}
                {msg.role === "assistant" && msg.content === "" && isLoading && (
                  <motion.span
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                    className="text-muted-foreground"
                  >
                    thinking...
                  </motion.span>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border">
        <div className="flex items-end gap-2 bg-muted rounded-2xl px-4 py-2 gradient-border">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (e.target.value.trim()) onUserTyping?.();
              else onUserStopTyping?.();
            }}
            onKeyDown={handleKeyDown}
            placeholder="Talk to Nyx..."
            rows={1}
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground text-sm resize-none outline-none max-h-32 py-1"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="flex-shrink-0 p-2 rounded-full bg-primary text-primary-foreground disabled:opacity-30 hover:opacity-90 transition-opacity"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
