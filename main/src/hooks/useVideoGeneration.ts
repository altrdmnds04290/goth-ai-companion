import { useState, useCallback } from "react";

interface UseVideoGenerationProps {
  videoGenUrl: string;
}

export function useVideoGeneration({ videoGenUrl }: UseVideoGenerationProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  const generate = useCallback(
    async (prompt: string): Promise<{ type: "video"; data: string } | null> => {
      setIsGenerating(true);
      setProgress(0);

      try {
        // Try Automatic1111/Forge API with AnimateDiff or SVD extension
        const res = await fetch(`${videoGenUrl}/sdapi/v1/txt2img`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt,
            negative_prompt: "blurry, bad quality, distorted, ugly",
            steps: 20,
            cfg_scale: 7,
            width: 512,
            height: 512,
            // AnimateDiff extension params
            alwayson_scripts: {
              AnimateDiff: {
                args: [
                  {
                    enable: true,
                    video_length: 16,
                    fps: 8,
                    loop_number: 0,
                    closed_loop: "R+P",
                    batch_size: 16,
                    stride: 1,
                    overlap: -1,
                  },
                ],
              },
            },
          }),
        });

        if (!res.ok) {
          // Try Gradio-based video gen (e.g. Stable Video Diffusion UI)
          const gradioRes = await fetch(`${videoGenUrl}/run/predict`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              data: [prompt, 25, 6, 14, 512, 512],
            }),
          });

          if (!gradioRes.ok) throw new Error("Video generation API failed");

          const gradioData = await gradioRes.json();
          setProgress(100);

          if (gradioData.data?.[0]) {
            return { type: "video", data: gradioData.data[0] };
          }
          throw new Error("No video data in response");
        }

        const data = await res.json();
        setProgress(100);

        // AnimateDiff returns base64 images or a video file
        if (data.images?.[0]) {
          return { type: "video", data: `data:video/mp4;base64,${data.images[0]}` };
        }

        throw new Error("No video data in response");
      } catch (e) {
        console.error("Video gen error:", e);
        return null;
      } finally {
        setIsGenerating(false);
      }
    },
    [videoGenUrl]
  );

  return { generate, isGenerating, progress };
}
