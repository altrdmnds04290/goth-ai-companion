import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Loader2, Image, Music, Video, AlertCircle } from "lucide-react";
import { AvatarOverlay } from "./AvatarOverlay";
import { useServiceConfig } from "@/hooks/useServiceConfig";
import { useImageGeneration } from "@/hooks/useImageGeneration";
import { useMusicGeneration } from "@/hooks/useMusicGeneration";
import { useVideoGeneration } from "@/hooks/useVideoGeneration";

interface GenerationPanelProps {
  type: "image" | "music" | "video";
}

const typeConfig = {
  image: {
    icon: Image,
    title: "IMAGE GEN",
    placeholder: "Describe the image you want to create...",
    service: "comfyui" as const,
  },
  music: {
    icon: Music,
    title: "MUSIC / RIFFUSION",
    placeholder: "Describe the music or sound you want...",
    service: "riffusion" as const,
  },
  video: {
    icon: Video,
    title: "VIDEO GEN",
    placeholder: "Describe the video scene you want...",
    service: "videoGen" as const,
  },
};

type GenerationResult = {
  type: "image" | "text" | "audio" | "video";
  data: string;
  spectrogram?: string;
};

export function GenerationPanel({ type }: GenerationPanelProps) {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { config, status } = useServiceConfig();

  const imageGen = useImageGeneration({
    comfyuiUrl: config.comfyuiUrl,
    ollamaUrl: config.ollamaUrl,
    ollamaModel: config.ollamaModel,
  });

  const musicGen = useMusicGeneration({
    riffusionUrl: config.riffusionUrl,
  });

  const videoGen = useVideoGeneration({
    videoGenUrl: config.videoGenUrl,
  });

  const isGenerating =
    type === "image" ? imageGen.isGenerating :
    type === "music" ? musicGen.isGenerating :
    videoGen.isGenerating;

  const progress =
    type === "image" ? imageGen.progress :
    type === "music" ? musicGen.progress :
    videoGen.progress;

  const serviceKey = typeConfig[type].service;
  const isServiceOnline = status[serviceKey];
  const configItem = typeConfig[type];

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;
    setResult(null);
    setError(null);

    let res: GenerationResult | null = null;

    try {
      if (type === "image") {
        res = await imageGen.generate(prompt, status.comfyui);
      } else if (type === "music") {
        if (!status.riffusion) {
          setError("Riffusion is not running. Start it on " + config.riffusionUrl + " or update the URL in Settings.");
          return;
        }
        const musicResult = await musicGen.generate(prompt);
        if (musicResult) res = musicResult;
      } else if (type === "video") {
        if (!status.videoGen) {
          setError("Video generation service is not running. Start it on " + config.videoGenUrl + " or update the URL in Settings.");
          return;
        }
        const videoResult = await videoGen.generate(prompt);
        if (videoResult) res = videoResult;
      }

      if (res) {
        setResult(res);
      } else {
        setError(`Generation failed. Make sure your ${type} service is running and accessible.`);
      }
    } catch (e) {
      setError(`Error: ${e instanceof Error ? e.message : "Unknown error"}`);
    }
  };

  const renderResult = () => {
    if (!result) return null;

    switch (result.type) {
      case "image":
        return (
          <div className="w-full max-w-md">
            <img
              src={result.data}
              alt={prompt}
              className="w-full rounded-2xl border border-border"
            />
            <p className="text-xs text-muted-foreground mt-2 text-center font-mono truncate">
              {prompt}
            </p>
          </div>
        );
      case "audio":
        return (
          <div className="w-full max-w-md space-y-4">
            {result.spectrogram && (
              <img
                src={result.spectrogram}
                alt="Spectrogram"
                className="w-full rounded-xl border border-border"
              />
            )}
            <audio controls className="w-full" src={result.data}>
              Your browser does not support audio.
            </audio>
            <p className="text-xs text-muted-foreground text-center font-mono truncate">
              {prompt}
            </p>
          </div>
        );
      case "video":
        return (
          <div className="w-full max-w-md">
            <video
              controls
              loop
              autoPlay
              muted
              className="w-full rounded-2xl border border-border"
              src={result.data}
            />
            <p className="text-xs text-muted-foreground mt-2 text-center font-mono truncate">
              {prompt}
            </p>
          </div>
        );
      case "text":
        return (
          <div className="w-full max-w-md bg-muted rounded-2xl p-6 text-sm text-foreground whitespace-pre-wrap gradient-border">
            <p className="text-xs text-accent font-display tracking-wider mb-2">AI DESCRIPTION (ComfyUI offline)</p>
            {result.data}
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <AvatarOverlay size="sm" isThinking={isGenerating} />
        <div className="flex-1">
          <h2 className="font-display text-sm font-semibold tracking-wider text-foreground">
            {configItem.title}
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <span className={`flex items-center gap-1 ${isServiceOnline ? "text-primary" : "text-muted-foreground"}`}>
              <div className={`w-1.5 h-1.5 rounded-full ${isServiceOnline ? "bg-primary" : "bg-muted-foreground/30"}`} />
              {isServiceOnline ? "Service online" : "Service offline"}
            </span>
            {type === "image" && !status.comfyui && status.ollama && (
              <span className="text-accent text-xs">• Ollama fallback active</span>
            )}
          </div>
        </div>
      </div>

      {/* Result area */}
      <div className="flex-1 overflow-y-auto p-4 flex items-center justify-center">
        {isGenerating ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-4 text-center"
          >
            <div className="relative">
              <AvatarOverlay size="lg" isThinking isSpeaking />
            </div>
            <p className="text-sm text-muted-foreground font-mono">Generating...</p>
            <div className="w-48 h-1 bg-muted rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-primary rounded-full"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </motion.div>
        ) : error ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-destructive/10 border border-destructive/30 rounded-2xl p-6 text-sm text-foreground"
          >
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="w-4 h-4 text-destructive" />
              <span className="font-display text-xs tracking-wider text-destructive uppercase">Connection Error</span>
            </div>
            <p className="text-muted-foreground">{error}</p>
            <p className="text-xs text-muted-foreground mt-3">
              Check Settings → Services to configure your endpoints.
            </p>
          </motion.div>
        ) : result ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full flex justify-center"
          >
            {renderResult()}
          </motion.div>
        ) : (
          <div className="flex flex-col items-center gap-4 text-center px-8">
            <configItem.icon className="w-16 h-16 text-muted-foreground/30" />
            <p className="text-muted-foreground text-sm">
              Enter a prompt below to generate {type === "music" ? "music" : type === "video" ? "a video" : "an image"}
            </p>
            {!isServiceOnline && (
              <p className="text-xs text-accent">
                {type === "image" && status.ollama
                  ? "ComfyUI is offline — will use Ollama text description as fallback"
                  : `Start your ${type} service or configure the URL in Settings`}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border">
        <div className="flex items-end gap-2 bg-muted rounded-2xl px-4 py-2 gradient-border">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleGenerate();
              }
            }}
            placeholder={configItem.placeholder}
            rows={1}
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground text-sm resize-none outline-none max-h-32 py-1"
          />
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            className="flex-shrink-0 p-2 rounded-full bg-accent text-accent-foreground disabled:opacity-30 hover:opacity-90 transition-opacity"
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
