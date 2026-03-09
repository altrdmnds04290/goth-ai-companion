import { useState, useCallback, useEffect, useRef } from "react";
import type { NyxState } from "@/components/Nyx3DAvatar";

export interface NyxPosition {
  x: number; // percentage 0-100
  y: number; // percentage 0-100
}

export interface NyxBehaviorConfig {
  personality: string;
  idleChance: number; // 0-1 chance of idle vs walking
  walkSpeed: number; // pixels per frame
  vibeFrequency: number; // how often she vibes (seconds)
  singFrequency: number; // how often she sings (seconds)
  autoRoam: boolean;
}

const DEFAULT_BEHAVIOR: NyxBehaviorConfig = {
  personality: "chill goth girl who loves dark humor and synthwave",
  idleChance: 0.3,
  walkSpeed: 0.15,
  vibeFrequency: 30,
  singFrequency: 60,
  autoRoam: true,
};

const BEHAVIOR_KEY = "nyx-behavior-config";

function loadBehavior(): NyxBehaviorConfig {
  try {
    const stored = localStorage.getItem(BEHAVIOR_KEY);
    if (stored) return { ...DEFAULT_BEHAVIOR, ...JSON.parse(stored) };
  } catch {}
  return DEFAULT_BEHAVIOR;
}

export function useNyxBehavior() {
  const [state, setState] = useState<NyxState>("idle");
  const [position, setPosition] = useState<NyxPosition>({ x: 50, y: 80 });
  const [direction, setDirection] = useState(1);
  const [behaviorConfig, setBehaviorConfigState] = useState<NyxBehaviorConfig>(loadBehavior);
  const [isUserInteracting, setIsUserInteracting] = useState(false);
  const [statusText, setStatusText] = useState("just vibin' 🖤");
  
  const walkTargetRef = useRef<number | null>(null);
  const stateTimerRef = useRef<NodeJS.Timeout | null>(null);
  const animFrameRef = useRef<number>(0);

  const setBehaviorConfig = useCallback((updates: Partial<NyxBehaviorConfig>) => {
    setBehaviorConfigState(prev => {
      const next = { ...prev, ...updates };
      localStorage.setItem(BEHAVIOR_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  // Transition to a new state with optional duration
  const transitionTo = useCallback((newState: NyxState, duration?: number, text?: string) => {
    if (stateTimerRef.current) clearTimeout(stateTimerRef.current);
    setState(newState);
    if (text) setStatusText(text);

    if (duration) {
      stateTimerRef.current = setTimeout(() => {
        setState("idle");
        setStatusText("just vibin' 🖤");
      }, duration);
    }
  }, []);

  // User is typing - Nyx types along
  const onUserTyping = useCallback(() => {
    setIsUserInteracting(true);
    transitionTo("typing", undefined, "transcribing... ✍️");
  }, [transitionTo]);

  const onUserStopTyping = useCallback(() => {
    setIsUserInteracting(false);
    transitionTo("idle", undefined, "listening... 👂");
  }, [transitionTo]);

  // Nyx is thinking (AI processing)
  const onThinking = useCallback(() => {
    transitionTo("thinking", undefined, "processing in the void... 🌀");
  }, [transitionTo]);

  // Nyx is speaking (AI responding)
  const onSpeaking = useCallback(() => {
    transitionTo("typing", undefined, "channeling response... 💀");
  }, [transitionTo]);

  // Trigger singing
  const triggerSing = useCallback(() => {
    transitionTo("singing", 8000, "🎵 singing to the shadows...");
  }, [transitionTo]);

  // Trigger vibe
  const triggerVibe = useCallback(() => {
    transitionTo("vibing", 5000, "✨ feeling the energy...");
  }, [transitionTo]);

  // Auto-roaming behavior
  useEffect(() => {
    if (!behaviorConfig.autoRoam || isUserInteracting) return;

    const roamLoop = () => {
      if (isUserInteracting) return;
      
      const rand = Math.random();
      
      if (rand < 0.35 && state === "idle") {
        // Start walking to a random position
        const target = 10 + Math.random() * 80;
        walkTargetRef.current = target;
        setDirection(target > position.x ? 1 : -1);
        setState("walking");
        setStatusText("wandering... 🦇");
      } else if (rand < 0.48) {
        triggerVibe();
      } else if (rand < 0.55) {
        triggerSing();
      } else if (rand < 0.62) {
        transitionTo("dancing", 6000, "💃 feeling the rhythm...");
      } else if (rand < 0.68) {
        transitionTo("waving", 3000, "👋 hey there!");
      } else if (rand < 0.72) {
        transitionTo("sleeping", 10000, "💤 zzz...");
      } else {
        setState("idle");
        setStatusText(
          ["just vibin' 🖤", "contemplating darkness...", "waiting in the shadows...", "🖤", "plotting world domination...", "reading your mind... 👁️"][Math.floor(Math.random() * 6)]
        );
      }
    };

    const interval = setInterval(roamLoop, 6000 + Math.random() * 8000);
    return () => clearInterval(interval);
  }, [behaviorConfig.autoRoam, isUserInteracting, state, position.x, triggerVibe, triggerSing]);

  // Walking animation frame
  useEffect(() => {
    if (state !== "walking" || walkTargetRef.current === null) return;

    const animate = () => {
      setPosition(prev => {
        const target = walkTargetRef.current!;
        const diff = target - prev.x;
        
        if (Math.abs(diff) < 0.5) {
          walkTargetRef.current = null;
          setState("idle");
          setStatusText("arrived 🖤");
          return { ...prev, x: target };
        }

        const step = Math.sign(diff) * behaviorConfig.walkSpeed;
        return { ...prev, x: prev.x + step };
      });

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [state, behaviorConfig.walkSpeed]);

  // Walk to specific position
  const walkTo = useCallback((targetX: number) => {
    walkTargetRef.current = Math.max(5, Math.min(95, targetX));
    setDirection(targetX > position.x ? 1 : -1);
    setState("walking");
    setStatusText("on my way... 🦇");
  }, [position.x]);

  // Manual position set
  const setNyxPosition = useCallback((pos: NyxPosition) => {
    setPosition(pos);
  }, []);

  return {
    state,
    position,
    direction,
    statusText,
    behaviorConfig,
    setBehaviorConfig,
    transitionTo,
    onUserTyping,
    onUserStopTyping,
    onThinking,
    onSpeaking,
    triggerSing,
    triggerVibe,
    walkTo,
    setNyxPosition,
  };
}
