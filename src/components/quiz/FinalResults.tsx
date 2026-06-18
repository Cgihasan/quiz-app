"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import type { RoomState } from "@/hooks/useQuizSocket";
import { Button } from "@/components/ui/button";
import { FloatingParticles } from "./FloatingParticles";
import { fireConfetti } from "./constants";

export function FinalResults({
  roomState,
  onPlayAgain,
}: {
  roomState: RoomState;
  onPlayAgain: () => void;
}) {
  const { leaderboard } = roomState;
  const sorted = [...leaderboard].sort((a, b) => b.score - a.score);
  const first = sorted[0];
  const second = sorted[1];
  const third = sorted[2];

  useEffect(() => {
    const t = setTimeout(() => fireConfetti(), 500);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center animate-gradient relative overflow-hidden">
      <FloatingParticles />

      <motion.h1
        className="text-5xl sm:text-6xl font-black bg-gradient-to-r from-[#ffd700] via-[#e94560] to-[#f39c12] bg-clip-text text-transparent mb-12 relative z-10"
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 150 }}
      >
        Final Results
      </motion.h1>

      {/* Podium */}
      <div className="flex items-end justify-center gap-4 mb-12 relative z-10">
        {/* 2nd Place */}
        {second && (
          <motion.div
            className="flex flex-col items-center"
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              delay: 0.3,
              type: "spring",
              stiffness: 120,
              damping: 14,
            }}
          >
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold mb-3 shadow-lg"
              style={{ backgroundColor: second.color }}
            >
              {second.nickname[0].toUpperCase()}
            </div>
            <span className="text-white font-bold text-sm mb-2">
              {second.nickname}
            </span>
            <div
              className="w-28 rounded-t-xl flex flex-col items-center justify-end pb-4"
              style={{
                height: 140,
                background: "linear-gradient(to top, #a0a0a0, #c0c0c0)",
              }}
            >
              <span className="text-3xl font-black text-white/80">2</span>
              <span className="text-sm font-bold text-white/70">
                {second.score}
              </span>
            </div>
          </motion.div>
        )}

        {/* 1st Place */}
        {first && (
          <motion.div
            className="flex flex-col items-center"
            initial={{ y: 150, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              delay: 0.1,
              type: "spring",
              stiffness: 120,
              damping: 14,
            }}
          >
            <span className="text-4xl mb-2 animate-crown">👑</span>
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl font-bold mb-3 shadow-[0_0_30px_rgba(255,215,0,0.5)]"
              style={{ backgroundColor: first.color }}
            >
              {first.nickname[0].toUpperCase()}
            </div>
            <span className="text-white font-bold text-lg mb-2">
              {first.nickname}
            </span>
            <div
              className="w-32 rounded-t-xl flex flex-col items-center justify-end pb-4"
              style={{
                height: 180,
                background: "linear-gradient(to top, #b8860b, #ffd700)",
              }}
            >
              <span className="text-4xl font-black text-white/90">1</span>
              <span className="text-lg font-bold text-white/80">
                {first.score}
              </span>
            </div>
          </motion.div>
        )}

        {/* 3rd Place */}
        {third && (
          <motion.div
            className="flex flex-col items-center"
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              delay: 0.5,
              type: "spring",
              stiffness: 120,
              damping: 14,
            }}
          >
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold mb-3 shadow-lg"
              style={{ backgroundColor: third.color }}
            >
              {third.nickname[0].toUpperCase()}
            </div>
            <span className="text-white font-bold text-sm mb-2">
              {third.nickname}
            </span>
            <div
              className="w-28 rounded-t-xl flex flex-col items-center justify-end pb-4"
              style={{
                height: 110,
                background: "linear-gradient(to top, #8B4513, #cd7f32)",
              }}
            >
              <span className="text-3xl font-black text-white/80">3</span>
              <span className="text-sm font-bold text-white/70">
                {third.score}
              </span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Full leaderboard */}
      <div className="w-full max-w-md mx-auto space-y-2 px-4 relative z-10 max-h-48 overflow-y-auto quiz-scrollbar">
        {sorted.slice(3).map((p, i) => (
          <motion.div
            key={p.id}
            className="glass rounded-lg px-4 py-3 flex items-center gap-3"
            initial={{ x: 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.7 + i * 0.05 }}
          >
            <span className="text-[#8892b0] font-bold w-8">#{i + 4}</span>
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
              style={{ backgroundColor: p.color }}
            >
              {p.nickname[0].toUpperCase()}
            </div>
            <span className="text-white font-medium flex-1">{p.nickname}</span>
            <span className="text-[#8892b0] text-sm">{p.score}</span>
          </motion.div>
        ))}
      </div>

      <motion.div
        className="mt-8 relative z-10"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 1 }}
      >
        <Button
          onClick={onPlayAgain}
          size="lg"
          className="text-lg px-10 py-6 rounded-2xl bg-[#e94560] hover:bg-[#d63851] text-white font-bold shadow-[0_0_30px_rgba(233,69,96,0.4)] transition-all"
        >
          Play Again
        </Button>
      </motion.div>
    </div>
  );
}
