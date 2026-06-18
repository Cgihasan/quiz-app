"use client";

import { motion } from "framer-motion";
import type { RoomState } from "@/hooks/useQuizSocket";
import { FloatingParticles } from "./FloatingParticles";

export function PlayerWaitingRoom({ roomState }: { roomState: RoomState }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center animate-gradient relative overflow-hidden">
      <FloatingParticles />
      <motion.div
        className="text-center space-y-4 relative z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <motion.div
          className="w-20 h-20 mx-auto border-4 border-[#e94560] border-t-transparent rounded-full"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
        <h2 className="text-2xl font-bold text-white">Get Ready!</h2>
        <p className="text-[#8892b0]">
          {roomState.players.length} player
          {roomState.players.length !== 1 ? "s" : ""} waiting...
        </p>
      </motion.div>
    </div>
  );
}
