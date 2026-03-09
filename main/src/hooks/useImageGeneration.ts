import { useState, useCallback } from "react";

interface UseImageGenerationProps {
  comfyuiUrl: string;
  ollamaUrl: string;
  ollamaModel: string;
}

export function useImageGeneration({ comfyuiUrl, ollamaUrl, ollamaModel }: UseImageGenerationProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  const generateViaComfyUI = useCallback(
    async (prompt: string): Promise<string | null> => {
      const workflow = {
        "3": {
          class_type: "KSampler",
          inputs: {
            seed: Math.floor(Math.random() * 1000000),
            steps: 25,
            cfg: 7.5,
            sampler_name: "euler_ancestral",
            scheduler: "normal",
            denoise: 1.0,
            model: ["4", 0],
            positive: ["6", 0],
            negative: ["7", 0],
            latent_image: ["5", 0],
          },
        },
        "4": {
          class_type: "CheckpointLoaderSimple",
          inputs: { ckpt_name: "sd_xl_base_1.0.safetensors" },
        },
        "5": {
          class_type: "EmptyLatentImage",
          inputs: { width: 1024, height: 1024, batch_size: 1 },
        },
        "6": {
          class_type: "CLIPTextEncode",
          inputs: { text: prompt, clip: ["4", 1] },
        },
        "7": {
          class_type: "CLIPTextEncode",
          inputs: {
            text: "blurry, bad quality, distorted, ugly, deformed",
            clip: ["4", 1],
          },
        },
        "8": {
          class_type: "VAEDecode",
          inputs: { samples: ["3", 0], vae: ["4", 2] },
        },
        "9": {
          class_type: "SaveImage",
          inputs: { filename_prefix: "gothic_ai", images: ["8", 0] },
        },
      };

      try {
        // Queue prompt
        const queueRes = await fetch(`${comfyuiUrl}/prompt`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: workflow }),
        });

        if (!queueRes.ok) throw new Error("ComfyUI queue failed");
        const { prompt_id } = await queueRes.json();

        // Poll for completion
        let attempts = 0;
        while (attempts < 120) {
          await new Promise((r) => setTimeout(r, 1000));
          attempts++;
          setProgress(Math.min(95, (attempts / 60) * 100));

          const historyRes = await fetch(`${comfyuiUrl}/history/${prompt_id}`);
          const history = await historyRes.json();

          if (history[prompt_id]?.outputs?.["9"]?.images?.[0]) {
            const img = history[prompt_id].outputs["9"].images[0];
            return `${comfyuiUrl}/view?filename=${img.filename}&subfolder=${img.subfolder || ""}&type=${img.type || "output"}`;
          }
        }
        throw new Error("Generation timed out");
      } catch (e) {
        console.error("ComfyUI error:", e);
        return null;
      }
    },
    [comfyuiUrl]
  );

  const generateViaOllama = useCallback(
    async (prompt: string): Promise<string | null> => {
      try {
        const res = await fetch(`${ollamaUrl}/api/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: ollamaModel,
            prompt: `You are a creative visual artist. Describe this image in vivid detail as if painting it: ${prompt}`,
            stream: false,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return data.response;
        }
      } catch (e) {
        console.error("Ollama image gen error:", e);
      }
      return null;
    },
    [ollamaUrl, ollamaModel]
  );

  const generate = useCallback(
    async (prompt: string, useComfyUI: boolean): Promise<{ type: "image" | "text"; data: string } | null> => {
      setIsGenerating(true);
      setProgress(0);
      try {
        if (useComfyUI) {
          const url = await generateViaComfyUI(prompt);
          if (url) return { type: "image", data: url };
        }
        // Fallback to Ollama text description
        const text = await generateViaOllama(prompt);
        if (text) return { type: "text", data: text };
        return null;
      } finally {
        setIsGenerating(false);
        setProgress(100);
      }
    },
    [generateViaComfyUI, generateViaOllama]
  );

  return { generate, isGenerating, progress };
}
