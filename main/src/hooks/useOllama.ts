import { useState, useCallback } from "react";

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
};

type OllamaModel = {
  name: string;
};

export function useOllama(baseUrl: string = "http://localhost:11434", model: string = "llama3.2") {
  const [isConnected, setIsConnected] = useState(false);
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [selectedModel, setSelectedModel] = useState(model);
  const [isLoading, setIsLoading] = useState(false);

  const checkConnection = useCallback(async () => {
    try {
      const res = await fetch(`${baseUrl}/api/tags`);
      if (res.ok) {
        const data = await res.json();
        setModels(data.models || []);
        setIsConnected(true);
        if (data.models?.length > 0 && !selectedModel) {
          setSelectedModel(data.models[0].name);
        }
        return true;
      }
    } catch {
      setIsConnected(false);
    }
    return false;
  }, [baseUrl, selectedModel]);

  const streamChat = useCallback(
    async (
      messages: Message[],
      onDelta: (text: string) => void,
      onDone: () => void
    ) => {
      setIsLoading(true);
      try {
        const res = await fetch(`${baseUrl}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: selectedModel,
            messages: messages.map((m) => ({
              role: m.role,
              content: m.content,
            })),
            stream: true,
          }),
        });

        if (!res.ok || !res.body) throw new Error("Ollama stream failed");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const parsed = JSON.parse(line);
              if (parsed.message?.content) {
                onDelta(parsed.message.content);
              }
              if (parsed.done) {
                onDone();
                setIsLoading(false);
                return;
              }
            } catch {
              // partial JSON
            }
          }
        }
        onDone();
      } catch (e) {
        console.error("Ollama error:", e);
        onDelta("\n\n⚠️ Could not connect to Ollama. Make sure it's running on " + baseUrl);
        onDone();
      } finally {
        setIsLoading(false);
      }
    },
    [baseUrl, selectedModel]
  );

  return {
    isConnected,
    models,
    selectedModel,
    setSelectedModel,
    isLoading,
    checkConnection,
    streamChat,
  };
}
