"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { PLAYER_COLORS } from "@/lib/quiz/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FloatingParticles } from "./FloatingParticles";

export function PlayerJoinView({
  roomId,
  onJoin,
  error,
}: {
  roomId: string;
  onJoin: (nickname: string, color: string) => void;
  error: string | null;
}) {
  const [nickname, setNickname] = useState("");
  const [selectedColor, setSelectedColor] = useState(PLAYER_COLORS[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nickname.trim()) {
      onJoin(nickname.trim(), selectedColor);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center animate-gradient relative overflow-hidden px-4">
      <FloatingParticles />
      <motion.div
        className="glass rounded-3xl p-8 sm:p-10 w-full max-w-md space-y-6 relative z-10"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 150 }}
      >
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-black bg-gradient-to-r from-[#e94560] to-[#f39c12] bg-clip-text text-transparent">
            Join Quiz
          </h1>
          <p className="text-[#8892b0]">
            Room: <span className="font-mono text-white">{roomId}</span>
          </p>
        </div>

        {error && (
          <motion.div
            className="bg-[#ff4757]/10 border border-[#ff4757]/30 rounded-xl px-4 py-3 text-center text-[#ff4757] text-sm"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {error}
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm text-[#8892b0] font-medium">
              Your Name
            </label>
            <Input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Enter your nickname..."
              maxLength={20}
              className="bg-white/5 border-white/10 text-white placeholder:text-white/30 text-lg h-12 rounded-xl focus:ring-[#e94560]"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm text-[#8892b0] font-medium">
              Pick a Color
            </label>
            <div className="flex flex-wrap gap-3">
              {PLAYER_COLORS.slice(0, 8).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedColor(c)}
                  className={`w-10 h-10 rounded-full transition-all duration-200 ${
                    selectedColor === c
                      ? "ring-3 ring-white ring-offset-2 ring-offset-[#1a1a2e] scale-110"
                      : "hover:scale-110 opacity-70 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <Button
            type="submit"
            disabled={!nickname.trim()}
            className="w-full text-lg py-6 rounded-xl bg-[#e94560] hover:bg-[#d63851] text-white font-bold shadow-[0_0_20px_rgba(233,69,96,0.3)] transition-all disabled:opacity-40"
          >
            Join Game
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
