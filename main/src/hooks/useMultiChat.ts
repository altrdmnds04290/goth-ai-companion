import { useState, useCallback } from "react";
import type { AIProvider, ServiceConfig } from "./useServiceConfig";

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  provider?: AIProvider;
};

// Ollama streaming
async function streamOllama(
  baseUrl: string,
  model: string,
  messages: Message[],
  onDelta: (t: string) => void,
  onDone: () => void
) {
  const res = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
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
        if (parsed.message?.content) onDelta(parsed.message.content);
        if (parsed.done) { onDone(); return; }
      } catch {}
    }
  }
  onDone();
}

// OpenAI-compatible streaming (Grok, OpenAI, etc.)
async function streamOpenAICompat(
  baseUrl: string,
  apiKey: string,
  model: string,
  messages: Message[],
  onDelta: (t: string) => void,
  onDone: () => void
) {
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      stream: true,
    }),
  });
  if (!res.ok || !res.body) throw new Error(`API error: ${res.status}`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newlineIdx: number;
    while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, newlineIdx);
      buffer = buffer.slice(newlineIdx + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (!line.startsWith("data: ")) continue;
      const json = line.slice(6).trim();
      if (json === "[DONE]") { onDone(); return; }
      try {
        const parsed = JSON.parse(json);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) onDelta(content);
      } catch {}
    }
  }
  onDone();
}

// Gemini REST API
async function streamGemini(
  apiKey: string,
  model: string,
  messages: Message[],
  onDelta: (t: string) => void,
  onDone: () => void
) {
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents }),
    }
  );
  if (!res.ok) throw new Error(`Gemini error: ${res.status}`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response";
  onDelta(text);
  onDone();
}

// Puter.js - loads the script dynamically and uses their free AI
async function chatPuter(
  messages: Message[],
  onDelta: (t: string) => void,
  onDone: () => void
) {
  // Load puter.js if not loaded
  if (!(window as any).puter) {
    const script = document.createElement("script");
    script.src = "https://js.puter.com/v2/";
    document.head.appendChild(script);
    await new Promise<void>((resolve) => {
      script.onload = () => resolve();
      setTimeout(resolve, 5000); // timeout fallback
    });
  }

  const puter = (window as any).puter;
  if (!puter?.ai) {
    onDelta("⚠️ puter.js failed to load. Try refreshing.");
    onDone();
    return;
  }

  try {
    const lastMsg = messages[messages.length - 1]?.content || "";
    const response = await puter.ai.chat(lastMsg);
    onDelta(typeof response === "string" ? response : response?.message?.content || JSON.stringify(response));
  } catch (e: any) {
    onDelta(`⚠️ Puter error: ${e.message}`);
  }
  onDone();
}

export function useMultiChat(config: ServiceConfig) {
  const [isLoading, setIsLoading] = useState(false);

  const streamChat = useCallback(
    async (
      messages: Message[],
      onDelta: (text: string) => void,
      onDone: () => void
    ) => {
      setIsLoading(true);
      const provider = config.providers[config.activeProvider];
      try {
        switch (config.activeProvider) {
          case "ollama":
          case "qwen":
            await streamOllama(provider.baseUrl, provider.model, messages, onDelta, onDone);
            break;
          case "grok":
          case "openai":
            if (!provider.apiKey) {
              onDelta(`⚠️ ${provider.name} requires an API key. Add it in Settings → AI Providers.`);
              onDone();
              break;
            }
            await streamOpenAICompat(provider.baseUrl, provider.apiKey, provider.model, messages, onDelta, onDone);
            break;
          case "gemini":
            if (!provider.apiKey) {
              onDelta("⚠️ Gemini requires an API key. Get one free at aistudio.google.com → Settings.");
              onDone();
              break;
            }
            await streamGemini(provider.apiKey, provider.model, messages, onDelta, onDone);
            break;
          case "puter":
            await chatPuter(messages, onDelta, onDone);
            break;
          default:
            onDelta("⚠️ Unknown provider.");
            onDone();
        }
      } catch (e: any) {
        onDelta(`\n\n⚠️ ${provider.name} error: ${e.message}`);
        onDone();
      } finally {
        setIsLoading(false);
      }
    },
    [config]
  );

  return { isLoading, streamChat, activeProvider: config.activeProvider };
}
