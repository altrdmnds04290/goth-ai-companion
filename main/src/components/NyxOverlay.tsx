import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Nyx3DAvatar } from "./Nyx3DAvatar";
import type { NyxState } from "./Nyx3DAvatar";
import type { NyxPosition } from "@/hooks/useNyxBehavior";

interface NyxOverlayProps {
  state: NyxState;
  position: NyxPosition;
  direction: number;
  statusText: string;
  onDragEnd?: (x: number, y: number) => void;
  onClick?: () => void;
}

export function NyxOverlay({ state, position, direction, statusText, onDragEnd, onClick }: NyxOverlayProps) {
  const [showBubble, setShowBubble] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleClick = () => {
    if (isDragging) return;
    setShowBubble(prev => !prev);
    onClick?.();
  };

  return (
    <motion.div
      className="fixed z-50"
      style={{
        left: `${position.x}%`,
        bottom: `${100 - position.y}%`,
        transform: "translateX(-50%)",
        pointerEvents: "auto",
      }}
      drag
      dragMomentum={false}
      onDragStart={() => setIsDragging(true)}
      onDragEnd={(_, info) => {
        setTimeout(() => setIsDragging(false), 100);
        if (onDragEnd) {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const newX = position.x + (info.offset.x / vw) * 100;
          const newY = position.y - (info.offset.y / vh) * 100;
          onDragEnd(
            Math.max(5, Math.min(95, newX)),
            Math.max(20, Math.min(95, newY))
          );
        }
      }}
    >
      {/* Status bubble */}
      <AnimatePresence>
        {(showBubble || state === "singing" || state === "typing") && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.9 }}
            className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap 
                       bg-card/90 backdrop-blur-sm border border-border rounded-xl 
                       px-3 py-1.5 text-[10px] font-mono text-muted-foreground
                       shadow-lg"
          >
            {statusText}
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-card/90 border-r border-b border-border rotate-45" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3D Avatar */}
      <div 
        onClick={handleClick}
        className="cursor-pointer"
        style={{ pointerEvents: "auto" }}
      >
        <Nyx3DAvatar
          state={state}
          direction={direction}
          className="w-24 h-32"
        />
      </div>

      {/* Shadow */}
      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-12 h-2 bg-primary/20 rounded-full blur-sm" />
    </motion.div>
  );
}
