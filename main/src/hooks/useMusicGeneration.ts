import { useState, useCallback } from "react";

interface UseMusicGenerationProps {
  riffusionUrl: string;
}

export function useMusicGeneration({ riffusionUrl }: UseMusicGenerationProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  const generate = useCallback(
    async (prompt: string): Promise<{ type: "audio"; data: string; spectrogram?: string } | null> => {
      setIsGenerating(true);
      setProgress(0);

      try {
        // Riffusion uses a Stable Diffusion img2img pipeline
        // The API accepts a prompt and returns audio + spectrogram
        const res = await fetch(`${riffusionUrl}/run/predict`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            data: [
              prompt, // prompt_a
              "", // prompt_b (empty for single prompt)
              0.5, // denoising strength
              prompt, // seed_image_id
              25, // num_inference_steps
            ],
          }),
        });

        if (!res.ok) {
          // Try alternative Riffusion API format (Gradio)
          const altRes = await fetch(`${riffusionUrl}/api/predict`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fn_index: 0,
              data: [prompt, "", 0.5, "og_beat", 25],
            }),
          });

          if (!altRes.ok) throw new Error("Riffusion API failed");

          const altData = await altRes.json();
          setProgress(100);

          if (altData.data?.[0]) {
            return {
              type: "audio",
              data: altData.data[0], // base64 audio or URL
              spectrogram: altData.data[1], // spectrogram image
            };
          }
          throw new Error("No audio data in response");
        }

        const data = await res.json();
        setProgress(100);

        if (data.data?.[0]) {
          return {
            type: "audio",
            data: data.data[0],
            spectrogram: data.data[1],
          };
        }

        throw new Error("No audio data in response");
      } catch (e) {
        console.error("Riffusion error:", e);
        return null;
      } finally {
        setIsGenerating(false);
      }
    },
    [riffusionUrl]
  );

  return { generate, isGenerating, progress };
}
