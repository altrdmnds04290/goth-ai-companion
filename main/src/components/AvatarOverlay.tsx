import { motion } from "framer-motion";
import gothAvatar from "@/assets/goth-avatar.jpg";

interface AvatarOverlayProps {
  isThinking?: boolean;
  isSpeaking?: boolean;
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
}

const sizeMap = {
  sm: "w-12 h-12",
  md: "w-20 h-20",
  lg: "w-32 h-32",
};

export function AvatarOverlay({ isThinking, isSpeaking, size = "md", onClick }: AvatarOverlayProps) {
  return (
    <motion.div
      className={`relative cursor-pointer select-none ${sizeMap[size]}`}
      onClick={onClick}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      {/* Glow ring */}
      <motion.div
        className="absolute inset-0 rounded-full"
        animate={
          isSpeaking
            ? {
                boxShadow: [
                  "0 0 15px hsl(145 80% 45% / 0.4), 0 0 40px hsl(280 70% 50% / 0.2)",
                  "0 0 25px hsl(145 80% 45% / 0.7), 0 0 60px hsl(280 70% 50% / 0.4)",
                  "0 0 15px hsl(145 80% 45% / 0.4), 0 0 40px hsl(280 70% 50% / 0.2)",
                ],
              }
            : isThinking
            ? {
                boxShadow: [
                  "0 0 10px hsl(280 70% 50% / 0.3), 0 0 30px hsl(280 70% 50% / 0.1)",
                  "0 0 20px hsl(280 70% 50% / 0.5), 0 0 50px hsl(280 70% 50% / 0.2)",
                  "0 0 10px hsl(280 70% 50% / 0.3), 0 0 30px hsl(280 70% 50% / 0.1)",
                ],
              }
            : {
                boxShadow: "0 0 15px hsl(145 80% 45% / 0.3), 0 0 40px hsl(280 70% 50% / 0.15)",
              }
        }
        transition={isSpeaking || isThinking ? { duration: 1.5, repeat: Infinity } : {}}
      />

      {/* Avatar image */}
      <div className="relative w-full h-full rounded-full overflow-hidden gradient-border">
        <img
          src={gothAvatar}
          alt="Gothic AI Assistant"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Status indicator */}
      <motion.div
        className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background ${
          isThinking ? "bg-accent" : "bg-primary"
        }`}
        animate={isThinking ? { opacity: [1, 0.3, 1] } : {}}
        transition={isThinking ? { duration: 0.8, repeat: Infinity } : {}}
      />
    </motion.div>
  );
}
