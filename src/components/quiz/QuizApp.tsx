"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import QRCode from "qrcode";
import { motion, AnimatePresence } from "framer-motion";
import { useQuizSocket, RoomState } from "@/hooks/useQuizSocket";
import { PLAYER_COLORS } from "@/lib/quiz/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

// ── Answer Config ───────────────────────────────────────
const A_COLORS = ["#e94560", "#00b894", "#f39c12", "#9b59b6"];
const A_LABELS = ["A", "B", "C", "D"];

// ── Confetti helper ─────────────────────────────────────
async function fireConfetti() {
  try {
    const confetti = (await import("canvas-confetti")).default;
    // Burst from center
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#e94560", "#00b894", "#f39c12", "#ffd700", "#9b59b6"],
    });
    // Side bursts
    setTimeout(() => {
      confetti({ particleCount: 50, angle: 60, spread: 55, origin: { x: 0, y: 0.7 } });
      confetti({ particleCount: 50, angle: 120, spread: 55, origin: { x: 1, y: 0.7 } });
    }, 250);
  } catch {
    // confetti not available
  }
}

// ── Sub-components ──────────────────────────────────────

function FloatingParticles() {
  const particles = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: Math.random() * 6 + 2,
        duration: Math.random() * 15 + 10,
        delay: Math.random() * 10,
        color: PLAYER_COLORS[i % PLAYER_COLORS.length],
      })),
    []
  );
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {particles.map((p) => (
        <div
          key={p.id}
          className="particle"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            opacity: 0.3,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

// ── Landing Page ────────────────────────────────────────

function LandingView({ onCreate }: { onCreate: () => void }) {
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

// ── Host Lobby ──────────────────────────────────────────

function HostLobby({
  roomId,
  roomState,
  onStart,
}: {
  roomId: string;
  roomState: RoomState;
  onStart: () => void;
}) {
  const [qrDataUrl, setQrDataUrl] = useState("");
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

// ── Timer Ring (SVG) ────────────────────────────────────

function TimerRing({ seconds, total = 30 }: { seconds: number; total?: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const progress = seconds / total;
  const offset = circumference * (1 - progress);
  const isDanger = seconds <= 10;
  const isCritical = seconds <= 5;

  const color = isCritical
    ? "#ff4757"
    : isDanger
    ? "#f39c12"
    : "#00b894";

  return (
    <div className={`relative ${isCritical ? "animate-timer-pulse" : ""}`}>
      <svg width="130" height="130" className="timer-ring">
        <circle
          cx="65"
          cy="65"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="8"
        />
        <motion.circle
          cx="65"
          cy="65"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 1s linear, stroke 0.5s ease",
            filter: isCritical ? `drop-shadow(0 0 8px ${color})` : "none",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className={`font-mono font-black ${isCritical ? "text-4xl" : "text-3xl"}`}
          style={{ color }}
        >
          {seconds}
        </span>
      </div>
    </div>
  );
}

// ── Streak Indicator ────────────────────────────────────

function StreakBadge({ streak }: { streak: number }) {
  if (streak < 2) return null;
  const mult =
    streak >= 5 ? "x2.0" : streak >= 3 ? "x1.5" : "x1.25";
  return (
    <motion.div
      className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold"
      style={{ background: "rgba(255,215,0,0.2)", color: "#ffd700" }}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 400 }}
    >
      <span>🔥 {streak}</span>
      <span className="opacity-70">{mult}</span>
    </motion.div>
  );
}

// ── Host Question View ──────────────────────────────────

function HostQuestionView({
  roomState,
  onNext,
}: {
  roomState: RoomState;
  onNext: () => void;
}) {
  const {
    question,
    timeRemaining,
    currentQuestion,
    totalQuestions,
    leaderboard,
    phase,
    roundStats,
    correctAnswer,
    answeredOrder,
  } = roomState;

  const isReveal = phase === "REVEAL";
  const isLeaderboard = phase === "LEADERBOARD";

  const top3 = leaderboard.slice(0, 3);

  // Build player name map for answered order
  const playerMap = useMemo(() => {
    const m = new Map<string, (typeof leaderboard)[0]>();
    leaderboard.forEach((p) => m.set(p.id, p));
    return m;
  }, [leaderboard]);

  // Fire confetti on reveal
  const confettiFired = useRef(false);
  useEffect(() => {
    if (isReveal && roundStats && roundStats.correctCount > 0 && !confettiFired.current) {
      confettiFired.current = true;
      fireConfetti();
    }
    if (phase === "QUESTION") {
      confettiFired.current = false;
    }
  }, [isReveal, roundStats, phase]);

  return (
    <div className="min-h-screen flex flex-col animate-gradient relative overflow-hidden">
      <FloatingParticles />

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 relative z-10">
        <div className="flex items-center gap-3">
          <Badge className="bg-[#533483] text-white border-0 text-sm px-3 py-1">
            {currentQuestion + 1} / {totalQuestions}
          </Badge>
          {question && (
            <Badge className="bg-white/10 text-white/70 border-0 text-xs">
              {question.category}
            </Badge>
          )}
        </div>

        {/* Mini Leaderboard - Top 3 */}
        <div className="flex items-center gap-2">
          {top3.map((p, i) => (
            <motion.div
              key={p.id}
              className="glass-light rounded-lg px-3 py-1.5 flex items-center gap-2"
              layout
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              <span
                className="text-xs font-bold"
                style={{
                  color: i === 0 ? "#ffd700" : i === 1 ? "#c0c0c0" : "#cd7f32",
                }}
              >
                {i === 0 ? "1st" : i === 1 ? "2nd" : "3rd"}
              </span>
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold"
                style={{ backgroundColor: p.color }}
              >
                {p.nickname[0].toUpperCase()}
              </div>
              <span className="text-white text-sm font-semibold max-w-[100px] truncate">
                {p.nickname}
              </span>
              <span className="text-[#8892b0] text-xs font-mono">{p.score}</span>
              <StreakBadge streak={p.streak} />
            </motion.div>
          ))}
        </div>

        {/* Timer */}
        {(phase === "QUESTION" || isReveal) && (
          <TimerRing seconds={timeRemaining} />
        )}
      </div>

      {/* Answered players ticker during QUESTION */}
      {phase === "QUESTION" && answeredOrder.length > 0 && (
        <div className="px-6 pb-2 relative z-10">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-[#8892b0]">Answered:</span>
            {answeredOrder.map((pid, i) => {
              const p = playerMap.get(pid);
              if (!p) return null;
              return (
                <motion.div
                  key={pid}
                  className="flex items-center gap-1 glass-light rounded-full px-2 py-0.5"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 400, delay: i * 0.05 }}
                >
                  <div
                    className="w-4 h-4 rounded-full flex items-center justify-center text-white text-[8px] font-bold"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.nickname[0].toUpperCase()}
                  </div>
                  <span className="text-white/70 text-xs">{p.nickname}</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-8 relative z-10">
        {phase === "QUESTION" && question && (
          <motion.div
            className="w-full max-w-4xl space-y-8"
            key={`q-${currentQuestion}`}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h2 className="text-3xl sm:text-5xl font-bold text-center text-white leading-tight">
              {question.text}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
              {question.options.map((opt, i) => (
                <motion.div
                  key={i}
                  className="glass rounded-2xl px-6 py-5 flex items-center gap-4 cursor-default"
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 + i * 0.08 }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shrink-0"
                    style={{ backgroundColor: A_COLORS[i] }}
                  >
                    {A_LABELS[i]}
                  </div>
                  <span className="text-lg sm:text-xl font-medium text-white/90">
                    {opt}
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {isReveal && question && roundStats && (
          <motion.div
            className="w-full max-w-4xl space-y-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className="text-2xl sm:text-4xl font-bold text-center text-white">
              {question.text}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
              {question.options.map((opt, i) => {
                const isCorrect = i === correctAnswer;
                const pct =
                  roundStats.totalAnswered > 0
                    ? Math.round(
                        (roundStats.distribution[i] / roundStats.totalAnswered) *
                          100
                      )
                    : 0;

                return (
                  <motion.div
                    key={i}
                    className={`relative rounded-2xl px-6 py-5 flex items-center gap-4 overflow-hidden ${
                      isCorrect
                        ? "bg-[#00b894]/20 border-2 border-[#00b894]"
                        : "glass opacity-60"
                    }`}
                    initial={{ scale: 0.95 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-2xl"
                      style={{
                        backgroundColor: isCorrect
                          ? "rgba(0,184,148,0.15)"
                          : "rgba(255,255,255,0.05)",
                      }}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{
                        duration: 0.8,
                        delay: 0.3 + i * 0.1,
                        ease: "easeOut",
                      }}
                    />
                    <div
                      className="relative w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shrink-0"
                      style={{
                        backgroundColor: isCorrect
                          ? "#00b894"
                          : A_COLORS[i] + "60",
                      }}
                    >
                      {isCorrect ? "✓" : A_LABELS[i]}
                    </div>
                    <span className="relative text-lg font-medium text-white/90 flex-1">
                      {opt}
                    </span>
                    <span className="relative text-2xl font-bold text-white/70">
                      {pct}%
                    </span>
                  </motion.div>
                );
              })}
            </div>
            <motion.div
              className="text-center"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              <p className="text-xl text-[#8892b0]">
                <span className="text-[#00b894] font-bold">
                  {roundStats.correctCount}
                </span>{" "}
                / {roundStats.totalAnswered} answered correctly
              </p>
            </motion.div>
          </motion.div>
        )}

        {isLeaderboard && (
          <HostLeaderboard leaderboard={leaderboard} currentQuestion={currentQuestion} totalQuestions={totalQuestions} />
        )}
      </div>

      {/* Controls */}
      {isReveal && (
        <motion.div
          className="fixed bottom-8 left-1/2 -translate-x-1/2 z-20"
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Button
            onClick={onNext}
            size="lg"
            className="text-xl px-10 py-6 rounded-2xl bg-[#e94560] hover:bg-[#d63851] text-white font-bold shadow-[0_0_30px_rgba(233,69,96,0.4)] transition-all"
          >
            {currentQuestion + 1 >= totalQuestions
              ? "Final Results"
              : "Leaderboard"}
          </Button>
        </motion.div>
      )}

      {isLeaderboard && (
        <motion.div
          className="fixed bottom-8 left-1/2 -translate-x-1/2 z-20"
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Button
            onClick={onNext}
            size="lg"
            className="text-xl px-10 py-6 rounded-2xl bg-[#e94560] hover:bg-[#d63851] text-white font-bold shadow-[0_0_30px_rgba(233,69,96,0.4)] transition-all"
          >
            {currentQuestion + 1 >= totalQuestions
              ? "Final Results"
              : "Next Question"}
          </Button>
        </motion.div>
      )}
    </div>
  );
}

// ── Host Leaderboard (mid-game) ─────────────────────────

function HostLeaderboard({
  leaderboard,
  currentQuestion,
  totalQuestions,
}: {
  leaderboard: RoomState["leaderboard"];
  currentQuestion: number;
  totalQuestions: number;
}) {
  return (
    <motion.div
      className="w-full max-w-2xl mx-auto space-y-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Standings</h2>
        <p className="text-[#8892b0] text-sm">
          After Question {currentQuestion + 1} of {totalQuestions}
        </p>
      </div>
      {leaderboard.map((p, i) => (
        <motion.div
          key={p.id}
          className={`glass rounded-xl px-6 py-4 flex items-center gap-4 ${
            i < 3 ? "border border-white/10" : ""
          }`}
          initial={{ x: 100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: i * 0.08, type: "spring", stiffness: 200 }}
        >
          <span
            className="text-2xl font-black w-10 text-center"
            style={{
              color:
                i === 0
                  ? "#ffd700"
                  : i === 1
                  ? "#c0c0c0"
                  : i === 2
                  ? "#cd7f32"
                  : "#8892b0",
            }}
          >
            #{i + 1}
          </span>
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
            style={{ backgroundColor: p.color }}
          >
            {p.nickname[0].toUpperCase()}
          </div>
          <span className="text-white font-semibold text-lg flex-1">
            {p.nickname}
          </span>
          <StreakBadge streak={p.streak} />
          <span className="text-[#8892b0] text-sm">
            {p.correctCount} correct
          </span>
          <span className="text-white font-bold text-xl font-mono">{p.score}</span>
        </motion.div>
      ))}
    </motion.div>
  );
}

// ── Final Results with Podium ───────────────────────────

function FinalResults({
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

  // Fire confetti on results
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

// ── Player Join Screen ──────────────────────────────────

function PlayerJoinView({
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

// ── Player Waiting Room ─────────────────────────────────

function PlayerWaitingRoom({ roomState }: { roomState: RoomState }) {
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

// ── Player Question View ────────────────────────────────

function PlayerQuestionView({
  roomState,
  playerId,
  answerFeedback,
  onAnswer,
}: {
  roomState: RoomState;
  playerId: string;
  answerFeedback: {
    correct: boolean;
    points: number;
    rank: number;
    correctAnswer: number;
  } | null;
  onAnswer: (answerIndex: number) => void;
}) {
  const { question, timeRemaining, phase, currentQuestion, leaderboard } =
    roomState;
  const [prevQuestion, setPrevQuestion] = useState(currentQuestion);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const hasAnswered = selectedAnswer !== null;

  // Reset on new question
  if (currentQuestion !== prevQuestion) {
    setPrevQuestion(currentQuestion);
    setSelectedAnswer(null);
  }

  const handleAnswer = useCallback(
    (idx: number) => {
      if (hasAnswered || phase !== "QUESTION") return;
      setSelectedAnswer(idx);
      onAnswer(idx);
    },
    [hasAnswered, phase, onAnswer]
  );

  const isReveal = phase === "REVEAL";
  const isLeaderboard = phase === "LEADERBOARD";
  const isResults = phase === "RESULTS";

  // Find my rank in the full leaderboard
  const myRank = playerId
    ? leaderboard.findIndex((p) => p.id === playerId)
    : -1;
  const myEntry = myRank >= 0 ? leaderboard[myRank] : null;

  // Feedback screen (shown immediately after answering, before reveal)
  if (answerFeedback && hasAnswered && !isReveal && !isLeaderboard && !isResults) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center animate-gradient relative overflow-hidden px-4">
        <FloatingParticles />
        <motion.div
          className="text-center space-y-6 relative z-10"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
        >
          <motion.div
            className="w-24 h-24 rounded-full flex items-center justify-center text-5xl mx-auto"
            style={{
              backgroundColor: answerFeedback.correct
                ? "rgba(0,184,148,0.2)"
                : "rgba(255,71,87,0.2)",
              border: `3px solid ${answerFeedback.correct ? "#00b894" : "#ff4757"}`,
            }}
            animate={
              answerFeedback.correct
                ? { scale: [1, 1.2, 1] }
                : { x: [0, -10, 10, -10, 10, 0] }
            }
            transition={{ duration: 0.5 }}
          >
            {answerFeedback.correct ? "✓" : "✗"}
          </motion.div>
          <h2
            className="text-3xl font-bold"
            style={{
              color: answerFeedback.correct ? "#00b894" : "#ff4757",
            }}
          >
            {answerFeedback.correct ? "Correct!" : "Wrong!"}
          </h2>
          {answerFeedback.correct && (
            <motion.p
              className="text-2xl font-bold text-[#ffd700] animate-points-float"
              initial={{ y: 0, opacity: 1 }}
            >
              +{answerFeedback.points} pts
            </motion.p>
          )}
          {!answerFeedback.correct && question && (
            <p className="text-[#8892b0]">
              Correct:{" "}
              <span className="text-white font-semibold">
                {question.options[answerFeedback.correctAnswer]}
              </span>
            </p>
          )}
          <p className="text-[#8892b0] text-lg">
            Your rank:{" "}
            <span className="text-white font-bold">
              #{answerFeedback.rank}
            </span>
          </p>
        </motion.div>
      </div>
    );
  }

  // Reveal waiting screen
  if (isReveal) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center animate-gradient relative overflow-hidden px-4">
        <FloatingParticles />
        <motion.div
          className="text-center space-y-6 relative z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <h2 className="text-2xl font-bold text-white">Answer Revealed!</h2>
          {roundStats && question && (
            <div className="space-y-4">
              <div
                className="glass rounded-xl px-6 py-4 inline-block"
                style={{
                  borderColor: "#00b894",
                  borderWidth: 2,
                }}
              >
                <span className="text-[#00b894] font-bold text-lg">
                  {question.options[roomState.correctAnswer ?? 0]}
                </span>
              </div>
              <div className="space-y-2">
                {question.options.map((opt, i) => {
                  const isCorrect = i === roomState.correctAnswer;
                  const count = roomState.roundStats?.distribution[i] ?? 0;
                  const pct =
                    (roomState.roundStats?.totalAnswered ?? 0) > 0
                      ? Math.round(
                          (count / roomState.roundStats!.totalAnswered) * 100
                        )
                      : 0;
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-3 px-4 py-2 rounded-lg ${
                        isCorrect ? "bg-[#00b894]/10" : "bg-white/5"
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded flex items-center justify-center text-xs font-bold text-white"
                        style={{
                          backgroundColor: isCorrect
                            ? "#00b894"
                            : A_COLORS[i] + "80",
                        }}
                      >
                        {A_LABELS[i]}
                      </span>
                      <span className="text-white/80 text-sm flex-1">
                        {opt}
                      </span>
                      <span className="text-[#8892b0] text-sm">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {!hasAnswered && (
            <p className="text-[#ff4757] text-sm">You didn&apos;t answer this round</p>
          )}
        </motion.div>
      </div>
    );
  }

  // Leaderboard view for player
  if (isLeaderboard) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center animate-gradient relative overflow-hidden px-4">
        <FloatingParticles />
        <motion.div
          className="text-center space-y-6 relative z-10 w-full max-w-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <h2 className="text-2xl font-bold text-white">Standings</h2>
          <div className="glass rounded-2xl p-6 space-y-3">
            {leaderboard.slice(0, 10).map((p, i) => {
              const isMe = p.id === playerId;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 px-2 py-1.5 rounded-lg ${
                    isMe ? "bg-white/10" : ""
                  }`}
                >
                  <span
                    className="font-bold w-6"
                    style={{
                      color:
                        i === 0
                          ? "#ffd700"
                          : i === 1
                          ? "#c0c0c0"
                          : i === 2
                          ? "#cd7f32"
                          : "#8892b0",
                    }}
                  >
                    #{i + 1}
                  </span>
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.nickname[0].toUpperCase()}
                  </div>
                  <span className="text-white font-medium flex-1 text-left">
                    {p.nickname}
                    {isMe && (
                      <span className="text-[#e94560] text-xs ml-1">(you)</span>
                    )}
                  </span>
                  <span className="text-[#8892b0] text-sm font-mono">
                    {p.score}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    );
  }

  // Results view for player
  if (isResults) {
    const rankText =
      myRank === 0
        ? "You won!"
        : myRank < 3
        ? "Great job!"
        : myRank >= 0
        ? "Nice try!"
        : "";

    return (
      <div className="min-h-screen flex flex-col items-center justify-center animate-gradient relative overflow-hidden px-4">
        <FloatingParticles />
        <motion.div
          className="text-center space-y-6 relative z-10 w-full max-w-sm"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 150 }}
        >
          <h1 className="text-4xl font-black bg-gradient-to-r from-[#ffd700] to-[#e94560] bg-clip-text text-transparent">
            Quiz Complete!
          </h1>
          <div className="glass rounded-2xl p-8 space-y-2">
            <p className="text-6xl font-black text-white">
              #{myRank >= 0 ? myRank + 1 : "?"}
            </p>
            <p className="text-xl text-[#8892b0]">{rankText}</p>
            {myEntry && (
              <p className="text-[#8892b0] text-sm">
                {myEntry.score} pts &middot; {myEntry.correctCount} correct
              </p>
            )}
          </div>
          <div className="glass rounded-2xl p-6 space-y-3">
            {leaderboard.slice(0, 10).map((p, i) => {
              const isMe = p.id === playerId;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 px-2 py-1.5 rounded-lg ${
                    isMe ? "bg-white/10" : ""
                  }`}
                >
                  <span
                    className="font-bold w-6"
                    style={{
                      color:
                        i === 0
                          ? "#ffd700"
                          : i === 1
                          ? "#c0c0c0"
                          : i === 2
                          ? "#cd7f32"
                          : "#8892b0",
                    }}
                  >
                    #{i + 1}
                  </span>
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.nickname[0].toUpperCase()}
                  </div>
                  <span className="text-white font-medium flex-1 text-left">
                    {p.nickname}
                    {isMe && (
                      <span className="text-[#e94560] text-xs ml-1">(you)</span>
                    )}
                  </span>
                  <span className="text-[#8892b0] text-sm font-mono">
                    {p.score}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    );
  }

  // Question phase
  if (!question || phase !== "QUESTION") return null;

  const timerPct = (timeRemaining / 30) * 100;
  const timerColor =
    timeRemaining <= 5
      ? "#ff4757"
      : timeRemaining <= 10
      ? "#f39c12"
      : "#00b894";

  return (
    <div className="min-h-screen flex flex-col animate-gradient relative overflow-hidden">
      <FloatingParticles />

      {/* Timer bar */}
      <div className="w-full h-2 bg-white/5 relative z-10">
        <motion.div
          className="h-full rounded-r-full"
          style={{ backgroundColor: timerColor }}
          animate={{ width: `${timerPct}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 relative z-10">
        <div className="w-full max-w-md space-y-6">
          {/* Question number */}
          <div className="flex items-center justify-between">
            <span className="text-[#8892b0] text-sm font-mono">
              Q{currentQuestion + 1}/{roomState.totalQuestions}
            </span>
            <span
              className="font-mono font-bold text-lg"
              style={{ color: timerColor }}
            >
              {timeRemaining}s
            </span>
          </div>

          {/* Question text */}
          <motion.h2
            className="text-2xl font-bold text-white leading-snug"
            key={`pq-${currentQuestion}`}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            {question.text}
          </motion.h2>

          {/* Answer buttons */}
          <div className="space-y-3">
            {question.options.map((opt, i) => {
              const isSelected = selectedAnswer === i;
              const disabled = hasAnswered;

              return (
                <motion.button
                  key={i}
                  onClick={() => handleAnswer(i)}
                  disabled={disabled}
                  className={`w-full text-left px-5 py-4 rounded-xl flex items-center gap-4 transition-all duration-200 active:scale-[0.98] ${
                    disabled
                      ? isSelected
                        ? "ring-2 ring-white/20 opacity-80"
                        : "opacity-40"
                      : "hover:scale-[1.02] active:scale-[0.98]"
                  }`}
                  style={{
                    backgroundColor: isSelected
                      ? A_COLORS[i]
                      : "rgba(255,255,255,0.05)",
                    color: "white",
                    border: `1px solid ${
                      isSelected ? A_COLORS[i] : "rgba(255,255,255,0.1)"
                    }`,
                  }}
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: disabled && !isSelected ? 0.4 : 1 }}
                  transition={{ delay: i * 0.08 }}
                  whileTap={!disabled ? { scale: 0.97 } : {}}
                >
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
                    style={{
                      backgroundColor: isSelected
                        ? "rgba(255,255,255,0.25)"
                        : A_COLORS[i],
                    }}
                  >
                    {A_LABELS[i]}
                  </div>
                  <span className="font-medium text-base">{opt}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main App ────────────────────────────────────────────

export default function QuizApp() {
  const {
    roomState,
    answerFeedback,
    setAnswerFeedback,
    playerId,
    createRoom,
    startQuiz,
    nextPhase,
    endQuiz,
    joinRoom,
    submitAnswer,
  } = useQuizSocket();

  const [initialPlayId] = useState(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("play");
  });

  const [view, setView] = useState<
    "landing" | "host" | "player-join" | "player-game"
  >(initialPlayId ? "player-join" : "landing");
  const [roomId, setRoomId] = useState(initialPlayId || "");
  const [joinError, setJoinError] = useState<string | null>(null);

  const handleCreate = useCallback(async () => {
    const id = await createRoom();
    setRoomId(id);
    setView("host");
    window.history.pushState({}, "", "/");
  }, [createRoom]);

  const handleJoin = useCallback(
    async (nickname: string, color: string) => {
      const result = await joinRoom(roomId, nickname, color);
      if (result.error) {
        setJoinError(result.error);
        return;
      }
      setJoinError(null);
      setView("player-game");
    },
    [roomId, joinRoom]
  );

  const handlePlayAgain = useCallback(() => {
    // Cleanup localStorage for this room
    if (typeof window !== "undefined") {
      localStorage.removeItem(`quiz_player_${roomId}`);
    }
    endQuiz();
    setView("landing");
    setRoomId("");
    setJoinError(null);
    window.history.pushState({}, "", "/");
  }, [endQuiz, roomId]);

  // ── Render ────────────────────────────────────────────
  if (view === "landing") {
    return <LandingView onCreate={handleCreate} />;
  }

  if (view === "host") {
    if (!roomState) {
      return (
        <div className="min-h-screen flex items-center justify-center animate-gradient">
          <motion.div
            className="w-16 h-16 border-4 border-[#e94560] border-t-transparent rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
        </div>
      );
    }

    if (roomState.phase === "LOBBY") {
      return (
        <HostLobby
          roomId={roomId}
          roomState={roomState}
          onStart={startQuiz}
        />
      );
    }

    if (roomState.phase === "RESULTS") {
      return (
        <FinalResults roomState={roomState} onPlayAgain={handlePlayAgain} />
      );
    }

    return <HostQuestionView roomState={roomState} onNext={nextPhase} />;
  }

  if (view === "player-join") {
    return (
      <PlayerJoinView
        roomId={roomId}
        onJoin={handleJoin}
        error={joinError}
      />
    );
  }

  // player-game
  if (!roomState) {
    return (
      <div className="min-h-screen flex items-center justify-center animate-gradient">
        <motion.div
          className="w-16 h-16 border-4 border-[#e94560] border-t-transparent rounded-full"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
      </div>
    );
  }

  if (roomState.phase === "LOBBY") {
    return <PlayerWaitingRoom roomState={roomState} />;
  }

  return (
    <PlayerQuestionView
      roomState={roomState}
      playerId={playerId}
      answerFeedback={answerFeedback}
      onAnswer={(answerIndex) => {
        submitAnswer(roomState.currentQuestion, answerIndex);
      }}
    />
  );
}