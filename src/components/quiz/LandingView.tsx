"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { FloatingParticles } from "./FloatingParticles";

export function LandingView({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center animate-gradient relative overflow-hidden">
      <FloatingParticles />
      <div className="relative z-10 text-center space-y-8 px-4">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 15 }}
        >
          <h1 className="text-6xl sm:text-8xl font-black tracking-tight bg-gradient-to-r from-[#e94560] via-[#f39c12] to-[#00b894] bg-clip-text text-transparent">
            QUIZ SHOW
          </h1>
        </motion.div>
        <motion.p
          className="text-xl sm:text-2xl text-[#8892b0] max-w-md mx-auto"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          Real-time quiz with speed-based scoring. Scan, answer, and compete!
        </motion.p>
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Button
            onClick={onCreate}
            size="lg"
            className="text-xl px-12 py-7 rounded-2xl bg-[#e94560] hover:bg-[#d63851] text-white font-bold shadow-[0_0_30px_rgba(233,69,96,0.4)] hover:shadow-[0_0_50px_rgba(233,69,96,0.6)] transition-all duration-300"
          >
            Create Quiz Room
          </Button>
        </motion.div>
        <motion.div
          className="flex gap-6 justify-center text-sm text-[#8892b0] flex-wrap"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00b894]" /> 10 Questions
          </span>
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#f39c12]" /> 30s Timer
          </span>
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#e94560]" /> Speed Wins
          </span>
        </motion.div>
      </div>
    </div>
  );
}
