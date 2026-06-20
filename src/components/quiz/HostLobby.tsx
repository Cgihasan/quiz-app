"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { motion, AnimatePresence } from "framer-motion";
import type { RoomState } from "@/hooks/useQuizSocket";
import { Button } from "@/components/ui/button";
import { FloatingParticles } from "./FloatingParticles";

export function HostLobby({
  roomId,
  roomState,
  onStart,
}: {
  roomId: string;
  roomState: RoomState;
  onStart: () => void;
}) {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [timeLeft, setTimeLeft] = useState(30);

  useEffect(() => {
    if (!roomState.createdAt) return;
    const interval = setInterval(() => {
      const start = new Date(roomState.createdAt!).getTime();
      const now = Date.now();
      const diff = Math.max(0, 30 - Math.floor((now - start) / 1000));
      setTimeLeft(diff);
      if (diff === 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [roomState.createdAt]);
  const joinUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/?play=${roomId}`
      : "";

  useEffect(() => {
    QRCode.toDataURL(joinUrl, {
      width: 280,
      margin: 2,
      color: { dark: "#ffffff", light: "#00000000" },
      errorCorrectionLevel: "M",
    }).then(setQrDataUrl);
  }, [joinUrl]);

  return (
    <div className="min-h-screen flex animate-gradient relative overflow-hidden">
      <FloatingParticles />

      {/* Left: QR Code */}
      <div className="flex-1 flex flex-col items-center justify-center relative z-10 p-8">
        <motion.div
          className="glass rounded-3xl p-10 animate-pulse-glow"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 150 }}
        >
          <div className="w-[280px] h-[280px] mx-auto rounded-xl overflow-hidden">
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt="Scan to join"
                width={280}
                height={280}
                className="w-full h-full"
              />
            )}
          </div>
          <p className="text-center mt-4 text-[#8892b0] text-sm font-mono">
            Room: {roomId}
          </p>
        </motion.div>

        <motion.div
          className="mt-8 flex flex-col items-center gap-4"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <div className="flex flex-col items-center gap-2 mb-4">
            <div className="text-[#8892b0] text-sm uppercase tracking-widest font-bold">Joining Window</div>
            <div className={`text-4xl font-mono font-bold ${timeLeft > 10 ? "text-[#00b894]" : "text-red-500 animate-pulse"}`}>
              00:{timeLeft.toString().padStart(2, "0")}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-[#00b894] animate-pulse" />
            <span className="text-[#8892b0] text-lg">
              {roomState.players.length} player
              {roomState.players.length !== 1 ? "s" : ""} joined
            </span>
          </div>
          {roomState.players.length > 0 && (
            <Button
              onClick={onStart}
              size="lg"
              className="text-xl px-12 py-7 rounded-2xl bg-[#00b894] hover:bg-[#00a381] text-white font-bold shadow-[0_0_30px_rgba(0,184,148,0.4)] hover:shadow-[0_0_50px_rgba(0,184,148,0.6)] transition-all duration-300"
            >
              Start Quiz
            </Button>
          )}
        </motion.div>
      </div>

      {/* Right: Player Grid */}
      <div className="flex-1 flex flex-col items-center justify-center relative z-10 p-8">
        <h2 className="text-2xl font-bold mb-6 text-white/80">Players</h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-w-lg w-full">
          <AnimatePresence>
            {roomState.players.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ delay: i * 0.05, type: "spring", stiffness: 300 }}
                className="glass-light rounded-xl p-3 flex flex-col items-center gap-2"
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg"
                  style={{ backgroundColor: p.color }}
                >
                  {p.nickname[0].toUpperCase()}
                </div>
                <span className="text-sm font-medium text-white/90 truncate w-full text-center">
                  {p.nickname}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
